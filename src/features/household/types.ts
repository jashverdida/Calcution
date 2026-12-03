/**
 * Types for the household ledger feature.
 * @module features/household/types
 */

/**
 * Kind of ledger entry.
 * - `add`: money coming in (contribution, income). Increases the balance.
 * - `deduction`: money taken out of the pool (withdrawal, someone's share). Decreases it.
 * - `expense`: spending. Decreases it.
 */
export type EntryType = 'add' | 'deduction' | 'expense';

/** All entry types, in display order. */
export const ENTRY_TYPES: readonly EntryType[] = ['add', 'deduction', 'expense'];

/** One row of the shared household ledger. Mirrors `household_entries`. */
export interface HouseholdEntry {
  id: string;
  familyId: string;
  type: EntryType;
  /** Always a positive integer; the sign comes from `type`. */
  amountCentavos: number;
  category: string;
  note: string | null;
  /** Auth user id of the member who added it. */
  createdBy: string;
  /** ISO timestamp of when the money moved (not when it was typed in). */
  occurredAt: string;
  /** Set when the entry was created by marking a bill paid (Phase 3). */
  sourceBillPaymentId: string | null;
}

/** Validated data needed to create or update an entry. */
export interface EntryInput {
  type: EntryType;
  amountCentavos: number;
  category: string;
  note: string | null;
  occurredAt: Date;
}

/** Optional filters for the entry list. Omitted fields mean "all". */
export interface EntryFilters {
  /** Creator's user id. */
  memberId?: string;
  type?: EntryType;
  category?: string;
  /** Manila calendar month as `'YYYY-MM'`. */
  month?: string;
}
