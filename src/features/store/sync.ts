/**
 * Handlers that send queued Store operations to the server. Register them with `SyncProvider`.
 * Every handler is safe to run twice (client ids, ignore-duplicate inserts, idempotent RPCs, and
 * deletes that treat "not found" as done).
 * @module features/store/sync
 */
import { ignoreNotFound, type OpHandlers } from '@/lib/offline';
import {
  addCreditCharge,
  adjustStock,
  archiveCustomer,
  archiveProduct,
  createCustomer,
  createShoppingItem,
  deleteShoppingItem,
  updateShoppingItem,
  createProduct,
  createStoreExpense,
  deleteStoreExpense,
  logRestock,
  logSale,
  recordCreditPayment,
  updateProduct,
  updateStoreExpense,
  voidCreditCharge,
  voidCreditPayment,
  voidSale,
} from './api/store-api';
import { STORE_OPS } from './ops';
import type { ShoppingItem } from './types';

const str = (v: unknown) => v as string;
const num = (v: unknown) => v as number;

const item = (p: Record<string, unknown>): ShoppingItem => ({
  id: str(p.id),
  name: str(p.name),
  qty: num(p.qty),
  unitPriceCentavos: num(p.unitPriceCentavos),
  productId: (p.productId as string | null) ?? null,
  checked: p.checked as boolean,
});

/** Server handlers for the Store operations. */
export const storeOpHandlers: OpHandlers = {
  [STORE_OPS.productCreate]: (p) =>
    createProduct({
      id: str(p.id),
      familyId: str(p.familyId),
      input: {
        name: str(p.name),
        unitCostCentavos: num(p.unitCostCentavos),
        unitPriceCentavos: num(p.unitPriceCentavos),
        stockQty: num(p.stockQty),
        lowStockThreshold: num(p.lowStockThreshold),
      },
    }),
  [STORE_OPS.productUpdate]: (p) =>
    updateProduct(str(p.id), {
      name: str(p.name),
      unitCostCentavos: num(p.unitCostCentavos),
      unitPriceCentavos: num(p.unitPriceCentavos),
      lowStockThreshold: num(p.lowStockThreshold),
    }),
  [STORE_OPS.productArchive]: (p) => ignoreNotFound(() => archiveProduct(str(p.id))),
  [STORE_OPS.stockAdjust]: (p) =>
    adjustStock({ id: str(p.id), productId: str(p.productId), delta: num(p.delta) }),
  [STORE_OPS.saleCreate]: (p) =>
    logSale({
      id: str(p.id),
      productId: str(p.productId),
      qty: num(p.qty),
      customerId: (p.customerId as string | null) ?? undefined,
      creditId: (p.creditId as string | null) ?? undefined,
      unitPriceCentavos: num(p.unitPriceCentavos),
      unitCostCentavos: num(p.unitCostCentavos),
      soldAt: str(p.soldAt),
    }),
  [STORE_OPS.saleVoid]: (p) => ignoreNotFound(() => voidSale(str(p.id))),
  [STORE_OPS.restockCreate]: (p) =>
    logRestock({
      id: str(p.id),
      productId: str(p.productId),
      qty: num(p.qty),
      unitCostCentavos: num(p.unitCostCentavos),
      updateCost: p.updateCost as boolean,
      restockedAt: str(p.restockedAt),
    }),
  [STORE_OPS.expenseCreate]: (p) =>
    createStoreExpense({
      id: str(p.id),
      familyId: str(p.familyId),
      input: {
        amountCentavos: num(p.amountCentavos),
        category: str(p.category),
        note: (p.note as string | null) ?? null,
        occurredAt: new Date(str(p.occurredAt)),
      },
    }),
  [STORE_OPS.expenseUpdate]: (p) =>
    updateStoreExpense(str(p.id), {
      amountCentavos: num(p.amountCentavos),
      category: str(p.category),
      note: (p.note as string | null) ?? null,
      occurredAt: new Date(str(p.occurredAt)),
    }),
  [STORE_OPS.expenseDelete]: (p) => ignoreNotFound(() => deleteStoreExpense(str(p.id))),
  [STORE_OPS.customerCreate]: (p) =>
    createCustomer({
      id: str(p.id),
      familyId: str(p.familyId),
      name: str(p.name),
      note: (p.note as string | null) ?? null,
    }),
  [STORE_OPS.customerArchive]: (p) => ignoreNotFound(() => archiveCustomer(str(p.id))),
  [STORE_OPS.paymentCreate]: (p) =>
    recordCreditPayment({
      id: str(p.id),
      customerId: str(p.customerId),
      amountCentavos: num(p.amountCentavos),
      occurredAt: str(p.occurredAt),
    }),
  [STORE_OPS.paymentVoid]: (p) => ignoreNotFound(() => voidCreditPayment(str(p.id))),
  [STORE_OPS.listaCreate]: (p) => createShoppingItem(str(p.familyId), item(p)),
  [STORE_OPS.listaUpdate]: (p) => updateShoppingItem(item(p)),
  [STORE_OPS.listaDelete]: (p) => ignoreNotFound(() => deleteShoppingItem(str(p.id))),
  [STORE_OPS.chargeCreate]: (p) =>
    addCreditCharge({
      id: str(p.id),
      customerId: str(p.customerId),
      amountCentavos: num(p.amountCentavos),
      occurredAt: str(p.occurredAt),
    }),
  [STORE_OPS.chargeVoid]: (p) => ignoreNotFound(() => voidCreditCharge(str(p.id))),
};
