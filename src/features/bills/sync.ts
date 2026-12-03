/**
 * Handlers that send queued bill operations to the server. Register them with `SyncProvider`.
 * @module features/bills/sync
 */
import { ignoreNotFound, type OpHandlers } from '@/lib/offline';
import { createBill, deleteBill, markBillPaid, unmarkBillPaid, updateBill } from './api/bills-api';
import { BILL_OPS } from './ops';
import type { BillInput } from './types';

/** Server handlers for the bill operations. All are safe to run twice. */
export const billOpHandlers: OpHandlers = {
  [BILL_OPS.create]: (p) =>
    createBill({ id: p.id as string, familyId: p.familyId as string, input: p.input as BillInput }),
  [BILL_OPS.update]: (p) => updateBill(p.id as string, p.input as BillInput),
  [BILL_OPS.delete]: (p) => ignoreNotFound(() => deleteBill(p.id as string)),
  [BILL_OPS.pay]: (p) =>
    markBillPaid({
      billId: p.billId as string,
      period: p.period as string,
      amountCentavos: p.amountCentavos as number,
      paymentId: p.paymentId as string,
      entryId: p.entryId as string,
      paidAt: p.paidAt as string,
    }),
  [BILL_OPS.unpay]: (p) => ignoreNotFound(() => unmarkBillPaid(p.paymentId as string)),
};
