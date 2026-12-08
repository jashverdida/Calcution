/**
 * Lays queued (not yet synced) Store changes on top of the server data so every Store screen
 * shows what the user just did: stock drops after an offline sale, utang goes up, profit moves.
 * Pure. The sync system only passes operations the data does not already contain.
 * @module features/store/logic/apply-ops
 */
import type { Op } from '@/lib/offline';
import { STORE_OPS } from '../ops';
import type {
  CreditEntry,
  Customer,
  Product,
  Sale,
  ShoppingItem,
  StoreExpense,
  Restock,
} from '../types';
import { inPeriod, type PeriodRange } from './periods';

const num = (v: unknown) => v as number;
const str = (v: unknown) => v as string;

/**
 * Products with stock, price and cost changes applied: new/edited/removed products, sales and
 * voids (stock down/up), restocks (stock up, optionally new cost) and stock recounts.
 *
 * @param products - Server (or cached) products.
 * @param ops - Waiting operations, oldest first.
 */
export function applyProductOps(products: readonly Product[], ops: readonly Op[]): Product[] {
  let result = [...products];
  const bump = (productId: string, delta: number) => {
    result = result.map((p) => (p.id === productId ? { ...p, stockQty: p.stockQty + delta } : p));
  };
  for (const op of ops) {
    const p = op.payload;
    switch (op.type) {
      case STORE_OPS.productCreate:
        if (!result.some((x) => x.id === p.id)) {
          result.push({
            id: str(p.id),
            familyId: str(p.familyId),
            name: str(p.name),
            unitCostCentavos: num(p.unitCostCentavos),
            unitPriceCentavos: num(p.unitPriceCentavos),
            stockQty: num(p.stockQty),
            lowStockThreshold: num(p.lowStockThreshold),
          });
        }
        break;
      case STORE_OPS.productUpdate:
        result = result.map((x) =>
          x.id === p.id
            ? {
                ...x,
                name: str(p.name),
                unitCostCentavos: num(p.unitCostCentavos),
                unitPriceCentavos: num(p.unitPriceCentavos),
                lowStockThreshold: num(p.lowStockThreshold),
              }
            : x,
        );
        break;
      case STORE_OPS.productArchive:
        result = result.filter((x) => x.id !== p.id);
        break;
      case STORE_OPS.saleCreate:
        bump(str(p.productId), -num(p.qty));
        break;
      case STORE_OPS.saleVoid:
        if (p.productId) bump(str(p.productId), num(p.qty));
        break;
      case STORE_OPS.restockCreate:
        bump(str(p.productId), num(p.qty));
        if (p.updateCost) {
          result = result.map((x) =>
            x.id === p.productId ? { ...x, unitCostCentavos: num(p.unitCostCentavos) } : x,
          );
        }
        break;
      case STORE_OPS.stockAdjust:
        bump(str(p.productId), num(p.delta));
        break;
    }
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Sales with new and voided sales applied, newest first.
 *
 * @param sales - Server (or cached) sales.
 * @param ops - Waiting operations, oldest first.
 */
export function applySaleOps(sales: readonly Sale[], ops: readonly Op[]): Sale[] {
  let result = [...sales];
  for (const op of ops) {
    const p = op.payload;
    if (op.type === STORE_OPS.saleCreate && !result.some((s) => s.id === p.id)) {
      result.push({
        id: str(p.id),
        productId: str(p.productId),
        qty: num(p.qty),
        unitPriceCentavos: num(p.unitPriceCentavos),
        unitCostCentavos: num(p.unitCostCentavos),
        soldAt: str(p.soldAt),
        soldBy: str(p.soldBy),
        customerId: (p.customerId as string | null) ?? null,
      });
    } else if (op.type === STORE_OPS.saleVoid) {
      result = result.filter((s) => s.id !== p.id);
    }
  }
  return result.sort((a, b) => b.soldAt.localeCompare(a.soldAt));
}

/** Customers and their credit movements, loaded together. */
export interface UtangData {
  customers: Customer[];
  entries: CreditEntry[];
}

/**
 * Utang with new customers, utang sales (charges), payments and their undos applied.
 *
 * @param data - Server (or cached) customers and credit entries.
 * @param ops - Waiting operations, oldest first.
 */
export function applyUtangOps(data: UtangData, ops: readonly Op[]): UtangData {
  let customers = [...data.customers];
  let entries = [...data.entries];
  for (const op of ops) {
    const p = op.payload;
    switch (op.type) {
      case STORE_OPS.customerCreate:
        if (!customers.some((c) => c.id === p.id)) {
          customers.push({
            id: str(p.id),
            name: str(p.name),
            note: (p.note as string | null) ?? null,
          });
        }
        break;
      case STORE_OPS.customerArchive:
        customers = customers.filter((c) => c.id !== p.id);
        break;
      case STORE_OPS.saleCreate:
        if (p.customerId && p.creditId && !entries.some((e) => e.id === p.creditId)) {
          entries.push({
            id: str(p.creditId),
            customerId: str(p.customerId),
            type: 'charge',
            amountCentavos: num(p.qty) * num(p.unitPriceCentavos),
            occurredAt: str(p.soldAt),
            saleId: str(p.id),
          });
        }
        break;
      case STORE_OPS.saleVoid:
        entries = entries.filter((e) => e.saleId !== p.id);
        break;
      case STORE_OPS.paymentCreate:
        if (!entries.some((e) => e.id === p.id)) {
          entries.push({
            id: str(p.id),
            customerId: str(p.customerId),
            type: 'payment',
            amountCentavos: num(p.amountCentavos),
            occurredAt: str(p.occurredAt),
            saleId: null,
          });
        }
        break;
      case STORE_OPS.chargeCreate:
        if (!entries.some((e) => e.id === p.id)) {
          entries.push({
            id: str(p.id),
            customerId: str(p.customerId),
            type: 'charge',
            amountCentavos: num(p.amountCentavos),
            occurredAt: str(p.occurredAt),
            saleId: null,
          });
        }
        break;
      case STORE_OPS.chargeVoid:
      case STORE_OPS.paymentVoid:
        entries = entries.filter((e) => e.id !== p.id);
        break;
    }
  }
  customers.sort((a, b) => a.name.localeCompare(b.name));
  entries.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  return { customers, entries };
}

/**
 * Store expenses with new, edited and deleted expenses applied, newest first.
 *
 * @param expenses - Server (or cached) expenses.
 * @param ops - Waiting operations, oldest first.
 */
export function applyExpenseOps(
  expenses: readonly StoreExpense[],
  ops: readonly Op[],
): StoreExpense[] {
  let result = [...expenses];
  for (const op of ops) {
    const p = op.payload;
    switch (op.type) {
      case STORE_OPS.expenseCreate:
        if (!result.some((e) => e.id === p.id)) {
          result.push({
            id: str(p.id),
            amountCentavos: num(p.amountCentavos),
            category: str(p.category),
            note: (p.note as string | null) ?? null,
            occurredAt: str(p.occurredAt),
          });
        }
        break;
      case STORE_OPS.expenseUpdate:
        result = result.map((e) =>
          e.id === p.id
            ? {
                ...e,
                amountCentavos: num(p.amountCentavos),
                category: str(p.category),
                note: (p.note as string | null) ?? null,
                occurredAt: str(p.occurredAt),
              }
            : e,
        );
        break;
      case STORE_OPS.expenseDelete:
        result = result.filter((e) => e.id !== p.id);
        break;
    }
  }
  return result.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
}

/** The sales and expenses of one period, loaded together for the profit summary. */
export interface ProfitData {
  sales: Sale[];
  expenses: StoreExpense[];
}

/**
 * Profit inputs with waiting changes applied, keeping only what falls inside the period.
 *
 * @param data - Server (or cached) sales and expenses of the period.
 * @param ops - Waiting operations, oldest first.
 * @param range - The period being shown.
 */
export function applyProfitOps(
  data: ProfitData,
  ops: readonly Op[],
  range: PeriodRange,
): ProfitData {
  const sales = applySaleOps(data.sales, ops).filter((s) => inPeriod(s.soldAt, range));
  const expenses = applyExpenseOps(data.expenses, ops).filter((e) => inPeriod(e.occurredAt, range));
  return { sales, expenses };
}

/**
 * The lista with added, changed and removed items applied, in the order they were added.
 *
 * @param items - Server (or cached) items.
 * @param ops - Waiting operations, oldest first.
 */
export function applyListaOps(items: readonly ShoppingItem[], ops: readonly Op[]): ShoppingItem[] {
  let result = [...items];
  for (const op of ops) {
    const p = op.payload;
    const next = (): ShoppingItem => ({
      id: str(p.id),
      name: str(p.name),
      qty: num(p.qty),
      unitPriceCentavos: num(p.unitPriceCentavos),
      productId: (p.productId as string | null) ?? null,
      checked: p.checked as boolean,
    });
    if (op.type === STORE_OPS.listaCreate && !result.some((i) => i.id === p.id)) {
      result.push(next());
    } else if (op.type === STORE_OPS.listaUpdate) {
      result = result.map((i) => (i.id === p.id ? next() : i));
    } else if (op.type === STORE_OPS.listaDelete) {
      result = result.filter((i) => i.id !== p.id);
    }
  }
  return result;
}

/**
 * Restocks with unsynced ones added.
 *
 * @param restocks - Server (or cached) restocks.
 * @param ops - Waiting operations, oldest first.
 */
export function applyRestockOps(restocks: readonly Restock[], ops: readonly Op[]): Restock[] {
  const result = [...restocks];
  for (const { type, payload: p } of ops) {
    if (type === STORE_OPS.restockCreate && !result.some((r) => r.id === p.id)) {
      result.push({
        id: str(p.id),
        productId: str(p.productId),
        qty: num(p.qty),
        unitCostCentavos: num(p.unitCostCentavos),
        restockedAt: str(p.restockedAt),
      });
    }
  }
  return result;
}
