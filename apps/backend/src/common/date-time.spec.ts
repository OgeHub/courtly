import { DateTime } from 'luxon';
import {
  courtDayRange,
  courtHourUtcRanges,
  parseBookingUtcDateTime,
  parseCourtLocalDateTime,
  toCourtDateTime,
  utcDayRange,
} from './date-time.js';

describe('date-time', () => {
  it('parses a UTC booking timestamp into the court timezone', () => {
    expect(
      parseBookingUtcDateTime(
        '2030-01-02T14:00:00.000Z',
        'America/New_York',
      ).toISO(),
    ).toBe('2030-01-02T09:00:00.000-05:00');
    expect(() =>
      parseBookingUtcDateTime('2030-02-30T14:00:00.000Z', 'UTC'),
    ).toThrow('valid UTC');
    expect(() =>
      parseBookingUtcDateTime('2030-01-02T24:00:00Z', 'UTC'),
    ).toThrow('valid UTC');
  });
  it('converts a court-local calendar day to UTC instants', () => {
    expect(courtDayRange('2030-01-02', 'Africa/Lagos')).toEqual({
      start: new Date('2030-01-01T23:00:00.000Z'),
      end: new Date('2030-01-02T23:00:00.000Z'),
    });
    expect(utcDayRange('2030-01-01')).toEqual({
      start: new Date('2030-01-01T00:00:00.000Z'),
      end: new Date('2030-01-02T00:00:00.000Z'),
    });
  });

  it('maps a local court hour onto a UTC range for storage and booking', () => {
    const [range] = courtHourUtcRanges('2030-01-02', 'America/New_York', 9);
    expect(range?.start.toUTC().toISO()).toBe('2030-01-02T14:00:00.000Z');
    expect(range?.end.toUTC().toISO()).toBe('2030-01-02T15:00:00.000Z');
  });

  it('uses the next local midnight even when midnight is skipped', () => {
    expect(courtDayRange('2018-11-04', 'America/Sao_Paulo')).toEqual({
      start: new Date('2018-11-04T03:00:00Z'),
      end: new Date('2018-11-05T02:00:00Z'),
    });
  });

  it('rejects nonexistent and ambiguous local times, and accepts matching offsets', () => {
    expect(() =>
      parseCourtLocalDateTime('2030-03-10T02:00', 'America/New_York'),
    ).toThrow();
    expect(() =>
      parseCourtLocalDateTime('2030-11-03T01:00', 'America/New_York'),
    ).toThrow('Ambiguous');
    expect(
      parseCourtLocalDateTime('2030-11-03T01:00-04:00', 'America/New_York')
        .toUTC()
        .toISO(),
    ).toBe('2030-11-03T05:00:00.000Z');
    expect(
      parseCourtLocalDateTime('2030-11-03T01:00-05:00', 'America/New_York')
        .toUTC()
        .toISO(),
    ).toBe('2030-11-03T06:00:00.000Z');
    expect(() =>
      parseCourtLocalDateTime('2030-11-03T01:00-06:00', 'America/New_York'),
    ).toThrow('offset');
    expect(() => parseCourtLocalDateTime('2030-01-02T24:00', 'UTC')).toThrow();
  });

  it('returns both repeated hours and skips nonexistent hourly boundaries', () => {
    expect(
      courtHourUtcRanges('2030-11-03', 'America/New_York', 1).map((range) =>
        range.start.toUTC().toISO(),
      ),
    ).toEqual(['2030-11-03T05:00:00.000Z', '2030-11-03T06:00:00.000Z']);
    expect(courtHourUtcRanges('2030-03-10', 'America/New_York', 2)).toEqual([]);
    expect(courtHourUtcRanges('2024-10-06', 'Australia/Lord_Howe', 2)).toEqual(
      [],
    );
  });

  it('keeps an evening local booking on the court calendar date, not the next UTC date', () => {
    expect(
      toCourtDateTime(
        new Date('2030-01-03T03:00:00.000Z'),
        'America/New_York',
      ).toISODate(),
    ).toBe('2030-01-02');
  });

  it('interprets a naive local date-time in the court timezone as UTC', () => {
    const local = parseCourtLocalDateTime(
      '2030-01-02T09:00:00',
      'America/New_York',
    );
    expect(local.toUTC().toISO()).toBe('2030-01-02T14:00:00.000Z');
  });

  it('reads a stored UTC instant back in the court timezone', () => {
    const local = toCourtDateTime(
      new Date('2030-01-02T14:00:00.000Z'),
      'America/New_York',
    );
    expect(local.toISO()).toBe(
      DateTime.fromISO('2030-01-02T09:00:00', {
        zone: 'America/New_York',
      }).toISO(),
    );
  });
});
