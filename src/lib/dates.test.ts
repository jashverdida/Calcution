import {
  addDays,
  addMonths,
  daysBetween,
  daysInMonth,
  dueDateForPeriod,
  manilaDateTime,
  monthKey,
  monthRange,
  parseManilaDate,
  dayRange,
  resolveTimestamp,
  startOfWeek,
  weekdayOf,
  toManilaDateString,
} from './dates';

describe('monthKey', () => {
  it('uses the Manila calendar, not UTC', () => {
    expect(monthKey('2026-12-31T15:59:59Z')).toBe('2026-12'); // 23:59:59 Manila
    expect(monthKey('2026-12-31T16:00:00Z')).toBe('2027-01'); // 00:00 Manila
  });
});

describe('monthRange', () => {
  it('returns [start, end) in Manila time', () => {
    const { start, end } = monthRange('2026-02');
    expect(start.toISOString()).toBe('2026-01-31T16:00:00.000Z');
    expect(end.toISOString()).toBe('2026-02-28T16:00:00.000Z');
  });
  it('rolls over the year', () => {
    expect(monthRange('2026-12').end.toISOString()).toBe('2026-12-31T16:00:00.000Z');
  });
  it('rejects bad keys', () => {
    expect(() => monthRange('2026-13')).toThrow();
    expect(() => monthRange('26-1')).toThrow();
  });
});

describe('toManilaDateString', () => {
  it('formats the Manila date', () => {
    expect(toManilaDateString('2026-12-03T20:00:00Z')).toBe('2026-12-04');
  });
});

describe('parseManilaDate', () => {
  it('parses to noon Manila', () => {
    expect(parseManilaDate('2026-12-03')?.toISOString()).toBe('2026-12-03T04:00:00.000Z');
  });
  it('round-trips with toManilaDateString', () => {
    const d = parseManilaDate('2028-02-29');
    expect(d && toManilaDateString(d)).toBe('2028-02-29');
  });
  it('rejects impossible dates and bad formats', () => {
    expect(parseManilaDate('2026-02-30')).toBeNull();
    expect(parseManilaDate('2026-2-3')).toBeNull();
    expect(parseManilaDate('nope')).toBeNull();
  });
});

describe('daysInMonth', () => {
  it('handles leap years', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
  });
});

describe('addMonths', () => {
  it('crosses year boundaries both ways', () => {
    expect(addMonths('2026-11', 3)).toBe('2027-02');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-12', 0)).toBe('2026-12');
    expect(addMonths('2026-12', 24)).toBe('2028-12');
  });
});

describe('dueDateForPeriod', () => {
  it('clamps month-end due days', () => {
    expect(dueDateForPeriod(31, '2026-02')).toBe('2026-02-28');
    expect(dueDateForPeriod(31, '2028-02')).toBe('2028-02-29');
    expect(dueDateForPeriod(31, '2026-04')).toBe('2026-04-30');
    expect(dueDateForPeriod(30, '2026-02')).toBe('2026-02-28');
    expect(dueDateForPeriod(31, '2026-12')).toBe('2026-12-31');
    expect(dueDateForPeriod(15, '2026-02')).toBe('2026-02-15');
  });
});

describe('addDays / daysBetween', () => {
  it('moves across month and year ends', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-01', '2026-12-04')).toBe(3);
    expect(daysBetween('2026-12-04', '2026-12-01')).toBe(-3);
  });
});

describe('manilaDateTime', () => {
  it('converts Manila wall-clock time to an instant', () => {
    expect(manilaDateTime('2026-12-15', 8, 0).toISOString()).toBe('2026-12-15T00:00:00.000Z');
    expect(manilaDateTime('2026-12-15', 0, 30).toISOString()).toBe('2026-12-14T16:30:00.000Z');
  });
});

describe('weekdayOf / startOfWeek / dayRange', () => {
  it('finds the Monday of the week, treating Sunday as the end of the week', () => {
    expect(weekdayOf('2026-12-03')).toBe(4);
    expect(startOfWeek('2026-12-03')).toBe('2026-11-30');
    expect(startOfWeek('2026-11-30')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07');
  });
  it('bounds a Manila day', () => {
    const { start, end } = dayRange('2026-12-03');
    expect(start.toISOString()).toBe('2026-12-02T16:00:00.000Z');
    expect(end.toISOString()).toBe('2026-12-03T16:00:00.000Z');
  });
});

describe('resolveTimestamp', () => {
  const now = new Date('2026-12-03T06:00:00.000Z');
  it('uses now for today, noon for past days and keeps the same-day timestamp', () => {
    expect(resolveTimestamp('2026-12-03', now).date).toBe(now);
    expect(resolveTimestamp('2026-12-01', now).date?.toISOString()).toBe(
      '2026-12-01T04:00:00.000Z',
    );
    const keep = new Date('2026-12-01T09:00:00.000Z');
    expect(resolveTimestamp('2026-12-01', now, keep).date).toBe(keep);
  });
  it('rejects future and invalid dates', () => {
    expect(resolveTimestamp('2026-12-04', now).error).toMatch(/future/);
    expect(resolveTimestamp('2026-02-30', now).error).toMatch(/YYYY-MM-DD/);
  });
});
