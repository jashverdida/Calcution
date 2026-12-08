/**
 * Offline operations for the Store: how each change is described in the outbox.
 *
 * Payloads are flat (no nested `input`) on purpose: when an edit is merged into a not-yet-sent
 * create, the outbox shallow-merges payloads, so an edit only overrides the fields it carries
 * (for example a product edit never wipes the initial stock of its pending create).
 * @module features/store/ops
 */
import { formatPHP } from '@/lib/money';
import type { NewOp } from '@/lib/offline';
import type { ProductInput, ShoppingItem, StoreExpenseInput } from './types';

/** Operation type keys (also the handler keys). */
export const STORE_OPS = {
  productCreate: 'store.product.create',
  productUpdate: 'store.product.update',
  productArchive: 'store.product.archive',
  stockAdjust: 'store.stock.adjust',
  saleCreate: 'store.sale.create',
  saleVoid: 'store.sale.void',
  restockCreate: 'store.restock.create',
  expenseCreate: 'store.expense.create',
  expenseUpdate: 'store.expense.update',
  expenseDelete: 'store.expense.delete',
  customerCreate: 'store.customer.create',
  customerArchive: 'store.customer.archive',
  paymentCreate: 'store.payment.create',
  paymentVoid: 'store.payment.void',
  chargeCreate: 'store.charge.create',
  chargeVoid: 'store.charge.void',
  listaCreate: 'store.lista.create',
  listaUpdate: 'store.lista.update',
  listaDelete: 'store.lista.delete',
} as const;

const entity = (type: string, id: string) => ({ type, id });

/** Operation: add a product (with its starting stock). */
export function createProductOp(params: {
  id: string;
  familyId: string;
  input: ProductInput;
}): NewOp {
  const { id, familyId, input } = params;
  return {
    type: STORE_OPS.productCreate,
    entity: entity('product', id),
    action: 'create',
    refs: [],
    payload: { id, familyId, ...input },
    label: `Add product ${input.name}`,
  };
}

/** Operation: change a product's name, cost, price and low-stock level (not its stock). */
export function updateProductOp(
  id: string,
  input: Pick<
    ProductInput,
    'name' | 'unitCostCentavos' | 'unitPriceCentavos' | 'lowStockThreshold'
  >,
): NewOp {
  return {
    type: STORE_OPS.productUpdate,
    entity: entity('product', id),
    action: 'update',
    refs: [],
    payload: {
      id,
      name: input.name,
      unitCostCentavos: input.unitCostCentavos,
      unitPriceCentavos: input.unitPriceCentavos,
      lowStockThreshold: input.lowStockThreshold,
    },
    label: `Edit product ${input.name}`,
  };
}

/** Operation: remove (archive) a product. */
export function archiveProductOp(id: string, name: string): NewOp {
  return {
    type: STORE_OPS.productArchive,
    entity: entity('product', id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Remove product ${name}`,
  };
}

/** Operation: a stock recount, as a +/- amount. */
export function adjustStockOp(params: {
  id: string;
  productId: string;
  productName: string;
  delta: number;
}): NewOp {
  const sign = params.delta > 0 ? '+' : '';
  return {
    type: STORE_OPS.stockAdjust,
    entity: entity('stock_adjustment', params.id),
    action: 'create',
    refs: [params.productId],
    payload: { id: params.id, productId: params.productId, delta: params.delta },
    label: `Stock ${params.productName} ${sign}${params.delta}`,
  };
}

/** Operation: record a sale. Carries the price and cost the seller saw (the sale's snapshot). */
export function createSaleOp(params: {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  unitPriceCentavos: number;
  unitCostCentavos: number;
  soldAt: string;
  soldBy: string;
  customerId: string | null;
  creditId: string | null;
}): NewOp {
  const refs = [params.productId, ...(params.customerId ? [params.customerId] : [])];
  return {
    type: STORE_OPS.saleCreate,
    entity: entity('sale', params.id),
    action: 'create',
    refs,
    payload: { ...params },
    label: `Sale ${params.qty} × ${params.productName} (${formatPHP(params.qty * params.unitPriceCentavos)})${
      params.customerId ? ' on utang' : ''
    }`,
  };
}

/** Operation: void a sale (restores stock, removes its utang charge). */
export function voidSaleOp(params: {
  id: string;
  productId: string;
  productName: string;
  qty: number;
}): NewOp {
  return {
    type: STORE_OPS.saleVoid,
    entity: entity('sale', params.id),
    action: 'delete',
    refs: [params.productId],
    payload: { id: params.id, productId: params.productId, qty: params.qty },
    label: `Void sale ${params.qty} × ${params.productName}`,
  };
}

/** Operation: add stock to a product. */
export function createRestockOp(params: {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  unitCostCentavos: number;
  updateCost: boolean;
  restockedAt: string;
}): NewOp {
  return {
    type: STORE_OPS.restockCreate,
    entity: entity('restock', params.id),
    action: 'create',
    refs: [params.productId],
    payload: { ...params },
    label: `Restock ${params.qty} × ${params.productName}`,
  };
}

/** Operation: add a store expense. */
export function createExpenseOp(params: {
  id: string;
  familyId: string;
  input: StoreExpenseInput;
}): NewOp {
  const { id, familyId, input } = params;
  return {
    type: STORE_OPS.expenseCreate,
    entity: entity('store_expense', id),
    action: 'create',
    refs: [],
    payload: {
      id,
      familyId,
      amountCentavos: input.amountCentavos,
      category: input.category,
      note: input.note,
      occurredAt: input.occurredAt.toISOString(),
    },
    label: `Add expense ${formatPHP(input.amountCentavos)} (${input.category})`,
  };
}

/** Operation: edit a store expense. */
export function updateExpenseOp(id: string, input: StoreExpenseInput): NewOp {
  return {
    type: STORE_OPS.expenseUpdate,
    entity: entity('store_expense', id),
    action: 'update',
    refs: [],
    payload: {
      id,
      amountCentavos: input.amountCentavos,
      category: input.category,
      note: input.note,
      occurredAt: input.occurredAt.toISOString(),
    },
    label: `Edit expense ${formatPHP(input.amountCentavos)} (${input.category})`,
  };
}

/** Operation: delete a store expense. */
export function deleteExpenseOp(id: string, summary: string): NewOp {
  return {
    type: STORE_OPS.expenseDelete,
    entity: entity('store_expense', id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Delete expense ${summary}`,
  };
}

/** Operation: add a customer. */
export function createCustomerOp(params: {
  id: string;
  familyId: string;
  name: string;
  note: string | null;
}): NewOp {
  return {
    type: STORE_OPS.customerCreate,
    entity: entity('customer', params.id),
    action: 'create',
    refs: [],
    payload: { ...params },
    label: `Add customer ${params.name}`,
  };
}

/** Operation: remove (archive) a customer who owes nothing. */
export function archiveCustomerOp(id: string, name: string): NewOp {
  return {
    type: STORE_OPS.customerArchive,
    entity: entity('customer', id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Remove customer ${name}`,
  };
}

/** Operation: a utang payment. */
export function createPaymentOp(params: {
  id: string;
  customerId: string;
  customerName: string;
  amountCentavos: number;
  occurredAt: string;
}): NewOp {
  return {
    type: STORE_OPS.paymentCreate,
    entity: entity('credit_entry', params.id),
    action: 'create',
    refs: [params.customerId],
    payload: { ...params },
    label: `Utang payment ${formatPHP(params.amountCentavos)} from ${params.customerName}`,
  };
}

/** Operation: undo a utang payment. */
export function voidPaymentOp(params: {
  id: string;
  customerId: string;
  customerName: string;
}): NewOp {
  return {
    type: STORE_OPS.paymentVoid,
    entity: entity('credit_entry', params.id),
    action: 'delete',
    refs: [params.customerId],
    payload: { ...params },
    label: `Undo utang payment from ${params.customerName}`,
  };
}

/** Operation: add an item to the lista. */
export function createListaOp(familyId: string, item: ShoppingItem): NewOp {
  return {
    type: STORE_OPS.listaCreate,
    entity: entity('shopping_item', item.id),
    action: 'create',
    refs: item.productId ? [item.productId] : [],
    payload: { familyId, ...item },
    label: `Add to lista: ${item.name}`,
  };
}

/** Operation: change a lista item (including ticking it). Carries the whole item. */
export function updateListaOp(item: ShoppingItem): NewOp {
  return {
    type: STORE_OPS.listaUpdate,
    entity: entity('shopping_item', item.id),
    action: 'update',
    refs: item.productId ? [item.productId] : [],
    payload: { ...item },
    label: `Lista: ${item.name}`,
  };
}

/** Operation: remove a lista item. */
export function deleteListaOp(id: string, name: string): NewOp {
  return {
    type: STORE_OPS.listaDelete,
    entity: entity('shopping_item', id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Remove from lista: ${name}`,
  };
}

/** Operation: a utang amount typed in by hand. */
export function createChargeOp(params: {
  id: string;
  customerId: string;
  customerName: string;
  amountCentavos: number;
  occurredAt: string;
}): NewOp {
  return {
    type: STORE_OPS.chargeCreate,
    entity: entity('credit_entry', params.id),
    action: 'create',
    refs: [params.customerId],
    payload: { ...params },
    label: `Utang ${formatPHP(params.amountCentavos)} for ${params.customerName}`,
  };
}

/** Operation: undo a hand-typed utang amount. */
export function voidChargeOp(params: {
  id: string;
  customerId: string;
  customerName: string;
}): NewOp {
  return {
    type: STORE_OPS.chargeVoid,
    entity: entity('credit_entry', params.id),
    action: 'delete',
    refs: [params.customerId],
    payload: { ...params },
    label: `Remove utang of ${params.customerName}`,
  };
}
