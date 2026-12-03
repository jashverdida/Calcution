/**
 * Validates and parses the bill form and the "mark paid" amount. Pure; no React.
 * @module features/bills/logic/validate-bill
 */
import { parseManilaDate } from '@/lib/dates';
import { pesosToCentavos } from '@/lib/money';
import type { BillInput, BillKind } from '../types';
import { baseInstallmentAmount } from './installments';

/** Raw text values from the bill form. */
export interface BillFormValues {
  kind: BillKind;
  name: string;
  /** Recurring: the monthly amount in pesos. Ignored for installments. */
  amountText: string;
  /** Installments: the total in pesos. */
  totalAmountText: string;
  /** Installments: number of months. */
  installmentsText: string;
  dueDayText: string;
  /** `YYYY-MM-DD`. */
  startDate: string;
  remindDaysText: string;
  active: boolean;
}

/** Fields that can carry an error message. */
export type BillField =
  'name' | 'amount' | 'totalAmount' | 'installments' | 'dueDay' | 'startDate' | 'remindDays';

/** Result of {@link validateBillForm}; `value` is set only when `valid`. */
export interface BillValidation {
  valid: boolean;
  errors: Partial<Record<BillField, string>>;
  value?: BillInput;
}

/** Most installments allowed in one plan. */
export const MAX_INSTALLMENTS = 60;

function wholeNumber(text: string): number | null {
  return /^\d+$/.test(text.trim()) ? Number(text.trim()) : null;
}

/**
 * Validates the bill form.
 *
 * Rules: name required; due day 1-31; start date a real `YYYY-MM-DD`; reminder days 0-30.
 * Recurring needs a positive amount. Installments need a positive total and 1-60 months, and the
 * monthly amount is derived (`floor(total / months)`), never typed.
 *
 * @param values - Raw form values.
 * @example
 * validateBillForm({ kind: 'installment', name: 'Shopee', amountText: '', totalAmountText: '1000',
 *   installmentsText: '3', dueDayText: '15', startDate: '2026-12-01', remindDaysText: '3',
 *   active: true }).value?.amountCentavos // 33333
 */
export function validateBillForm(values: BillFormValues): BillValidation {
  const errors: BillValidation['errors'] = {};

  const name = values.name.trim();
  if (name.length === 0) errors.name = 'Name is required';

  const dueDay = wholeNumber(values.dueDayText);
  if (dueDay === null || dueDay < 1 || dueDay > 31) errors.dueDay = 'Enter a day from 1 to 31';

  if (!parseManilaDate(values.startDate)) errors.startDate = 'Use the format YYYY-MM-DD';

  const remindDays = wholeNumber(values.remindDaysText);
  if (remindDays === null || remindDays > 30) errors.remindDays = 'Enter 0 to 30 days';

  let amountCentavos: number | null = null;
  let totalAmountCentavos: number | null = null;
  let totalInstallments: number | null = null;

  if (values.kind === 'recurring') {
    amountCentavos = pesosToCentavos(values.amountText);
    if (amountCentavos === null || amountCentavos <= 0) {
      errors.amount = 'Enter a valid amount, e.g. 1500 or 1499.50';
    }
  } else {
    totalAmountCentavos = pesosToCentavos(values.totalAmountText);
    if (totalAmountCentavos === null || totalAmountCentavos <= 0) {
      errors.totalAmount = 'Enter the total amount, e.g. 12000';
    }
    totalInstallments = wholeNumber(values.installmentsText);
    if (
      totalInstallments === null ||
      totalInstallments < 1 ||
      totalInstallments > MAX_INSTALLMENTS
    ) {
      errors.installments = `Enter 1 to ${MAX_INSTALLMENTS} months`;
    }
    if (totalAmountCentavos && totalInstallments && totalInstallments >= 1) {
      if (totalAmountCentavos < totalInstallments) {
        errors.totalAmount = 'Total must be at least ₱0.01 per month';
      } else {
        amountCentavos = baseInstallmentAmount(totalAmountCentavos, totalInstallments);
      }
    }
  }

  if (
    Object.keys(errors).length > 0 ||
    amountCentavos === null ||
    dueDay === null ||
    remindDays === null
  ) {
    return { valid: false, errors };
  }
  return {
    valid: true,
    errors,
    value: {
      kind: values.kind,
      name,
      amountCentavos,
      totalAmountCentavos,
      dueDay,
      startDate: values.startDate.trim(),
      totalInstallments,
      remindDaysBefore: remindDays,
      active: values.active,
    },
  };
}

/**
 * Parses the amount typed on the "mark paid" screen.
 *
 * @param text - Pesos as typed.
 * @returns Centavos, or `null` if it is not a positive valid amount.
 */
export function parsePaymentAmount(text: string): number | null {
  const centavos = pesosToCentavos(text);
  return centavos !== null && centavos > 0 ? centavos : null;
}
