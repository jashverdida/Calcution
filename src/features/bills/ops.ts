/**
 * Offline operations for bills: how a change is described in the outbox.
 * @module features/bills/ops
 */
import { formatPHP } from '@/lib/money';
import type { NewOp } from '@/lib/offline';
import type { BillInput } from './types';

/** Operation type keys (also the handler keys). */
export const BILL_OPS = {
  create: 'bills.create',
  update: 'bills.update',
  delete: 'bills.delete',
  pay: 'bills.pay',
  unpay: 'bills.unpay',
} as const;

const billEntity = (id: string) => ({ type: 'bill', id });
const paymentEntity = (id: string) => ({ type: 'bill_payment', id });

/** Operation: add a bill. */
export function createBillOp(params: { id: string; familyId: string; input: BillInput }): NewOp {
  return {
    type: BILL_OPS.create,
    entity: billEntity(params.id),
    action: 'create',
    refs: [],
    payload: { id: params.id, familyId: params.familyId, input: params.input },
    label: `Add bill ${params.input.name}`,
  };
}

/** Operation: replace a bill's editable fields. */
export function updateBillOp(id: string, input: BillInput): NewOp {
  return {
    type: BILL_OPS.update,
    entity: billEntity(id),
    action: 'update',
    refs: [],
    payload: { id, input },
    label: `Edit bill ${input.name}`,
  };
}

/** Operation: delete a bill. */
export function deleteBillOp(id: string, name: string): NewOp {
  return {
    type: BILL_OPS.delete,
    entity: billEntity(id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Delete bill ${name}`,
  };
}

/**
 * Operation: mark a period paid. The payload also carries what the Household ledger needs to show
 * the matching expense right away (see `applyHouseholdOps`).
 */
export function payBillOp(params: {
  billId: string;
  billName: string;
  period: string;
  amountCentavos: number;
  paymentId: string;
  entryId: string;
  paidAt: string;
  familyId: string;
  userId: string;
}): NewOp {
  return {
    type: BILL_OPS.pay,
    entity: paymentEntity(params.paymentId),
    action: 'create',
    refs: [params.billId],
    payload: { ...params },
    label: `Mark ${params.billName} ${params.period} paid (${formatPHP(params.amountCentavos)})`,
  };
}

/** Operation: undo a payment (also removes its household expense). */
export function unpayBillOp(params: {
  paymentId: string;
  entryId: string;
  billId: string;
  label: string;
}): NewOp {
  return {
    type: BILL_OPS.unpay,
    entity: paymentEntity(params.paymentId),
    action: 'delete',
    refs: [params.billId],
    payload: { paymentId: params.paymentId, entryId: params.entryId, billId: params.billId },
    label: `Undo payment: ${params.label}`,
  };
}
