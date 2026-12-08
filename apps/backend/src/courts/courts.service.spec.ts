import { CourtsService } from './courts.service.js';
import { Court, CourtCurrency, CourtStatus } from './models/court.model.js';
import { Booking } from '../bookings/models/booking.model.js';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateCourtDto } from './dto/update-court.dto.js';
import { CreateCourtDto } from './dto/create-court.dto.js';
import { SportType } from './models/court.model.js';

describe('CourtsService availability', () => {
  const courtModel = { findByPk: vi.fn() };
  const bookingModel = { findAll: vi.fn() };
  const service = new CourtsService(
    courtModel as unknown as typeof Court,
    bookingModel as unknown as typeof Booking,
  );

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2030-01-01T09:30:00Z'));
    courtModel.findByPk.mockResolvedValue({
      id: 'court-id',
      status: CourtStatus.ACTIVE,
      openingTime: '08:30:30',
      closingTime: '12:30:00',
      timeZone: 'UTC',
      currency: CourtCurrency.GBP,
    });
    bookingModel.findAll.mockResolvedValue([
      {
        startTime: new Date('2030-01-01T10:00:00Z'),
        endTime: new Date('2030-01-01T11:00:00Z'),
      },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it('returns only full hourly slots within hours, distinguishing past and booked slots', async () => {
    const result = await service.getCourtAvailability('court-id', '2030-01-01');
    expect(result.openingTime).toBe('08:30:30');
    expect(result.timeZone).toBe('UTC');
    expect(result.currency).toBe(CourtCurrency.GBP);
    expect(result.slots).toEqual([
      {
        startTime: new Date('2030-01-01T09:00:00Z'),
        endTime: new Date('2030-01-01T10:00:00Z'),
        localStartTime: '09:00',
        localEndTime: '10:00',
        status: 'UNAVAILABLE',
      },
      {
        startTime: new Date('2030-01-01T10:00:00Z'),
        endTime: new Date('2030-01-01T11:00:00Z'),
        localStartTime: '10:00',
        localEndTime: '11:00',
        status: 'TAKEN',
      },
      {
        startTime: new Date('2030-01-01T11:00:00Z'),
        endTime: new Date('2030-01-01T12:00:00Z'),
        localStartTime: '11:00',
        localEndTime: '12:00',
        status: 'AVAILABLE',
      },
    ]);
  });

  it('builds hourly slots in the court timezone and returns UTC instants', async () => {
    courtModel.findByPk.mockResolvedValue({
      id: 'court-id',
      status: CourtStatus.ACTIVE,
      openingTime: '08:30:30',
      closingTime: '12:30:00',
      timeZone: 'Africa/Lagos',
    });
    bookingModel.findAll.mockResolvedValue([
      {
        startTime: new Date('2030-01-01T10:00:00Z'),
        endTime: new Date('2030-01-01T11:00:00Z'),
      },
    ]);

    const result = await service.getCourtAvailability('court-id', '2030-01-01');

    expect(result.timeZone).toBe('Africa/Lagos');
    expect(result.slots).toEqual([
      {
        startTime: new Date('2030-01-01T08:00:00Z'),
        endTime: new Date('2030-01-01T09:00:00Z'),
        localStartTime: '09:00',
        localEndTime: '10:00',
        status: 'UNAVAILABLE',
      },
      {
        startTime: new Date('2030-01-01T09:00:00Z'),
        endTime: new Date('2030-01-01T10:00:00Z'),
        localStartTime: '10:00',
        localEndTime: '11:00',
        status: 'UNAVAILABLE',
      },
      {
        startTime: new Date('2030-01-01T10:00:00Z'),
        endTime: new Date('2030-01-01T11:00:00Z'),
        localStartTime: '11:00',
        localEndTime: '12:00',
        status: 'TAKEN',
      },
    ]);
  });

  it('returns distinct bookable slots for both occurrences of a repeated hour', async () => {
    courtModel.findByPk.mockResolvedValue({
      id: 'court-id',
      status: CourtStatus.ACTIVE,
      openingTime: '00:00',
      closingTime: '04:00',
      timeZone: 'America/New_York',
    });
    bookingModel.findAll.mockResolvedValue([
      {
        startTime: new Date('2030-11-03T06:00:00Z'),
        endTime: new Date('2030-11-03T07:00:00Z'),
      },
    ]);
    const result = await service.getCourtAvailability('court-id', '2030-11-03');
    expect(
      result.slots.map((slot) => [
        slot.startTime.toISOString(),
        slot.localStartTime,
        slot.status,
      ]),
    ).toEqual([
      ['2030-11-03T04:00:00.000Z', '00:00', 'AVAILABLE'],
      ['2030-11-03T05:00:00.000Z', '01:00', 'AVAILABLE'],
      ['2030-11-03T06:00:00.000Z', '01:00', 'TAKEN'],
      ['2030-11-03T07:00:00.000Z', '02:00', 'AVAILABLE'],
      ['2030-11-03T08:00:00.000Z', '03:00', 'AVAILABLE'],
    ]);
  });

  it('omits skipped spring hours and respects closing time across the jump', async () => {
    courtModel.findByPk.mockResolvedValue({
      id: 'court-id',
      status: CourtStatus.ACTIVE,
      openingTime: '00:00',
      closingTime: '02:30',
      timeZone: 'America/New_York',
    });
    bookingModel.findAll.mockResolvedValue([]);
    const result = await service.getCourtAvailability('court-id', '2030-03-10');
    expect(result.slots.map((slot) => slot.localStartTime)).toEqual(['00:00']);
  });

  it('requires a valid timeZone when creating a court', async () => {
    const base = {
      name: 'Court',
      sportType: SportType.TENNIS,
      hourlyPrice: 20,
      openingTime: '08:00',
      closingTime: '22:00',
    };
    for (const timeZone of [undefined, null, 'not/a-zone']) {
      const errors = await validate(
        plainToInstance(CreateCourtDto, { ...base, timeZone }),
      );
      expect(errors.map((error) => error.property)).toContain('timeZone');
    }
    expect(
      await validate(
        plainToInstance(CreateCourtDto, {
          ...base,
          timeZone: 'Africa/Lagos',
        }),
      ),
    ).toEqual([]);
  });

  it('rejects null court updates instead of allowing them into opening-hour or price checks', async () => {
    const dto = plainToInstance(UpdateCourtDto, {
      openingTime: null,
      hourlyPrice: null,
    });
    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toEqual(
      expect.arrayContaining(['openingTime', 'hourlyPrice']),
    );
  });
});
