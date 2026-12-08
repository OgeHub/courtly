import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Booking, BookingStatus } from '../bookings/models/booking.model.js';
import { Op } from 'sequelize';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { InjectModel } from '@nestjs/sequelize';
import { Court, CourtStatus } from './models/court.model.js';
import { CreateCourtDto } from './dto/create-court.dto.js';
import { UpdateCourtDto } from './dto/update-court.dto.js';
import {
  assertValidTimeZone,
  courtDayRange,
  courtHourUtcRanges,
  formatLocalTime,
  isWithinCourtHours,
  timeInSeconds,
} from '../common/date-time.js';
import { SlotStatus } from './interfaces/court.js';

@Injectable()
export class CourtsService {
  constructor(
    @InjectModel(Court)
    private readonly courtModel: typeof Court,
    @InjectModel(Booking)
    private readonly bookingModel: typeof Booking,
  ) {}

  async create(createCourtDto: CreateCourtDto): Promise<Court> {
    this.validateOpeningHours(
      createCourtDto.openingTime,
      createCourtDto.closingTime,
    );

    const timeZone = createCourtDto.timeZone;
    assertValidTimeZone(timeZone);

    return this.courtModel.create({
      ...createCourtDto,
      timeZone,
      hourlyPrice: createCourtDto.hourlyPrice.toFixed(2),
    });
  }

  async findAll(query: PaginationQueryDto) {
    const { page, limit } = query;
    const offset = (page - 1) * limit;

    const { rows, count } = await this.courtModel.findAndCountAll({
      where: { status: CourtStatus.ACTIVE },
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    return {
      courts: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async findAllForAdmin(query: PaginationQueryDto) {
    const { page, limit } = query;
    const offset = (page - 1) * limit;

    const { rows, count } = await this.courtModel.findAndCountAll({
      limit,
      offset,
      order: [
        ['createdAt', 'DESC'],
        ['id', 'ASC'],
      ],
    });

    return {
      courts: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async findOne(id: string): Promise<Court> {
    const court = await this.courtModel.findByPk(id);

    if (!court) {
      throw new NotFoundException('Court not found');
    }

    return court;
  }

  async update(id: string, updateCourtDto: UpdateCourtDto): Promise<Court> {
    const court = await this.findOne(id);

    const openingTime = updateCourtDto.openingTime ?? court.openingTime;

    const closingTime = updateCourtDto.closingTime ?? court.closingTime;

    this.validateOpeningHours(openingTime, closingTime);

    if (updateCourtDto.timeZone) {
      assertValidTimeZone(updateCourtDto.timeZone);
    }

    const { hourlyPrice, ...otherUpdates } = updateCourtDto;

    await court.update({
      ...otherUpdates,
      ...(hourlyPrice !== undefined && {
        hourlyPrice: hourlyPrice.toFixed(2),
      }),
    });

    return court;
  }

  async deactivate(id: string): Promise<Court> {
    const court = await this.findOne(id);

    if (court.status === CourtStatus.INACTIVE) {
      throw new BadRequestException('Court is already inactive');
    }

    await court.update({ status: CourtStatus.INACTIVE });

    return court;
  }

  private validateOpeningHours(openingTime: string, closingTime: string): void {
    if (timeInSeconds(openingTime) >= timeInSeconds(closingTime)) {
      throw new BadRequestException(
        'Closing time must be later than opening time',
      );
    }
  }

  async getCourtAvailability(courtId: string, date: string) {
    const court = await this.courtModel.findByPk(courtId);

    if (!court) {
      throw new NotFoundException('Court not found');
    }

    if (court.status !== CourtStatus.ACTIVE) {
      throw new BadRequestException('This court is currently unavailable');
    }

    const { start: selectedDate, end: nextDay } = courtDayRange(
      date,
      court.timeZone,
    );

    const bookings = await this.bookingModel.findAll({
      where: {
        courtId,
        status: BookingStatus.CONFIRMED,
        startTime: {
          [Op.lt]: nextDay,
        },
        endTime: {
          [Op.gt]: selectedDate,
        },
      },
      attributes: ['startTime', 'endTime'],
    });

    const formatTime = (time: string) =>
      time.endsWith(':00') ? time.slice(0, 5) : time;
    const openingTime = formatTime(court.openingTime);
    const closingTime = formatTime(court.closingTime);

    const openingSeconds = timeInSeconds(court.openingTime);
    const closingSeconds = timeInSeconds(court.closingTime);

    if (closingSeconds <= openingSeconds) {
      throw new BadRequestException('Court opening hours are invalid');
    }

    const slots = [];
    const now = Date.now();
    const firstHour = Math.ceil(openingSeconds / 3600);
    const lastExclusiveHour = Math.floor(closingSeconds / 3600);

    for (let hour = firstHour; hour < lastExclusiveHour; hour++) {
      for (const range of courtHourUtcRanges(date, court.timeZone, hour)) {
        if (
          !isWithinCourtHours(
            range.start,
            range.end,
            court.openingTime,
            court.closingTime,
          )
        )
          continue;

        const startTime = range.start.toUTC().toJSDate();
        const endTime = range.end.toUTC().toJSDate();

        const isTaken = bookings.some(
          (booking) =>
            booking.startTime.getTime() < endTime.getTime() &&
            booking.endTime.getTime() > startTime.getTime(),
        );

        slots.push({
          startTime,
          endTime,
          localStartTime: formatLocalTime(range.start),
          localEndTime: formatLocalTime(range.end),
          status: isTaken
            ? SlotStatus.TAKEN
            : startTime.getTime() <= now
              ? SlotStatus.UNAVAILABLE
              : SlotStatus.AVAILABLE,
        });
      }
    }
    slots.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

    return {
      courtId: court.id,
      date,
      timeZone: court.timeZone,
      openingTime,
      closingTime,
      hourlyPrice: Number(court.hourlyPrice),
      currency: court.currency,
      name: court.name,
      sportType: court.sportType,
      slots,
    };
  }
}
