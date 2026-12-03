/**
 * Installment math: how a total splits across months, which month each installment falls in,
 * and progress. The last installment absorbs the rounding remainder so the parts sum exactly
 * to the total (e.g. ₱1,000.00 over 3 months = 33333 + 33333 + 33334 centavos).
 * @module features/bills/logic/installments
 */
import { addMonths } from '@/lib/dates';
import type { Bill, BillPayment } from '../types';

/** Fields of a bill that installment math needs. */
type InstallmentPlan = Pick<Bill, 'totalAmountCentavos' | 'totalInstallments' | 'startDate'>;

/**
 * Base monthly amount of an installment plan: `floor(total / months)`.
 *
 * @throws If `total` or `months` is not a positive integer.
 * @example baseInstallmentAmount(100000, 3) // 33333
 */
export function baseInstallmentAmount(total: number, months: number): number {
  if (!Number.isInteger(total) || total <= 0) throw new Error('total must be a positive integer');
  if (!Number.isInteger(months) || months <= 0)
    throw new Error('months must be a positive integer');
  return Math.floor(total / months);
}

/**
 * Amount of a specific installment (1-based). The last one is `total - base * (months - 1)`.
 *
 * @throws If the plan is incomplete or `number` is outside `1..totalInstallments`.
 * @example installmentAmount({ totalAmountCentavos: 100000, totalInstallments: 3, startDate: '2026-01-31' }, 3) // 33334
 */
export function installmentAmount(plan: InstallmentPlan, number: number): number {
  const { totalAmountCentavos: total, totalInstallments: months } = plan;
  if (total === null || months === null) throw new Error('Not an installment plan');
  if (!Number.isInteger(number) || number < 1 || number > months) {
    throw new Error(`Installment ${number} is outside 1..${months}`);
  }
  const base = baseInstallmentAmount(total, months);
  return number === months ? total - base * (months - 1) : base;
}

/**
 * The month (`YYYY-MM`) an installment falls in: installment 1 is the month of `startDate`.
 *
 * @example installmentPeriod({ startDate: '2026-11-15' }, 3) // '2027-01'
 */
export function installmentPeriod(plan: Pick<Bill, 'startDate'>, number: number): string {
  return addMonths(plan.startDate.slice(0, 7), number - 1);
}

/**
 * Which installment a month is, or `null` if the month is outside the plan.
 *
 * @example installmentNumberForPeriod({ startDate: '2026-11-15', totalInstallments: 3 }, '2027-01') // 3
 */
export function installmentNumberForPeriod(
  plan: Pick<Bill, 'startDate' | 'totalInstallments'>,
  period: string,
): number | null {
  if (plan.totalInstallments === null) return null;
  for (let n = 1; n <= plan.totalInstallments; n += 1) {
    if (installmentPeriod(plan, n) === period) return n;
  }
  return null;
}

/** Progress of an installment plan. */
export interface InstallmentProgress {
  paidCount: number;
  remainingCount: number;
  /** Centavos still to pay, based on the planned amounts of the unpaid installments. */
  remainingCentavos: number;
  /** True when every installment has been paid. */
  finished: boolean;
  /** Number of the earliest unpaid installment, or `null` when finished. */
  nextNumber: number | null;
}

/**
 * Computes progress from the recorded payments.
 *
 * @param plan - Installment bill fields.
 * @param payments - Payments for this bill (any extra periods are ignored).
 */
export function installmentProgress(
  plan: InstallmentPlan,
  payments: readonly Pick<BillPayment, 'period'>[],
): InstallmentProgress {
  const months = plan.totalInstallments;
  if (months === null) throw new Error('Not an installment plan');
  const paidPeriods = new Set(payments.map((p) => p.period));
  let paidCount = 0;
  let remainingCentavos = 0;
  let nextNumber: number | null = null;
  for (let n = 1; n <= months; n += 1) {
    if (paidPeriods.has(installmentPeriod(plan, n))) {
      paidCount += 1;
    } else {
      remainingCentavos += installmentAmount(plan, n);
      if (nextNumber === null) nextNumber = n;
    }
  }
  return {
    paidCount,
    remainingCount: months - paidCount,
    remainingCentavos,
    finished: paidCount === months,
    nextNumber,
  };
}
