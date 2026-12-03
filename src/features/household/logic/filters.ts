/**
 * Filtering and listing helpers for household entries.
 * @module features/household/logic/filters
 */
import { monthKey } from '@/lib/dates';
import type { EntryFilters, HouseholdEntry } from '../types';

/**
 * Applies the filters; omitted filters match everything. Month uses the Manila calendar.
 *
 * @param entries - Entries to filter.
 * @param filters - Member, type, category and month, all optional.
 * @returns A new array in the original order.
 */
export function filterEntries(
  entries: readonly HouseholdEntry[],
  filters: EntryFilters,
): HouseholdEntry[] {
  return entries.filter(
    (e) =>
      (filters.memberId === undefined || e.createdBy === filters.memberId) &&
      (filters.type === undefined || e.type === filters.type) &&
      (filters.category === undefined || e.category === filters.category) &&
      (filters.month === undefined || monthKey(e.occurredAt) === filters.month),
  );
}

/**
 * Months to offer in the month filter: every month with an entry plus the current one,
 * newest first.
 *
 * @param entries - All entries.
 * @param now - Current time (injected so tests are deterministic).
 * @returns Manila month keys like `['2026-12', '2026-11']`.
 */
export function availableMonths(entries: readonly HouseholdEntry[], now: Date): string[] {
  const months = new Set(entries.map((e) => monthKey(e.occurredAt)));
  months.add(monthKey(now));
  return [...months].sort().reverse();
}

/**
 * Distinct categories used by entries, alphabetical.
 *
 * @param entries - All entries.
 */
export function usedCategories(entries: readonly HouseholdEntry[]): string[] {
  return [...new Set(entries.map((e) => e.category))].sort((a, b) => a.localeCompare(b));
}

/**
 * Sorts newest-first by `occurredAt` (ties by id for a stable order). Returns a new array.
 */
export function sortNewestFirst(entries: readonly HouseholdEntry[]): HouseholdEntry[] {
  return [...entries].sort(
    (a, b) => b.occurredAt.localeCompare(a.occurredAt) || a.id.localeCompare(b.id),
  );
}
