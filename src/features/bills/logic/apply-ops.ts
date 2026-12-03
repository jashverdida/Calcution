/**
 * Lays queued (not yet synced) bill changes on top of the server's bills and payments so the
 * screen shows what the user just did. Pure. Re-applying an operation the server already reflects
 * is harmless.
 * @module features/bills/logic/apply-ops
 */
import type { Op } from '@/lib/offline';
import { BILL_OPS } from '../ops';
import type { Bill, BillInput, BillPayment } from '../types';

/** Bills and their payments, loaded together. */
export interface BillsData {
  bills: Bill[];
  payments: BillPayment[];
}

function withInput(bill: Bill, input: BillInput): Bill {
  return { ...bill, ...input, id: bill.id, familyId: bill.familyId, kind: bill.kind };
}

/**
 * @param data - Bills and payments as last loaded from the server (or cache).
 * @param ops - Waiting and just-sent operations, oldest first.
 * @returns A new `BillsData` with the operations applied.
 */
export function applyBillOps(data: BillsData, ops: readonly Op[]): BillsData {
  let bills = [...data.bills];
  let payments = [...data.payments];
  for (const op of ops) {
    const p = op.payload;
    switch (op.type) {
      case BILL_OPS.create:
        if (!bills.some((b) => b.id === p.id)) {
          bills.push({
            id: p.id as string,
            familyId: p.familyId as string,
            ...(p.input as BillInput),
          });
        }
        break;
      case BILL_OPS.update:
        bills = bills.map((b) => (b.id === p.id ? withInput(b, p.input as BillInput) : b));
        break;
      case BILL_OPS.delete:
        bills = bills.filter((b) => b.id !== p.id);
        break;
      case BILL_OPS.pay: {
        const exists = payments.some(
          (x) => x.id === p.paymentId || (x.billId === p.billId && x.period === p.period),
        );
        if (!exists) {
          payments.push({
            id: p.paymentId as string,
            billId: p.billId as string,
            period: p.period as string,
            amountCentavos: p.amountCentavos as number,
            paidAt: p.paidAt as string,
            paidBy: p.userId as string,
            householdEntryId: p.entryId as string,
          });
        }
        break;
      }
      case BILL_OPS.unpay:
        payments = payments.filter((x) => x.id !== p.paymentId);
        break;
    }
  }
  return { bills, payments };
}
