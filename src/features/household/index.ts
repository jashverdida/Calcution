/**
 * Public API of the household feature. Other features and routes import only from here.
 * @module features/household
 */
export { BalanceHeader } from './components/balance-header';
export { EntryForm } from './components/entry-form';
export { EntryListItem } from './components/entry-list-item';
export { FilterBar } from './components/filter-bar';
export { HOUSEHOLD_OPS } from './ops';
export { householdOpHandlers } from './sync';
export { useHouseholdEntries } from './hooks/use-household-entries';
export { computeBalance, totalsByCategory, totalsByType } from './logic/balance';
export { DEFAULT_HOUSEHOLD_CATEGORIES } from './logic/categories';
export { availableMonths, filterEntries, sortNewestFirst, usedCategories } from './logic/filters';
export { applyHouseholdOps } from './logic/apply-ops';
export { canEditEntry } from './logic/permissions';
export { ENTRY_TYPES } from './types';
export type { EntryFilters, EntryInput, EntryType, HouseholdEntry } from './types';
