import { computeBalance, signedAmount, totalsByCategory, totalsByType } from './balance';
import { availableMonths, filterEntries, sortNewestFirst, usedCategories } from './filters';
import { canEditEntry } from './permissions';
import { validateEntryForm } from './validate-entry';
import type { EntryType, HouseholdEntry } from '../types';

let n = 0;
function entry(
  type: EntryType,
  amountCentavos: number,
  extra: Partial<HouseholdEntry> = {},
): HouseholdEntry {
  n += 1;
  return {
    id: `id-${String(n).padStart(3, '0')}`,
    familyId: 'fam',
    type,
    amountCentavos,
    category: 'Food',
    note: null,
    createdBy: 'u1',
    occurredAt: '2026-12-03T04:00:00.000Z',
    sourceBillPaymentId: null,
    ...extra,
  };
}

describe('balance', () => {
  it('is 0 for no entries', () => {
    expect(computeBalance([])).toBe(0);
    expect(totalsByType([])).toEqual({ add: 0, deduction: 0, expense: 0 });
  });
  it('adds money in and subtracts deductions and expenses', () => {
    const list = [entry('add', 100000), entry('expense', 25050), entry('deduction', 10000)];
    expect(computeBalance(list)).toBe(64950);
    expect(totalsByType(list)).toEqual({ add: 100000, deduction: 10000, expense: 25050 });
  });
  it('can go negative', () => {
    expect(computeBalance([entry('expense', 1)])).toBe(-1);
  });
  it('signs entries', () => {
    expect(signedAmount({ type: 'add', amountCentavos: 5 })).toBe(5);
    expect(signedAmount({ type: 'deduction', amountCentavos: 5 })).toBe(-5);
  });
  it('totals per category, biggest outflow first', () => {
    const rows = totalsByCategory([
      entry('expense', 500, { category: 'Food' }),
      entry('expense', 900, { category: 'Utilities' }),
      entry('add', 2000, { category: 'Food' }),
    ]);
    expect(rows.map((r) => r.category)).toEqual(['Utilities', 'Food']);
    expect(rows[1]).toMatchObject({ add: 2000, expense: 500, net: 1500 });
  });
});

describe('filters', () => {
  const list = [
    entry('expense', 100, { createdBy: 'u1', category: 'Food' }),
    entry('add', 200, { createdBy: 'u2', category: 'Salary' }),
    // 2026-12-31 23:30 Manila is still December; 2027-01-01 00:30 Manila is January.
    entry('expense', 300, { occurredAt: '2026-12-31T15:30:00.000Z' }),
    entry('expense', 400, { occurredAt: '2026-12-31T16:30:00.000Z' }),
  ];

  it('returns everything with no filters', () => {
    expect(filterEntries(list, {})).toHaveLength(4);
  });
  it('filters by member, type and category', () => {
    expect(filterEntries(list, { memberId: 'u2' })).toHaveLength(1);
    expect(filterEntries(list, { type: 'expense' })).toHaveLength(3);
    expect(filterEntries(list, { category: 'Salary' })).toHaveLength(1);
  });
  it('filters by Manila month at the boundary', () => {
    expect(filterEntries(list, { month: '2026-12' }).map((e) => e.amountCentavos)).toEqual([
      100, 200, 300,
    ]);
    expect(filterEntries(list, { month: '2027-01' }).map((e) => e.amountCentavos)).toEqual([400]);
  });
  it('combines filters', () => {
    expect(filterEntries(list, { type: 'expense', month: '2026-12', memberId: 'u1' })).toHaveLength(
      2,
    );
  });
  it('lists months newest first, including the current month', () => {
    expect(availableMonths(list, new Date('2027-03-10T00:00:00Z'))).toEqual([
      '2027-03',
      '2027-01',
      '2026-12',
    ]);
  });
  it('lists used categories alphabetically', () => {
    expect(usedCategories(list)).toEqual(['Food', 'Salary']);
  });
  it('sorts newest first', () => {
    expect(sortNewestFirst(list)[0].amountCentavos).toBe(400);
  });
});

describe('canEditEntry', () => {
  it('allows the creator and admins only', () => {
    const e = entry('add', 1, { createdBy: 'u1' });
    expect(canEditEntry(e, 'u1', 'member')).toBe(true);
    expect(canEditEntry(e, 'u2', 'admin')).toBe(true);
    expect(canEditEntry(e, 'u2', 'store_owner')).toBe(false);
    expect(canEditEntry(e, 'u2', 'member')).toBe(false);
  });
});

describe('validateEntryForm', () => {
  const now = new Date('2026-12-03T06:00:00.000Z'); // 14:00 Manila, Dec 3
  const base = {
    type: 'expense' as const,
    amountText: '150.50',
    category: ' Food ',
    note: '  rice ',
    dateText: '2026-12-03',
  };

  it('parses a valid form; today uses the current time', () => {
    const r = validateEntryForm(base, now);
    expect(r.valid).toBe(true);
    expect(r.value).toEqual({
      type: 'expense',
      amountCentavos: 15050,
      category: 'Food',
      note: 'rice',
      occurredAt: now,
    });
  });
  it('uses noon Manila for past days and null for an empty note', () => {
    const r = validateEntryForm({ ...base, dateText: '2026-12-01', note: '' }, now);
    expect(r.value?.occurredAt.toISOString()).toBe('2026-12-01T04:00:00.000Z');
    expect(r.value?.note).toBeNull();
  });
  it('keeps the original timestamp when the day is unchanged', () => {
    const original = new Date('2026-12-03T01:23:00.000Z');
    expect(validateEntryForm(base, now, original).value?.occurredAt).toBe(original);
  });
  it('rejects bad amounts', () => {
    for (const amountText of ['', '0', '0.00', 'abc', '1.234', '-5']) {
      expect(validateEntryForm({ ...base, amountText }, now).errors.amount).toBeDefined();
    }
  });
  it('rejects empty and overlong categories', () => {
    expect(validateEntryForm({ ...base, category: '  ' }, now).errors.category).toBeDefined();
    expect(
      validateEntryForm({ ...base, category: 'x'.repeat(41) }, now).errors.category,
    ).toBeDefined();
  });
  it('rejects bad and future dates', () => {
    expect(validateEntryForm({ ...base, dateText: '2026-02-30' }, now).errors.date).toBeDefined();
    expect(validateEntryForm({ ...base, dateText: '2026-12-04' }, now).errors.date).toMatch(
      /future/,
    );
  });
});
