/**
 * Asia/Manila date and due-date helpers. Manila is UTC+8 all year (no daylight saving), so a fixed offset is
 * exact and avoids depending on `Intl` timezone support in the JS engine.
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

/**
 * Number of days in a calendar month.
 *
 * @param year - Four-digit year.
 * @param month - 1-12.
 * @example daysInMonth(2028, 2) // 29
 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Adds whole months to a `'YYYY-MM'` key.
 *
 * @example addMonths('2026-11', 3) // '2027-02'
 * @example addMonths('2026-01', -1) // '2025-12'
 * @throws If `key` is not a valid month key.
 */
export function addMonths(key: string, count: number): string {
  const { start } = monthRange(key);
  const [year, month] = monthKey(start).split('-').map(Number);
  const index = year * 12 + (month - 1) + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/**
 * The due date of a monthly bill in a given month, clamped to the month's last day, so a due day
 * of 31 becomes Feb 28/29, Apr 30, and so on.
 *
 * @param dueDay - 1-31.
 * @param period - Month as `'YYYY-MM'`.
 * @returns `'YYYY-MM-DD'`.
 * @example dueDateForPeriod(31, '2026-02') // '2026-02-28'
 */
export function dueDateForPeriod(dueDay: number, period: string): string {
  monthRange(period); // validates the key
  const [year, month] = period.split('-').map(Number);
  const day = Math.min(Math.max(dueDay, 1), daysInMonth(year, month));
  return `${period}-${String(day).padStart(2, '0')}`;
}

/**
 * Adds days to a `'YYYY-MM-DD'` date (negative to subtract).
 *
 * @example addDays('2026-03-01', -1) // '2026-02-28'
 * @throws If `date` is not a real calendar date.
 */
export function addDays(date: string, days: number): string {
  const parsed = parseManilaDate(date);
  if (!parsed) throw new Error(`Invalid date: ${date}`);
  return toManilaDateString(new Date(parsed.getTime() + days * 24 * HOUR_MS));
}

/**
 * Whole days from `from` to `to` (both `'YYYY-MM-DD'`); negative if `to` is earlier.
 *
 * @example daysBetween('2026-12-01', '2026-12-04') // 3
 */
export function daysBetween(from: string, to: string): number {
  const a = parseManilaDate(from);
  const b = parseManilaDate(to);
  if (!a || !b) throw new Error('Invalid date');
  return Math.round((b.getTime() - a.getTime()) / (24 * HOUR_MS));
}

/**
 * The instant of a given wall-clock time in Manila.
 *
 * @param date - `'YYYY-MM-DD'`.
 * @param hour - 0-23.
 * @param minute - 0-59.
 * @example manilaDateTime('2026-12-15', 8, 0).toISOString() // '2026-12-15T00:00:00.000Z'
 */
export function manilaDateTime(date: string, hour: number, minute = 0): Date {
  const noon = parseManilaDate(date);
  if (!noon) throw new Error(`Invalid date: ${date}`);
  return new Date(noon.getTime() + (hour - 12) * HOUR_MS + minute * 60 * 1000);
}

/**
 * Day of week of a `'YYYY-MM-DD'` date: 0 = Sunday ... 6 = Saturday.
 *
 * @example weekdayOf('2026-12-03') // 4 (Thursday)
 */
export function weekdayOf(date: string): number {
  const parsed = parseManilaDate(date);
  if (!parsed) throw new Error(`Invalid date: ${date}`);
  return toManilaFields(parsed).getUTCDay();
}

/**
 * The instants bounding one Manila calendar day.
 *
 * @param date - `'YYYY-MM-DD'`.
 * @returns `start` (00:00 Manila, inclusive) and `end` (next 00:00, exclusive).
 */
export function dayRange(date: string): { start: Date; end: Date } {
  const start = manilaDateTime(date, 0);
  return { start, end: new Date(start.getTime() + 24 * HOUR_MS) };
}

/**
 * The Monday on or before a date (weeks run Monday to Sunday).
 *
 * @example startOfWeek('2026-12-06') // '2026-11-30' (a Sunday belongs to the week starting Monday)
 */
export function startOfWeek(date: string): string {
  const sinceMonday = (weekdayOf(date) + 6) % 7;
  return addDays(date, -sinceMonday);
}

/**
 * Turns the date typed in a form into the timestamp to store.
 *
 * Rules: `dateText` must be a real `YYYY-MM-DD` and not later than today (Manila). Today uses
 * `now`; the same day as `keep` keeps `keep` (so editing a note does not move the time); any
 * other day becomes noon Manila.
 *
 * @param dateText - Date typed by the user.
 * @param now - Current time (injected for tests).
 * @param keep - Existing timestamp when editing.
 * @returns `{ date }` on success or `{ error }` with a message to show.
 */
export function resolveTimestamp(
  dateText: string,
  now: Date,
  keep?: Date,
): { date: Date; error?: undefined } | { date?: undefined; error: string } {
  const text = dateText.trim();
  const day = parseManilaDate(text);
  if (!day) return { error: 'Use the format YYYY-MM-DD' };
  const today = toManilaDateString(now);
  if (text > today) return { error: 'Date cannot be in the future' };
  if (keep && toManilaDateString(keep) === text) return { date: keep };
  return { date: text === today ? now : day };
}
