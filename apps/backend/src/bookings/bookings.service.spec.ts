import { BadRequestException, ConflictException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { literal, Op, QueryTypes, where } from 'sequelize';
import {
  assertCalendarDate,
  COURT_LOCAL_START_DATE_SQL,
} from '../common/date-time.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { GetBookingsDto, GetDailyBookingsDto } from './dto/get-bookings.dto.js';
import { BookingsService } from './bookings.service.js';
import {
  Booking,
  BookingPeriod,
  BookingStatus,
} from './models/booking.model.js';
import { Court, CourtCurrency, CourtStatus } from '../courts/models/court.model.js';
import { User } from '../users/models/user.model.js';

describe('BookingsService', () => {
  const transaction = { LOCK: { SHARE: 'SHARE' } };
  const court = {
    id: 'court-id',
    status: CourtStatus.ACTIVE,
    openingTime: '08:30:30',
    closingTime: '23:00:00',
    hourlyPrice: '25.00',
    currency: CourtCurrency.NGN,
    timeZone: 'UTC',
  };
  const bookingModel = {
    sequelize: { transaction: vi.fn(), query: vi.fn() },
    create: vi.fn(),
    findOne: vi.fn(),
    findByPk: vi.fn(),
    findAndCountAll: vi.fn(),
  };
  const courtModel = { findByPk: vi.fn() };
  const service = new BookingsService(
    bookingModel as unknown as typeof Booking,
    courtModel as unknown as typeof Court,
  );
  const dto = {
    courtId: court.id,
    startTime: '2030-01-02T09:00:00.000Z',
    durationHours: 2,
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-01T10:00:00Z'));
    vi.resetAllMocks();
    bookingModel.sequelize.transaction.mockImplementation((callback) =>
      callback(transaction),
    );
    courtModel.findByPk.mockResolvedValue(court);
    bookingModel.create.mockImplementation((values) =>
      Promise.resolve({ ...values, toJSON: () => ({ ...values }) }),
    );
    bookingModel.findAndCountAll.mockResolvedValue({ rows: [], count: 0 });
    bookingModel.sequelize.query.mockResolvedValue([]);
  });

  afterEach(() => vi.useRealTimers());

  it('creates a two-hour booking within opening hours while locking court state', async () => {
    await service.createBooking('user-id', dto);
    expect(courtModel.findByPk).toHaveBeenCalledWith(court.id, {
      transaction,
      lock: 'SHARE',
    });
    expect(bookingModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-id',
        startTime: new Date('2030-01-02T09:00:00Z'),
        endTime: new Date('2030-01-02T11:00:00Z'),
        totalPrice: '50.00',
        currency: CourtCurrency.NGN,
      }),
      { transaction },
    );
  });

  it('returns the currency read from the locked court in the new booking', async () => {
    courtModel.findByPk.mockResolvedValue({ ...court, currency: CourtCurrency.EUR });
    const result = await service.createBooking('user-id', dto);
    expect(result.currency).toBe(CourtCurrency.EUR);
    expect(bookingModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ currency: CourtCurrency.EUR }),
      { transaction },
    );
  });

  it.each(['2030-01-02T08:00:00Z', '2030-01-02T22:00:00Z'])(
    'rejects bookings outside opening hours: %s',
    async (startTime) => {
      await expect(
        service.createBooking('user-id', { ...dto, startTime }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(bookingModel.create).not.toHaveBeenCalled();
    },
  );

  it('validates a UTC start in the court timezone before saving', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      timeZone: 'America/New_York',
    });

    await service.createBooking('user-id', {
      ...dto,
      startTime: '2030-01-02T14:00:00.000Z',
      durationHours: 2,
    });

    expect(bookingModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        startTime: new Date('2030-01-02T14:00:00Z'),
        endTime: new Date('2030-01-02T16:00:00Z'),
      }),
      { transaction },
    );
  });

  it('rejects a local start that is before opening hours', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      timeZone: 'America/New_York',
    });

    await expect(
      service.createBooking('user-id', {
        ...dto,
        startTime: '2030-01-02T13:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it('stores an evening local slot as the following UTC date', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      timeZone: 'America/New_York',
    });

    await service.createBooking('user-id', {
      ...dto,
      startTime: '2030-01-03T03:00:00.000Z',
      durationHours: 1,
    });

    expect(bookingModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        startTime: new Date('2030-01-03T03:00:00Z'),
        endTime: new Date('2030-01-03T04:00:00Z'),
      }),
      { transaction },
    );
  });

  it('rejects non-UTC inputs in both DTO validation and the service', async () => {
    const dtoWithOffset = plainToInstance(CreateBookingDto, {
      courtId: court.id,
      startTime: '2030-01-02T09:00:00-05:00',
      durationHours: 1,
    });
    const errors = await validate(dtoWithOffset);
    expect(errors.map((error) => error.property)).toContain('startTime');

    await expect(
      service.createBooking('user-id', {
        ...dto,
        startTime: '2030-01-02T09:00:00-05:00',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it('accepts a UTC availability timestamp in the booking DTO', async () => {
    const input = plainToInstance(CreateBookingDto, {
      courtId: 'c56a4180-65aa-42ec-a945-5fd21dec0538',
      startTime: '2030-01-02T14:00:00.000Z',
      durationHours: 1,
    });
    expect(await validate(input)).toEqual([]);
  });

  it('returns local booking times with offsets while retaining UTC instants', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      timeZone: 'America/New_York',
    });
    const result = await service.createBooking('user-id', {
      ...dto,
      startTime: '2030-01-02T14:00:00.000Z',
    });
    expect(result).toMatchObject({
      startTime: new Date('2030-01-02T14:00:00Z'),
      endTime: new Date('2030-01-02T16:00:00Z'),
      timeZone: 'America/New_York',
      localStartTime: '2030-01-02T09:00:00-05:00',
      localEndTime: '2030-01-02T11:00:00-05:00',
    });
  });

  it('books either repeated DST hour using distinct UTC instants', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      openingTime: '00:00',
      closingTime: '04:00',
      timeZone: 'America/New_York',
    });

    for (const startTime of [
      '2030-11-03T05:00:00.000Z',
      '2030-11-03T06:00:00.000Z',
    ]) {
      await service.createBooking('user-id', {
        ...dto,
        startTime,
        durationHours: 1,
      });
      expect(bookingModel.create).toHaveBeenLastCalledWith(
        expect.objectContaining({ startTime: new Date(startTime) }),
        { transaction },
      );
    }
  });

  it('rejects a booking that passes closing time before the clock moves back', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      openingTime: '00:00',
      closingTime: '01:30',
      timeZone: 'America/New_York',
    });
    await expect(
      service.createBooking('user-id', {
        ...dto,
        startTime: '2030-11-03T05:00:00.000Z',
        durationHours: 1,
      }),
    ).rejects.toThrow('opening hours');
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it('includes court-local times in booking list, detail, and admin responses', async () => {
    const booking = {
      userId: 'user-id',
      startTime: new Date('2030-01-03T03:00:00Z'),
      endTime: new Date('2030-01-03T04:00:00Z'),
      status: BookingStatus.CONFIRMED,
      totalPrice: '25.00',
      court: { timeZone: 'America/New_York' },
      toJSON: () => ({ id: 'booking-id' }),
    };
    bookingModel.findAndCountAll.mockResolvedValue({
      rows: [booking],
      count: 1,
    });
    bookingModel.findByPk.mockResolvedValue(booking);
    const local = {
      timeZone: 'America/New_York',
      localStartTime: '2030-01-02T22:00:00-05:00',
      localEndTime: '2030-01-02T23:00:00-05:00',
    };
    expect(
      (await service.getMyBookings('user-id', new GetBookingsDto())).bookings,
    ).toEqual([expect.objectContaining(local)]);
    expect(await service.getBookingById('booking-id', 'user-id')).toMatchObject(
      local,
    );
    expect(
      (
        await service.getDailyBookings({
          date: '2030-01-02',
          page: 1,
          limit: 10,
        })
      ).bookings,
    ).toEqual([expect.objectContaining(local)]);
  });

  it('rejects starts in the past and non-hourly starts', async () => {
    await expect(
      service.createBooking('user-id', {
        ...dto,
        startTime: '2030-01-01T09:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.createBooking('user-id', {
        ...dto,
        startTime: '2030-01-02T09:30:00.000Z',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns a conflict for a PostgreSQL exclusion constraint violation', async () => {
    bookingModel.create.mockRejectedValue({ original: { code: '23P01' } });
    await expect(service.createBooking('user-id', dto)).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('rejects a court that becomes inactive before the locked read', async () => {
    courtModel.findByPk.mockResolvedValue({
      ...court,
      status: CourtStatus.INACTIVE,
    });
    await expect(service.createBooking('user-id', dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(bookingModel.create).not.toHaveBeenCalled();
  });

  it('permits cancellation at the two-hour deadline but rejects it afterwards', async () => {
    const booking = {
      status: BookingStatus.CONFIRMED,
      startTime: new Date('2030-01-01T12:00:00Z'),
      endTime: new Date('2030-01-01T13:00:00Z'),
      court: { timeZone: 'UTC' },
      toJSON: () => ({}),
      save: vi.fn().mockResolvedValue(undefined),
    };
    bookingModel.findOne.mockResolvedValue(booking);
    await service.cancelBooking('booking-id', 'user-id');
    expect(booking.status).toBe(BookingStatus.CANCELLED);
    expect(booking.save).toHaveBeenCalledOnce();

    booking.status = BookingStatus.CONFIRMED;
    vi.setSystemTime(new Date('2030-01-01T10:00:00.001Z'));
    await expect(
      service.cancelBooking('booking-id', 'user-id'),
    ).rejects.toThrow(
      'Bookings can only be cancelled at least 2 hours before their start time',
    );
  });

  it('intersects court-local date and period filters and scopes results to the user', async () => {
    await service.getMyBookings('user-id', {
      date: '2030-01-01',
      period: BookingPeriod.UPCOMING,
      page: 2,
      limit: 5,
    });
    expect(bookingModel.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'user-id',
          [Op.and]: [
            where(
              literal(COURT_LOCAL_START_DATE_SQL),
              assertCalendarDate('2030-01-01'),
            ),
            { startTime: { [Op.gte]: new Date('2030-01-01T10:00:00Z') } },
          ],
        },
        include: [{ model: Court, required: true }],
        limit: 5,
        offset: 5,
        order: [
          ['startTime', 'DESC'],
          ['id', 'ASC'],
        ],
      }),
    );
  });

  it('lists daily admin bookings by court-local date, not UTC date', async () => {
    bookingModel.findAndCountAll.mockResolvedValue({ rows: [], count: 23 });
    bookingModel.sequelize.query.mockResolvedValue([
      { currency: 'NGN', total: '500.00' },
      { currency: 'USD', total: '50.00' },
    ]);
    const result = await service.getDailyBookings({
      date: '2030-01-02',
      page: 2,
      limit: 10,
    });
    expect(result).toMatchObject({
      bookings: [],
      totalBookings: 23,
      expectedRevenue: [
        { currency: 'NGN', total: '500.00' },
        { currency: 'USD', total: '50.00' },
      ],
      pagination: { total: 23, page: 2, limit: 10, totalPages: 3 },
    });
    expect(bookingModel.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: where(
          literal(COURT_LOCAL_START_DATE_SQL),
          assertCalendarDate('2030-01-02'),
        ),
        include: expect.arrayContaining([
          { model: Court, required: true },
          expect.objectContaining({
            attributes: ['id', 'firstName', 'lastName', 'email'],
          }),
        ]),
        limit: 10,
        offset: 10,
        order: [
          ['startTime', 'ASC'],
          ['id', 'ASC'],
        ],
      }),
    );
    expect(bookingModel.sequelize.query).toHaveBeenCalledWith(
      expect.stringContaining('GROUP BY "Booking"."currency"'),
      {
        replacements: { date: '2030-01-02', status: BookingStatus.CONFIRMED },
        type: QueryTypes.SELECT,
      },
    );
  });

  it('returns no currency totals when there are no confirmed bookings', async () => {
    const result = await service.getDailyBookings({
      date: '2030-01-02',
      page: 1,
      limit: 10,
    });
    expect(result.expectedRevenue).toEqual([]);
  });

  it('returns pagination metadata for a filtered user list', async () => {
    bookingModel.findAndCountAll.mockResolvedValue({ rows: [], count: 21 });
    expect(
      await service.getMyBookings('user-id', { page: 3, limit: 10 }),
    ).toEqual({
      bookings: [],
      pagination: { total: 21, page: 3, limit: 10, totalPages: 3 },
    });
  });

  it('lists all users bookings for admins with filters, safe user fields and pagination', async () => {
    const booking = {
      startTime: new Date('2030-01-03T03:00:00Z'),
      endTime: new Date('2030-01-03T04:00:00Z'),
      court: { timeZone: 'America/New_York' },
      toJSON: () => ({ id: 'booking-id', user: { firstName: 'Ada' } }),
    };
    bookingModel.findAndCountAll.mockResolvedValue({ rows: [booking], count: 21 });

    const result = await service.getAllBookings({
      page: 2,
      limit: 10,
      period: BookingPeriod.PAST,
      date: '2030-01-02',
    });

    expect(bookingModel.findAndCountAll).toHaveBeenCalledWith({
      where: {
        [Op.and]: [
          where(literal(COURT_LOCAL_START_DATE_SQL), assertCalendarDate('2030-01-02')),
          { startTime: { [Op.lt]: new Date('2030-01-01T10:00:00Z') } },
        ],
      },
      include: [
        { model: Court, required: true },
        { model: User, attributes: ['id', 'firstName', 'lastName', 'email'] },
      ],
      order: [['startTime', 'DESC'], ['id', 'ASC']],
      limit: 10,
      offset: 10,
    });
    expect(result).toMatchObject({
      bookings: [{
        id: 'booking-id',
        user: { firstName: 'Ada' },
        localStartTime: '2030-01-02T22:00:00-05:00',
      }],
      pagination: { total: 21, page: 2, limit: 10, totalPages: 3 },
    });
  });

  it('validates pagination parameters and applies defaults for both queries', async () => {
    for (const type of [GetBookingsDto, GetDailyBookingsDto]) {
      const defaults = plainToInstance(type, { date: '2030-01-02' });
      expect(await validate(defaults)).toEqual([]);
      expect(defaults).toMatchObject({ page: 1, limit: 10 });
      const invalid = plainToInstance(type, {
        date: '2030-01-02',
        page: '0',
        limit: '101',
      });
      expect((await validate(invalid)).map((error) => error.property)).toEqual(
        expect.arrayContaining(['page', 'limit']),
      );
    }
  });
});
