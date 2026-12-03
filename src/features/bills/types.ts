/**
 * Types for the bills & reminders feature.
 * @module features/bills/types
 */

/** `recurring`: same amount every month (WiFi, electricity). `installment`: a total split over N months. */
export type BillKind = 'recurring' | 'installment';

/** A bill or installment plan. Mirrors the `bills` table. */
export interface Bill {
  id: string;
  familyId: string;
  name: string;
  kind: BillKind;
  /** Monthly amount in centavos. For installments this is the base amount; the last one absorbs rounding. */
  amountCentavos: number;
  /** Installments only: the full amount being split. */
  totalAmountCentavos: number | null;
  /** Day of month it is due (1-31). Clamped to the month's last day when needed. */
  dueDay: number;
  /** `YYYY-MM-DD`. Recurring: first applicable month. Installment: month of installment #1. */
  startDate: string;
  /** Installments only: how many monthly payments. */
  totalInstallments: number | null;
  /** Days before the due date to send the first reminder (0 = only on the due date). */
  remindDaysBefore: number;
  /** Inactive bills are kept but get no reminders. */
  active: boolean;
}

/** A recorded payment of one bill period. Mirrors `bill_payments`. */
export interface BillPayment {
  id: string;
  billId: string;
  /** Month paid for, `YYYY-MM`. */
  period: string;
  amountCentavos: number;
  paidAt: string;
  paidBy: string;
  /** The household expense created with this payment. */
  householdEntryId: string;
}

/** Validated data to create or update a bill. */
export interface BillInput {
  kind: BillKind;
  name: string;
  amountCentavos: number;
  totalAmountCentavos: number | null;
  dueDay: number;
  startDate: string;
  totalInstallments: number | null;
  remindDaysBefore: number;
  active: boolean;
}

/** One due date of a bill: a month, its due date and the amount expected. */
export interface BillOccurrence {
  billId: string;
  /** `YYYY-MM`. */
  period: string;
  /** `YYYY-MM-DD`, already clamped to the month length. */
  dueDate: string;
  amountCentavos: number;
  /** Installments only: 1-based installment number. */
  installmentNumber: number | null;
  paid: boolean;
}

/** Where an occurrence stands relative to today. */
export type BillStatus = 'paid' | 'overdue' | 'due_today' | 'due_soon' | 'upcoming';
