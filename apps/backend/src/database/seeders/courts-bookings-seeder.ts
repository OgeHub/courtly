import { Booking, BookingStatus } from '../../bookings/models/booking.model.js';
import {
  Court,
  CourtStatus,
  SportType,
} from '../../courts/models/court.model.js';
import { User } from '../../users/models/user.model.js';
import { DateTime } from 'luxon';
import { parseCourtLocalDateTime } from '../../common/date-time.js';

export async function seedCourtsAndBookings(): Promise<void> {
  const courtData = [
    {
      id: '00000000-0000-4000-8000-000000000101',
      name: 'Padel Court 1',
      sportType: SportType.PADEL,
      hourlyPrice: '30.00',
    },
    {
      id: '00000000-0000-4000-8000-000000000102',
      name: 'Tennis Court 1',
      sportType: SportType.TENNIS,
      hourlyPrice: '25.00',
    },
    {
      id: '00000000-0000-4000-8000-000000000103',
      name: 'Badminton Court 1',
      sportType: SportType.BADMINTON,
      hourlyPrice: '20.00',
    },
  ];

  const courts: Court[] = [];
  for (const data of courtData) {
    const [court] = await Court.findOrCreate({
      where: { id: data.id },
      defaults: {
        ...data,
        openingTime: '08:00',
        closingTime: '23:00',
        status: CourtStatus.ACTIVE,
      },
    });
    courts.push(court);
  }

  const john = await User.findOne({ where: { email: 'john.doe@example.com' } });
  const jane = await User.findOne({
    where: { email: 'jane.smith@example.com' },
  });
  if (!john || !jane) {
    throw new Error('Seed users must exist before seeding bookings');
  }

  const bookings = [
    {
      id: '00000000-0000-4000-8000-000000000201',
      court: courts[0],
      user: john,
      days: 1,
      hour: 10,
      duration: 2,
    },
    {
      id: '00000000-0000-4000-8000-000000000202',
      court: courts[1],
      user: jane,
      days: 1,
      hour: 14,
      duration: 1,
    },
    {
      id: '00000000-0000-4000-8000-000000000203',
      court: courts[2],
      user: john,
      days: 2,
      hour: 16,
      duration: 1,
    },
    {
      id: '00000000-0000-4000-8000-000000000204',
      court: courts[0],
      user: jane,
      days: -2,
      hour: 12,
      duration: 1,
    },
  ];

  for (const booking of bookings) {
    const date = DateTime.now()
      .setZone(booking.court.timeZone)
      .plus({ days: booking.days })
      .toISODate();
    const startTime = parseCourtLocalDateTime(
      `${date}T${String(booking.hour).padStart(2, '0')}:00`,
      booking.court.timeZone,
    )
      .toUTC()
      .toJSDate();
    const endTime = new Date(startTime.getTime() + booking.duration * 3600000);

    await Booking.findOrCreate({
      where: { id: booking.id },
      defaults: {
        id: booking.id,
        userId: booking.user.id,
        courtId: booking.court.id,
        currency: booking.court.currency,
        startTime,
        endTime,
        totalPrice: (
          Number(booking.court.hourlyPrice) * booking.duration
        ).toFixed(2),
        status: BookingStatus.CONFIRMED,
      },
    });
  }
}
