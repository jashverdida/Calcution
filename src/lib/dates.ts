/**
 * Asia/Manila date helpers. Manila is UTC+8 all year (no daylight saving), so a fixed offset is
 * exact and avoids depending on `Intl` timezone support in the JS engine.
 * Due-date math for bills is added in Phase 3.
 * @module lib/dates
 */

/** IANA timezone used for all day/month boundaries and due-date math. */
export const APP_TIMEZONE = 'Asia/Manila';

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

/** Shifts an instant so its UTC fields read as Manila wall-clock time. */
function toManilaFields(date: Date | string): Date {
  return new Date(new Date(date).getTime() + MANILA_OFFSET_MS);
}

/**
 * Returns the Manila calendar month of an instant as `'YYYY-MM'`.
 *
 * @param date - A `Date` or ISO string.
 * @example monthKey('2026-12-31T16:30:00Z') // '2027-01' (already Jan 1 00:30 in Manila)
 */
export function monthKey(date: Date | string): string {
  const d = toManilaFields(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Returns the instants bounding a Manila calendar month.
 *
 * @param key - Month as `'YYYY-MM'`.
 * @returns `start` (inclusive) and `end` (exclusive, the first instant of the next month).
 * @throws If `key` is not a valid `'YYYY-MM'`.
 */
export function monthRange(key: string): { start: Date; end: Date } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(key);
  if (!match) throw new Error(`Invalid month key: ${key}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  return {
    start: new Date(Date.UTC(year, month - 1, 1) - MANILA_OFFSET_MS),
    end: new Date(Date.UTC(year, month, 1) - MANILA_OFFSET_MS),
  };
}

/**
 * Formats an instant as its Manila calendar date, `'YYYY-MM-DD'`.
 *
 * @example toManilaDateString('2026-12-03T20:00:00Z') // '2026-12-04'
 */
export function toManilaDateString(date: Date | string): string {
  const d = toManilaFields(date);
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${d.getUTCFullYear()}-${month}-${day}`;
}

/**
 * Parses `'YYYY-MM-DD'` as a Manila calendar date.
 *
 * @returns The instant of **noon** in Manila on that day (a safe midpoint that cannot drift into
 * a neighbouring day), or `null` if the text is not a real calendar date (e.g. `2026-02-30`).
 */
export function parseManilaDate(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return new Date(probe.getTime() + 12 * HOUR_MS - MANILA_OFFSET_MS);
}
