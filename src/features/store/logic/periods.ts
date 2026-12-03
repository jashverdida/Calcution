/**
 * Day / week / month periods in Manila time for the profit summary. Weeks run Monday to Sunday.
 * @module features/store/logic/periods
 */
import {
  addDays,
  addMonths,
  dayRange,
  monthRange,
  startOfWeek,
  toManilaDateString,
} from '@/lib/dates';
import type { PeriodKind } from '../types';

/** A period: half-open instant range `[start, end)` plus a label for the screen. */
export interface PeriodRange {
  start: Date;
  end: Date;
  label: string;
}

/**
 * The period containing `anchor`.
 *
 * @param kind - `day`, `week` (Mon-Sun) or `month`.
 * @param anchor - Any date inside the period, `YYYY-MM-DD`.
 * @example periodRange('week', '2026-12-03').label // '2026-11-30 to 2026-12-06'
 */
export function periodRange(kind: PeriodKind, anchor: string): PeriodRange {
  if (kind === 'day') {
    return { ...dayRange(anchor), label: anchor };
  }
  if (kind === 'week') {
    const first = startOfWeek(anchor);
    const last = addDays(first, 6);
    return {
      start: dayRange(first).start,
      end: dayRange(addDays(first, 7)).start,
      label: `${first} to ${last}`,
    };
  }
  const key = anchor.slice(0, 7);
  return { ...monthRange(key), label: key };
}

/**
 * Moves the anchor one period back or forward.
 *
 * @param delta - `-1` for the previous period, `1` for the next.
 * @returns A new anchor date inside the neighbouring period (months land on day 1).
 * @example shiftAnchor('month', '2026-12-15', -1) // '2026-11-01'
 */
export function shiftAnchor(kind: PeriodKind, anchor: string, delta: number): string {
  if (kind === 'day') return addDays(anchor, delta);
  if (kind === 'week') return addDays(anchor, delta * 7);
  return `${addMonths(anchor.slice(0, 7), delta)}-01`;
}

/**
 * Today's date in Manila, the default anchor.
 *
 * @param now - Current time.
 */
export function todayAnchor(now: Date): string {
  return toManilaDateString(now);
}

/** Whether an ISO timestamp falls inside the period. */
export function inPeriod(timestamp: string, range: Pick<PeriodRange, 'start' | 'end'>): boolean {
  const t = new Date(timestamp).getTime();
  return t >= range.start.getTime() && t < range.end.getTime();
}
