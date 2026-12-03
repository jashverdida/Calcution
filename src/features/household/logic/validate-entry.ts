/**
 * Validates and parses the entry form into a typed {@link EntryInput}. Pure; no React.
 * @module features/household/logic/validate-entry
 */
import { parseManilaDate, toManilaDateString } from '@/lib/dates';
import { pesosToCentavos } from '@/lib/money';
import type { EntryInput, EntryType } from '../types';

/** Raw text values from the form. */
export interface EntryFormValues {
  type: EntryType;
  /** Pesos as typed, e.g. `"1,250.50"`. */
  amountText: string;
  category: string;
  note: string;
  /** Manila date as `YYYY-MM-DD`. */
  dateText: string;
}

/** Result of {@link validateEntryForm}: `value` is set only when `valid`. */
export interface EntryValidation {
  valid: boolean;
  errors: Partial<Record<'amount' | 'category' | 'date', string>>;
  value?: EntryInput;
}

/** Longest category name accepted. */
export const MAX_CATEGORY_LENGTH = 40;

/**
 * Validates the form and converts it to an {@link EntryInput}.
 *
 * Rules: amount must be a positive peso value with at most 2 decimals; category is required
 * (max 40 chars); date must be a real `YYYY-MM-DD` and not in the future (Manila time).
 * The timestamp: today -> `now`; the same day as `keepOccurredAt` -> `keepOccurredAt` (so editing
 * a note does not move the time); any other day -> noon Manila.
 *
 * @param values - Raw form values.
 * @param now - Current time (injected for tests).
 * @param keepOccurredAt - Existing timestamp when editing.
 * @example
 * validateEntryForm({ type: 'expense', amountText: '12.5', category: 'Food', note: '',
 *   dateText: '2026-12-03' }, new Date()).value?.amountCentavos // 1250
 */
export function validateEntryForm(
  values: EntryFormValues,
  now: Date,
  keepOccurredAt?: Date,
): EntryValidation {
  const errors: EntryValidation['errors'] = {};

  const amountCentavos = pesosToCentavos(values.amountText);
  if (amountCentavos === null) errors.amount = 'Enter a valid amount, e.g. 150 or 150.50';
  else if (amountCentavos <= 0) errors.amount = 'Amount must be more than 0';

  const category = values.category.trim();
  if (category.length === 0) errors.category = 'Category is required';
  else if (category.length > MAX_CATEGORY_LENGTH) {
    errors.category = `Category must be ${MAX_CATEGORY_LENGTH} characters or fewer`;
  }

  const day = parseManilaDate(values.dateText);
  let occurredAt: Date | undefined;
  if (!day) {
    errors.date = 'Use the format YYYY-MM-DD';
  } else if (values.dateText.trim() > toManilaDateString(now)) {
    errors.date = 'Date cannot be in the future';
  } else if (values.dateText.trim() === toManilaDateString(now)) {
    occurredAt =
      keepOccurredAt && toManilaDateString(keepOccurredAt) === values.dateText.trim()
        ? keepOccurredAt
        : now;
  } else {
    occurredAt =
      keepOccurredAt && toManilaDateString(keepOccurredAt) === values.dateText.trim()
        ? keepOccurredAt
        : day;
  }

  if (Object.keys(errors).length > 0 || amountCentavos === null || !occurredAt) {
    return { valid: false, errors };
  }
  const note = values.note.trim();
  return {
    valid: true,
    errors,
    value: {
      type: values.type,
      amountCentavos,
      category,
      note: note.length > 0 ? note : null,
      occurredAt,
    },
  };
}
