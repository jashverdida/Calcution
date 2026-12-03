/**
 * Validation for the Store forms (product, restock, expense, customer, payment). Pure; no React.
 * @module features/store/logic/validate-store
 */
import { resolveTimestamp } from '@/lib/dates';
import { pesosToCentavos } from '@/lib/money';
import type { ProductInput, StoreExpenseInput } from '../types';

/** Longest name or category accepted. */
export const MAX_NAME_LENGTH = 60;

function wholeNumber(text: string): number | null {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

/** Raw product form values. */
export interface ProductFormValues {
  name: string;
  costText: string;
  priceText: string;
  stockText: string;
  thresholdText: string;
}

/** Result of {@link validateProductForm}. */
export interface ProductValidation {
  valid: boolean;
  errors: Partial<Record<'name' | 'cost' | 'price' | 'stock' | 'threshold', string>>;
  value?: ProductInput;
}

/**
 * Validates the product form: name required, cost 0 or more, price above 0, whole-number stock
 * and low-stock threshold (both 0 or more).
 *
 * @example validateProductForm({ name: 'Coke', costText: '12', priceText: '15', stockText: '24', thresholdText: '6' }).value?.unitPriceCentavos // 1500
 */
export function validateProductForm(values: ProductFormValues): ProductValidation {
  const errors: ProductValidation['errors'] = {};
  const name = values.name.trim();
  if (name.length === 0) errors.name = 'Name is required';
  else if (name.length > MAX_NAME_LENGTH)
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer`;

  const cost = pesosToCentavos(values.costText);
  if (cost === null) errors.cost = 'Enter the cost per piece, e.g. 12 or 12.50 (0 if free)';
  const price = pesosToCentavos(values.priceText);
  if (price === null || price <= 0) errors.price = 'Enter the selling price per piece';
  const stock = wholeNumber(values.stockText === '' ? '0' : values.stockText);
  if (stock === null) errors.stock = 'Enter a whole number';
  const threshold = wholeNumber(values.thresholdText === '' ? '0' : values.thresholdText);
  if (threshold === null) errors.threshold = 'Enter a whole number';

  if (
    Object.keys(errors).length > 0 ||
    cost === null ||
    price === null ||
    stock === null ||
    threshold === null
  ) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors,
    value: {
      name,
      unitCostCentavos: cost,
      unitPriceCentavos: price,
      stockQty: stock,
      lowStockThreshold: threshold,
    },
  };
}

/** Raw restock form values. */
export interface RestockFormValues {
  qtyText: string;
  costText: string;
}

/** Result of {@link validateRestockForm}. */
export interface RestockValidation {
  valid: boolean;
  errors: Partial<Record<'qty' | 'cost', string>>;
  value?: { qty: number; unitCostCentavos: number };
}

/** Validates a restock: whole quantity above 0 and a cost per piece of 0 or more. */
export function validateRestockForm(values: RestockFormValues): RestockValidation {
  const errors: RestockValidation['errors'] = {};
  const qty = wholeNumber(values.qtyText);
  if (qty === null || qty <= 0) errors.qty = 'Enter how many pieces (whole number above 0)';
  const cost = pesosToCentavos(values.costText);
  if (cost === null) errors.cost = 'Enter the cost per piece, e.g. 12 or 12.50';
  if (Object.keys(errors).length > 0 || qty === null || cost === null)
    return { valid: false, errors };
  return { valid: true, errors, value: { qty, unitCostCentavos: cost } };
}

/** Raw store expense form values. */
export interface ExpenseFormValues {
  amountText: string;
  category: string;
  note: string;
  /** `YYYY-MM-DD` (Manila). */
  dateText: string;
}

/** Result of {@link validateExpenseForm}. */
export interface ExpenseValidation {
  valid: boolean;
  errors: Partial<Record<'amount' | 'category' | 'date', string>>;
  value?: StoreExpenseInput;
}

/**
 * Validates a store expense: amount above 0, category required, real non-future date.
 *
 * @param values - Raw form values.
 * @param now - Current time (injected for tests).
 * @param keepOccurredAt - Existing timestamp when editing.
 */
export function validateExpenseForm(
  values: ExpenseFormValues,
  now: Date,
  keepOccurredAt?: Date,
): ExpenseValidation {
  const errors: ExpenseValidation['errors'] = {};
  const amount = pesosToCentavos(values.amountText);
  if (amount === null || amount <= 0) errors.amount = 'Enter a valid amount, e.g. 150 or 150.50';
  const category = values.category.trim();
  if (category.length === 0) errors.category = 'Category is required';
  else if (category.length > MAX_NAME_LENGTH)
    errors.category = `Category must be ${MAX_NAME_LENGTH} characters or fewer`;
  const timestamp = resolveTimestamp(values.dateText, now, keepOccurredAt);
  if (timestamp.error) errors.date = timestamp.error;

  if (Object.keys(errors).length > 0 || amount === null || !timestamp.date) {
    return { valid: false, errors };
  }
  const note = values.note.trim();
  return {
    valid: true,
    errors,
    value: {
      amountCentavos: amount,
      category,
      note: note.length > 0 ? note : null,
      occurredAt: timestamp.date,
    },
  };
}

/**
 * Validates a customer name.
 *
 * @returns The trimmed name, or an `error` message.
 */
export function validateCustomerName(
  name: string,
): { name: string; error?: undefined } | { name?: undefined; error: string } {
  const trimmed = name.trim();
  if (trimmed.length === 0) return { error: 'Name is required' };
  if (trimmed.length > MAX_NAME_LENGTH)
    return { error: `Name must be ${MAX_NAME_LENGTH} characters or fewer` };
  return { name: trimmed };
}
