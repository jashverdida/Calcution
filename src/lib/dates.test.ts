import { monthKey, monthRange, parseManilaDate, toManilaDateString } from './dates';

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
