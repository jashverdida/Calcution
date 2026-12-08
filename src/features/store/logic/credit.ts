/**
 * Utang (credit) math: what each customer owes. Pure, integer centavos.
 * @module features/store/logic/credit
 */
import type { CreditEntry, Customer } from '../types';

type Movement = Pick<CreditEntry, 'customerId' | 'type' | 'amountCentavos'>;

/**
 * What one customer owes: charges minus payments. Positive = owes money.
 *
 * @param entries - Credit entries (any customers).
 * @param customerId - The customer.
 */
export function customerBalance(entries: readonly Movement[], customerId: string): number {
  return entries
    .filter((e) => e.customerId === customerId)
    .reduce((sum, e) => sum + (e.type === 'charge' ? e.amountCentavos : -e.amountCentavos), 0);
}

/** Balances of every customer that has entries, as a map of customer id to centavos owed. */
export function balancesByCustomer(entries: readonly Movement[]): Map<string, number> {
  const balances = new Map<string, number>();
  for (const e of entries) {
    const delta = e.type === 'charge' ? e.amountCentavos : -e.amountCentavos;
    balances.set(e.customerId, (balances.get(e.customerId) ?? 0) + delta);
  }
  return balances;
}

/** Total owed by everyone (sum of positive balances). */
export function totalOwed(entries: readonly Movement[]): number {
  let total = 0;
  for (const balance of balancesByCustomer(entries).values()) {
    if (balance > 0) total += balance;
  }
  return total;
}

/**
 * Checks a payment against what is owed. Partial payments are fine; paying more than owed is not.
 *
 * @param amountCentavos - Payment amount.
 * @param owedCentavos - Current balance.
 * @returns An error message, or `null` if the payment is allowed.
 */
export function validatePayment(amountCentavos: number, owedCentavos: number): string | null {
  if (!Number.isInteger(amountCentavos) || amountCentavos <= 0) return 'Enter an amount above 0';
  if (amountCentavos > owedCentavos) return 'That is more than what is owed';
  return null;
}

/** A customer with their balance, for lists. */
export interface CustomerWithBalance {
  customer: Customer;
  owedCentavos: number;
}

/**
 * Customers with balances, those who owe the most first (ties by name).
 *
 * @param customers - All customers.
 * @param entries - All credit entries.
 */
export function customersWithBalances(
  customers: readonly Customer[],
  entries: readonly Movement[],
): CustomerWithBalance[] {
  const balances = balancesByCustomer(entries);
  return customers
    .map((customer) => ({ customer, owedCentavos: balances.get(customer.id) ?? 0 }))
    .sort(
      (a, b) => b.owedCentavos - a.owedCentavos || a.customer.name.localeCompare(b.customer.name),
    );
}

/**
 * Whether a hand-typed amount can be removed without the balance going below zero.
 *
 * @param amountCentavos - The amount to remove.
 * @param owedCentavos - Current balance.
 */
export function canRemoveCharge(amountCentavos: number, owedCentavos: number): boolean {
  return amountCentavos <= owedCentavos;
}
