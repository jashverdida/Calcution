/**
 * Default category list for household entries. Stored as plain text on each entry, so users may
 * also type their own; making the list editable per family is a later phase.
 * @module features/household/logic/categories
 */

/** Suggested categories shown as quick picks in the entry form. */
export const DEFAULT_HOUSEHOLD_CATEGORIES: readonly string[] = [
  'Food',
  'Groceries',
  'Utilities',
  'Transport',
  'Education',
  'Health',
  'Savings',
  'Allowance',
  'Salary',
  'Other',
];
