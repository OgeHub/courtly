import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { DateTime } from 'luxon';
import { literal, Op, QueryTypes, where } from 'sequelize';

import {
  Booking,
  BookingPeriod,
  BookingStatus,
} from './models/booking.model.js';
import { Court, CourtCurrency, CourtStatus } from '../courts/models/court.model.js';
import { User } from '../users/models/user.model.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { GetBookingsDto, GetDailyBookingsDto } from './dto/get-bookings.dto.js';
import {
  assertCalendarDate,
  COURT_LOCAL_START_DATE_SQL,
  isWithinCourtHours,
  parseBookingUtcDateTime,
  toCourtDateTime,
} from '../common/date-time.js';

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Booking)
    private readonly bookingModel: typeof Booking,
    @InjectModel(Court)
    private readonly courtModel: typeof Court,
  ) {}

  async createBooking(userId: string, dto: CreateBookingDto) {
    try {
      return await this.bookingModel.sequelize!.transaction(
        async (transaction) => {
          const court = await this.courtModel.findByPk(dto.courtId, {
            transaction,
            lock: transaction.LOCK.SHARE,
          });

          if (!court) {
            throw new NotFoundException('Court not found');
          }
          if (court.status !== CourtStatus.ACTIVE) {
            throw new BadRequestException(
              'This court is currently unavailable',
            );
          }

          const startLocal = parseBookingUtcDateTime(
            dto.startTime,
            court.timeZone,
          );
          const endLocal = startLocal.plus({ hours: dto.durationHours });
          const startTime = startLocal.toUTC().toJSDate();
          const endTime = endLocal.toUTC().toJSDate();

          if (startTime.getTime() <= Date.now()) {
            throw new BadRequestException(
              'Bookings cannot be created in the past',
            );
          }

          this.validateOpeningHours(startLocal, endLocal, court);
          const totalPrice = (
            Number(court.hourlyPrice) * dto.durationHours
          ).toFixed(2);

          const booking = await this.bookingModel.create(
            {
              userId,
              courtId: court.id,
              startTime,
              endTime,
              totalPrice,
              currency: court.currency,
              status: BookingStatus.CONFIRMED,
            },
            { transaction },
          );
          return this.withLocalTimes(booking, court.timeZone);
        },
      );
    } catch (error: unknown) {
      // PostgreSQL exclusion constraint violation.
      const dbError = error as {
        original?: { code?: string };
        parent?: { code?: string };
      };

      const errorCode = dbError.original?.code ?? dbError.parent?.code;

      if (errorCode === '23P01') {
        throw new ConflictException(
          'This court is already booked for the selected time',
        );
      }

      throw error;
    }
  }

  private validateOpeningHours(
    start: DateTime,
    end: DateTime,
    court: Court,
  ): void {
    if (start.minute !== 0 || start.second !== 0 || start.millisecond !== 0) {
      throw new BadRequestException(
        'Bookings must start on an hourly boundary',
      );
    }

    if (!isWithinCourtHours(start, end, court.openingTime, court.closingTime)) {
      throw new BadRequestException(
        `Bookings must fall within court opening hours (${court.openingTime} - ${court.closingTime})`,
      );
    }
  }

  async getMyBookings(userId: string, filters: GetBookingsDto) {
    return this.getBookings(filters, userId);
  }

  async getAllBookings(filters: GetBookingsDto) {
    return this.getBookings(filters);
  }

  private async getBookings(filters: GetBookingsDto, userId?: string) {
    const { page, limit } = filters;
    const clauses: unknown[] = [];

    if (filters.date) {
      clauses.push(this.bookingsOnCourtLocalDate(filters.date));
    }

    if (filters.period === BookingPeriod.UPCOMING) {
      clauses.push({ startTime: { [Op.gte]: new Date() } });
    }

    if (filters.period === BookingPeriod.PAST) {
      clauses.push({ startTime: { [Op.lt]: new Date() } });
    }

    const { rows, count } = await this.bookingModel.findAndCountAll({
      where: {
        ...(userId !== undefined ? { userId } : {}),
        ...(clauses.length > 0 ? { [Op.and]: clauses } : {}),
      },
      include: [
        { model: Court, required: true },
        ...(userId === undefined
          ? [{ model: User, attributes: ['id', 'firstName', 'lastName', 'email'] }]
          : []),
      ],
      order: [
        ['startTime', 'DESC'],
        ['id', 'ASC'],
      ],
      limit,
      offset: (page - 1) * limit,
    });
    return {
      bookings: rows.map((booking) =>
        this.withLocalTimes(booking, booking.court.timeZone),
      ),
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async getBookingById(bookingId: string, userId: string) {
    const booking = await this.bookingModel.findByPk(bookingId, {
      include: [{ model: Court, required: true }],
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenException(
        'You are not authorized to view this booking',
      );
    }

    return this.withLocalTimes(booking, booking.court.timeZone);
  }

  async cancelBooking(bookingId: string, userId: string) {
    const booking = await this.bookingModel.findOne({
      where: {
        id: bookingId,
        userId,
      },
      include: [{ model: Court, required: true }],
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('This booking has already been cancelled');
    }

    const cancellationDeadline =
      booking.startTime.getTime() - 2 * 60 * 60 * 1000;

    if (Date.now() > cancellationDeadline) {
      throw new BadRequestException(
        'Bookings can only be cancelled at least 2 hours before their start time',
      );
    }

    booking.status = BookingStatus.CANCELLED;

    await booking.save();

    return this.withLocalTimes(booking, booking.court.timeZone);
  }

  async getDailyBookings(query: GetDailyBookingsDto) {
    const { date, page, limit } = query;
    const day = this.bookingsOnCourtLocalDate(date);
    const { rows, count } = await this.bookingModel.findAndCountAll({
      where: day,
      include: [
        { model: Court, required: true },
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email'] },
      ],
      order: [
        ['startTime', 'ASC'],
        ['id', 'ASC'],
      ],
      limit,
      offset: (page - 1) * limit,
    });

    const expectedRevenue = await this.bookingModel.sequelize!.query<{
      currency: CourtCurrency;
      total: string;
    }>(
      `SELECT "Booking"."currency", SUM("Booking"."totalPrice")::text AS "total"
       FROM "bookings" AS "Booking"
       INNER JOIN "courts" AS "court" ON "court"."id" = "Booking"."courtId"
       WHERE ${COURT_LOCAL_START_DATE_SQL} = :date AND "Booking"."status" = :status
       GROUP BY "Booking"."currency"
       ORDER BY "Booking"."currency"`,
      {
        replacements: { date: assertCalendarDate(date), status: BookingStatus.CONFIRMED },
        type: QueryTypes.SELECT,
      },
    );

    return {
      date,
      bookings: rows.map((booking) =>
        this.withLocalTimes(booking, booking.court.timeZone),
      ),
      totalBookings: count,
      expectedRevenue,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  private bookingsOnCourtLocalDate(date: string) {
    return where(literal(COURT_LOCAL_START_DATE_SQL), assertCalendarDate(date));
  }

  private withLocalTimes(booking: Booking, timeZone: string) {
    return {
      ...booking.toJSON(),
      timeZone,
      localStartTime: toCourtDateTime(booking.startTime, timeZone).toISO({
        suppressMilliseconds: true,
      }),
      localEndTime: toCourtDateTime(booking.endTime, timeZone).toISO({
        suppressMilliseconds: true,
      }),
    };
  }
}
