import { BadRequestException } from '@nestjs/common';
import { DateTime, IANAZone } from 'luxon';

export function assertValidTimeZone(timezone: string): void {
  if (!IANAZone.isValidZone(timezone)) {
    throw new BadRequestException('Invalid date or timezone');
  }
}

export function courtDayRange(
  date: string,
  timezone: string,
): { start: Date; end: Date } {
  assertValidTimeZone(timezone);

  const selectedDate = DateTime.fromISO(date, {
    zone: timezone,
  });

  if (!selectedDate.isValid || selectedDate.toISODate() !== date) {
    throw new BadRequestException('Invalid date or timezone');
  }

  const start = selectedDate.startOf('day');
  const end = start.plus({ days: 1 }).startOf('day');

  return {
    start: start.toUTC().toJSDate(),
    end: end.toUTC().toJSDate(),
  };
}

export function utcDayRange(date: string): { start: Date; end: Date } {
  return courtDayRange(date, 'UTC');
}

export function assertCalendarDate(date: string): string {
  const parsed = DateTime.fromISO(date, { zone: 'utc' });

  if (!parsed.isValid || parsed.toISODate() !== date) {
    throw new BadRequestException('Invalid date or timezone');
  }

  return date;
}

export const COURT_LOCAL_START_DATE_SQL =
  '("Booking"."startTime" AT TIME ZONE "court"."timeZone")::date';

export function timeInSeconds(time: string): number {
  const [hours, minutes, seconds = 0] = time.split(':').map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    !Number.isInteger(seconds) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    throw new BadRequestException('Invalid time format');
  }

  return hours * 3600 + minutes * 60 + seconds;
}

export function toCourtDateTime(instant: Date, timezone: string): DateTime {
  assertValidTimeZone(timezone);

  const local = DateTime.fromJSDate(instant, { zone: 'utc' }).setZone(timezone);

  if (!local.isValid) {
    throw new BadRequestException('Invalid date or timezone');
  }

  return local;
}

export function localTimeSeconds(local: DateTime): number {
  return local.hour * 3600 + local.minute * 60 + local.second;
}

export function formatLocalTime(local: DateTime): string {
  return local.toFormat('HH:mm');
}

export const UTC_DATE_TIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;

export function parseBookingUtcDateTime(
  value: string,
  timezone: string,
): DateTime {
  assertValidTimeZone(timezone);
  if (!UTC_DATE_TIME.test(value)) {
    throw new BadRequestException(
      'startTime must be a valid UTC ISO 8601 timestamp',
    );
  }
  const utc = DateTime.fromISO(value, { zone: 'utc' });
  if (
    !utc.isValid ||
    utc.toFormat("yyyy-MM-dd'T'HH:mm:ss") !== value.slice(0, 19)
  ) {
    throw new BadRequestException(
      'startTime must be a valid UTC ISO 8601 timestamp',
    );
  }
  return utc.setZone(timezone);
}

export function isWithinCourtHours(
  start: DateTime,
  end: DateTime,
  openingTime: string,
  closingTime: string,
): boolean {
  const date = start.toISODate();
  const opening = timeInSeconds(openingTime);
  const closing = timeInSeconds(closingTime);
  if (
    !date ||
    end.toISODate() !== date ||
    localTimeSeconds(start) < opening ||
    localTimeSeconds(start) >= closing ||
    localTimeSeconds(end) < opening ||
    localTimeSeconds(end) > closing
  ) {
    return false;
  }

  const boundaries = (seconds: number) => {
    const local = start.startOf('day').set({
      hour: Math.floor(seconds / 3600),
      minute: Math.floor((seconds % 3600) / 60),
      second: seconds % 60,
      millisecond: 0,
    });
    if (local.toISODate() !== date || localTimeSeconds(local) !== seconds) {
      return [];
    }
    return local.getPossibleOffsets();
  };

  const inside = (instant: DateTime) =>
    instant.toMillis() > start.toMillis() &&
    instant.toMillis() < end.toMillis();
  if (boundaries(closing).some(inside)) {
    return false;
  }
  return !boundaries(opening).some((instant) => {
    const previous = instant.minus({ milliseconds: 1 });
    return (
      inside(instant) &&
      (previous.toISODate() !== date || localTimeSeconds(previous) < opening)
    );
  });
}

const LOCAL_DATE_TIME =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?)(Z|[+-]\d{2}:\d{2})?$/;

export function parseCourtLocalDateTime(
  value: string,
  timezone: string,
): DateTime {
  assertValidTimeZone(timezone);

  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) {
    throw new BadRequestException(
      'Start time must be a court-local date-time with an optional UTC offset',
    );
  }

  const wallTime = DateTime.fromISO(match[1], { zone: 'utc' });
  const local = DateTime.fromISO(match[1], { zone: timezone });

  if (
    !wallTime.isValid ||
    !local.isValid ||
    wallTime.toFormat("yyyy-MM-dd'T'HH:mm") !== match[1].slice(0, 16) ||
    local.toFormat("yyyy-MM-dd'T'HH:mm:ss") !==
      wallTime.toFormat("yyyy-MM-dd'T'HH:mm:ss")
  ) {
    throw new BadRequestException('Invalid booking start time');
  }

  const possibleTimes = local.getPossibleOffsets();
  if (!match[2]) {
    if (possibleTimes.length !== 1) {
      throw new BadRequestException(
        'Ambiguous booking start time; include the court-local UTC offset',
      );
    }
    return local;
  }

  const withOffset = DateTime.fromISO(value, { setZone: true });
  const selected = possibleTimes.find(
    (possible) => possible.toMillis() === withOffset.toMillis(),
  );
  if (!selected) {
    throw new BadRequestException(
      'Start time offset does not match the court timezone',
    );
  }
  return selected;
}

export function courtHourUtcRanges(
  date: string,
  timezone: string,
  hour: number,
): { start: DateTime; end: DateTime }[] {
  assertValidTimeZone(timezone);

  const start = DateTime.fromISO(date, { zone: timezone }).set({
    hour,
    minute: 0,
    second: 0,
    millisecond: 0,
  });

  if (
    !start.isValid ||
    start.toISODate() !== date ||
    start.hour !== hour ||
    start.minute !== 0
  ) {
    return [];
  }

  return start
    .getPossibleOffsets()
    .map((possible) => ({ start: possible, end: possible.plus({ hours: 1 }) }))
    .sort((a, b) => a.start.toMillis() - b.start.toMillis());
}
