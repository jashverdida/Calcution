/**
 * Supabase queries and RPC calls for the Store. Rows are snake_case; the app uses camelCase.
 * Reads and writes are limited to the store owner (or read-only when the family shares the store)
 * by RLS; the functions here just surface the server's error message.
 * @module features/store/api/store-api
 */
import { supabase } from '@/lib/supabase';
import type {
  CreditEntry,
  Customer,
  Product,
  ProductInput,
  Restock,
  Sale,
  ShoppingItem,
  StoreExpense,
  StoreExpenseInput,
} from '../types';

interface ProductRow {
  id: string;
  family_id: string;
  name: string;
  unit_cost_centavos: number;
  unit_price_centavos: number;
  stock_qty: number;
  low_stock_threshold: number;
}
interface SaleRow {
  id: string;
  product_id: string;
  qty: number;
  unit_price_centavos: number;
  unit_cost_centavos: number;
  sold_at: string;
  sold_by: string;
  customer_id: string | null;
}
interface RestockRow {
  id: string;
  product_id: string;
  qty: number;
  unit_cost_centavos: number;
  restocked_at: string;
}
interface ExpenseRow {
  id: string;
  amount_centavos: number;
  category: string;
  note: string | null;
  occurred_at: string;
}
interface CustomerRow {
  id: string;
  name: string;
  note: string | null;
}
interface CreditRow {
  id: string;
  customer_id: string;
  type: 'charge' | 'payment';
  amount_centavos: number;
  occurred_at: string;
  sale_id: string | null;
}

const PRODUCT_COLS =
  'id, family_id, name, unit_cost_centavos, unit_price_centavos, stock_qty, low_stock_threshold';
const SALE_COLS =
  'id, product_id, qty, unit_price_centavos, unit_cost_centavos, sold_at, sold_by, customer_id';
const RESTOCK_COLS = 'id, product_id, qty, unit_cost_centavos, restocked_at';
const EXPENSE_COLS = 'id, amount_centavos, category, note, occurred_at';
const CREDIT_COLS = 'id, customer_id, type, amount_centavos, occurred_at, sale_id';

/** Unwraps a Supabase result, throwing the server's message on error. */
function check<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

/** Throws if an RPC or write returned an error. */
function checkOk(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  familyId: r.family_id,
  name: r.name,
  unitCostCentavos: r.unit_cost_centavos,
  unitPriceCentavos: r.unit_price_centavos,
  stockQty: r.stock_qty,
  lowStockThreshold: r.low_stock_threshold,
});
const toSale = (r: SaleRow): Sale => ({
  id: r.id,
  productId: r.product_id,
  qty: r.qty,
  unitPriceCentavos: r.unit_price_centavos,
  unitCostCentavos: r.unit_cost_centavos,
  soldAt: r.sold_at,
  soldBy: r.sold_by,
  customerId: r.customer_id,
});
const toRestock = (r: RestockRow): Restock => ({
  id: r.id,
  productId: r.product_id,
  qty: r.qty,
  unitCostCentavos: r.unit_cost_centavos,
  restockedAt: r.restocked_at,
});
const toExpense = (r: ExpenseRow): StoreExpense => ({
  id: r.id,
  amountCentavos: r.amount_centavos,
  category: r.category,
  note: r.note,
  occurredAt: r.occurred_at,
});
const toCustomer = (r: CustomerRow): Customer => ({ id: r.id, name: r.name, note: r.note });
const toCredit = (r: CreditRow): CreditEntry => ({
  id: r.id,
  customerId: r.customer_id,
  type: r.type,
  amountCentavos: r.amount_centavos,
  occurredAt: r.occurred_at,
  saleId: r.sale_id,
});

// ---- Products -------------------------------------------------------------------------------

/** Lists products, A to Z. */
export async function listProducts(): Promise<Product[]> {
  const rows = check(
    await supabase.from('products').select(PRODUCT_COLS).order('name').returns<ProductRow[]>(),
  );
  return (rows ?? []).map(toProduct);
}

/** Creates a product (client-generated id; retrying with the same id is harmless). */
export async function createProduct(params: {
  id: string;
  familyId: string;
  input: ProductInput;
}): Promise<void> {
  const { id, familyId, input } = params;
  checkOk(
    await supabase.from('products').upsert(
      {
        id,
        family_id: familyId,
        name: input.name,
        unit_cost_centavos: input.unitCostCentavos,
        unit_price_centavos: input.unitPriceCentavos,
        stock_qty: input.stockQty,
        low_stock_threshold: input.lowStockThreshold,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    ),
  );
}

/** The editable product fields. Stock is changed with {@link adjustStock}, not here. */
export type ProductDetails = Pick<
  ProductInput,
  'name' | 'unitCostCentavos' | 'unitPriceCentavos' | 'lowStockThreshold'
>;

/** Updates a product's details. Past sales keep their saved price and cost. */
export async function updateProduct(id: string, input: ProductDetails): Promise<void> {
  const data = check(
    await supabase
      .from('products')
      .update({
        name: input.name,
        unit_cost_centavos: input.unitCostCentavos,
        unit_price_centavos: input.unitPriceCentavos,
        low_stock_threshold: input.lowStockThreshold,
      })
      .eq('id', id)
      .select('id'),
  );
  if (!data || data.length === 0) throw new Error('Could not update this product');
}

/**
 * Changes stock by a +/- amount (a recount). Using a delta means an offline recount cannot erase
 * sales recorded on another phone in the meantime. Idempotent on `id`.
 */
export async function adjustStock(params: {
  id: string;
  productId: string;
  delta: number;
}): Promise<void> {
  checkOk(
    await supabase.rpc('adjust_stock', {
      p_id: params.id,
      p_product_id: params.productId,
      p_delta: params.delta,
    }),
  );
}

/** Archives a product (soft delete). Past sales are kept. */
export async function archiveProduct(id: string): Promise<void> {
  checkOk(await supabase.rpc('delete_store_record', { p_table: 'products', p_id: id }));
}

// ---- Sales ----------------------------------------------------------------------------------

/**
 * Lists sales, newest first.
 *
 * @param range - Optional `[from, to)` window on `sold_at`.
 * @param limit - Maximum rows (default 2000).
 */
export async function listSales(range?: { from: Date; to: Date }, limit = 2000): Promise<Sale[]> {
  let query = supabase.from('sales').select(SALE_COLS);
  if (range)
    query = query.gte('sold_at', range.from.toISOString()).lt('sold_at', range.to.toISOString());
  const rows = check(
    await query.order('sold_at', { ascending: false }).limit(limit).returns<SaleRow[]>(),
  );
  return (rows ?? []).map(toSale);
}

/**
 * Records a sale. The server saves the product's current price and cost with it and, when a
 * customer is given, adds the matching utang charge, all in one step.
 *
 * @param params.id - Client-generated sale id.
 * @param params.productId - Product sold.
 * @param params.qty - Whole pieces above 0.
 * @param params.customerId - Set for a credit (utang) sale.
 * @param params.creditId - Client-generated id for the charge; required with `customerId`.
 * @param params.unitPriceCentavos - Price the seller saw (kept as the sale's price snapshot).
 * @param params.unitCostCentavos - Cost the seller saw (kept as the sale's cost snapshot).
 * @param params.soldAt - ISO time of the sale (may be earlier than now if recorded offline).
 */
export async function logSale(params: {
  id: string;
  productId: string;
  qty: number;
  customerId?: string;
  creditId?: string;
  unitPriceCentavos: number;
  unitCostCentavos: number;
  soldAt: string;
}): Promise<void> {
  checkOk(
    await supabase.rpc('log_sale', {
      p_id: params.id,
      p_product_id: params.productId,
      p_qty: params.qty,
      p_customer_id: params.customerId ?? null,
      p_credit_id: params.creditId ?? null,
      p_unit_price_centavos: params.unitPriceCentavos,
      p_unit_cost_centavos: params.unitCostCentavos,
      p_sold_at: params.soldAt,
    }),
  );
}

/** Voids a sale: restores stock and removes any utang charge. */
export async function voidSale(id: string): Promise<void> {
  checkOk(await supabase.rpc('void_sale', { p_id: id }));
}

// ---- Restocks -------------------------------------------------------------------------------

/** Lists restocks, newest first (last 200). */
export async function listRestocks(): Promise<Restock[]> {
  const rows = check(
    await supabase
      .from('restocks')
      .select(RESTOCK_COLS)
      .order('restocked_at', { ascending: false })
      .limit(200)
      .returns<RestockRow[]>(),
  );
  return (rows ?? []).map(toRestock);
}

/**
 * Adds stock to a product.
 *
 * @param params.updateCost - Also set the product's cost to this unit cost (the new puhunan).
 */
export async function logRestock(params: {
  id: string;
  productId: string;
  qty: number;
  unitCostCentavos: number;
  updateCost: boolean;
  restockedAt: string;
}): Promise<void> {
  checkOk(
    await supabase.rpc('log_restock', {
      p_id: params.id,
      p_product_id: params.productId,
      p_qty: params.qty,
      p_unit_cost_centavos: params.unitCostCentavos,
      p_update_cost: params.updateCost,
      p_restocked_at: params.restockedAt,
    }),
  );
}

/** Voids a restock (stock goes back down). */
export async function voidRestock(id: string): Promise<void> {
  checkOk(await supabase.rpc('void_restock', { p_id: id }));
}

// ---- Store expenses -------------------------------------------------------------------------

/**
 * Lists store expenses, newest first.
 *
 * @param range - Optional `[from, to)` window on `occurred_at`.
 */
export async function listStoreExpenses(range?: { from: Date; to: Date }): Promise<StoreExpense[]> {
  let query = supabase.from('store_expenses').select(EXPENSE_COLS);
  if (range)
    query = query
      .gte('occurred_at', range.from.toISOString())
      .lt('occurred_at', range.to.toISOString());
  const rows = check(
    await query.order('occurred_at', { ascending: false }).returns<ExpenseRow[]>(),
  );
  return (rows ?? []).map(toExpense);
}

/** Creates a store expense (client-generated id; retrying with the same id is harmless). */
export async function createStoreExpense(params: {
  id: string;
  familyId: string;
  input: StoreExpenseInput;
}): Promise<void> {
  const { id, familyId, input } = params;
  checkOk(
    await supabase.from('store_expenses').upsert(
      {
        id,
        family_id: familyId,
        amount_centavos: input.amountCentavos,
        category: input.category,
        note: input.note,
        occurred_at: input.occurredAt.toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true },
    ),
  );
}

/** Updates a store expense. */
export async function updateStoreExpense(id: string, input: StoreExpenseInput): Promise<void> {
  const data = check(
    await supabase
      .from('store_expenses')
      .update({
        amount_centavos: input.amountCentavos,
        category: input.category,
        note: input.note,
        occurred_at: input.occurredAt.toISOString(),
      })
      .eq('id', id)
      .select('id'),
  );
  if (!data || data.length === 0) throw new Error('Could not update this expense');
}

/** Deletes (soft) a store expense. */
export async function deleteStoreExpense(id: string): Promise<void> {
  checkOk(await supabase.rpc('delete_store_record', { p_table: 'store_expenses', p_id: id }));
}

// ---- Utang ----------------------------------------------------------------------------------

/** Lists customers, A to Z. */
export async function listCustomers(): Promise<Customer[]> {
  const rows = check(
    await supabase
      .from('customers')
      .select('id, name, note')
      .order('name')
      .returns<CustomerRow[]>(),
  );
  return (rows ?? []).map(toCustomer);
}

/** Lists every utang movement, newest first. */
export async function listCreditEntries(): Promise<CreditEntry[]> {
  const rows = check(
    await supabase
      .from('credit_entries')
      .select(CREDIT_COLS)
      .order('occurred_at', { ascending: false })
      .returns<CreditRow[]>(),
  );
  return (rows ?? []).map(toCredit);
}

/** Creates a customer (client-generated id; retrying with the same id is harmless). */
export async function createCustomer(params: {
  id: string;
  familyId: string;
  name: string;
  note: string | null;
}): Promise<void> {
  checkOk(
    await supabase
      .from('customers')
      .upsert(
        { id: params.id, family_id: params.familyId, name: params.name, note: params.note },
        { onConflict: 'id', ignoreDuplicates: true },
      ),
  );
}

/** Archives a customer. The server refuses while they still owe money. */
export async function archiveCustomer(id: string): Promise<void> {
  checkOk(await supabase.rpc('delete_store_record', { p_table: 'customers', p_id: id }));
}

/** Records a utang payment (partial is fine; the server refuses to overpay). */
export async function recordCreditPayment(params: {
  id: string;
  customerId: string;
  amountCentavos: number;
  occurredAt: string;
}): Promise<void> {
  checkOk(
    await supabase.rpc('record_credit_payment', {
      p_id: params.id,
      p_customer_id: params.customerId,
      p_amount_centavos: params.amountCentavos,
      p_occurred_at: params.occurredAt,
    }),
  );
}

/** Undoes a utang payment recorded by mistake. */
export async function voidCreditPayment(id: string): Promise<void> {
  checkOk(await supabase.rpc('void_credit_payment', { p_id: id }));
}

// ---- Lista (grocery list) -------------------------------------------------------------------

interface ShoppingRow {
  id: string;
  name: string;
  qty: number;
  unit_price_centavos: number;
  product_id: string | null;
  checked: boolean;
}

const toShoppingRow = (i: ShoppingItem) => ({
  name: i.name,
  qty: i.qty,
  unit_price_centavos: i.unitPriceCentavos,
  product_id: i.productId,
  checked: i.checked,
});

/** Lists the lista in the order items were added. */
export async function listShoppingItems(): Promise<ShoppingItem[]> {
  const rows = check(
    await supabase
      .from('shopping_items')
      .select('id, name, qty, unit_price_centavos, product_id, checked')
      .order('created_at')
      .returns<ShoppingRow[]>(),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    qty: r.qty,
    unitPriceCentavos: r.unit_price_centavos,
    productId: r.product_id,
    checked: r.checked,
  }));
}

/** Adds a lista item (client-generated id; retrying is harmless). */
export async function createShoppingItem(familyId: string, item: ShoppingItem): Promise<void> {
  checkOk(
    await supabase
      .from('shopping_items')
      .upsert(
        { id: item.id, family_id: familyId, ...toShoppingRow(item) },
        { onConflict: 'id', ignoreDuplicates: true },
      ),
  );
}

/** Saves a lista item. An item already removed elsewhere is left removed. */
export async function updateShoppingItem(item: ShoppingItem): Promise<void> {
  checkOk(await supabase.from('shopping_items').update(toShoppingRow(item)).eq('id', item.id));
}

/** Soft-deletes a lista item. */
export async function deleteShoppingItem(id: string): Promise<void> {
  checkOk(await supabase.rpc('delete_shopping_item', { p_id: id }));
}

/** Adds a hand-typed utang amount. Idempotent on `id`. */
export async function addCreditCharge(params: {
  id: string;
  customerId: string;
  amountCentavos: number;
  occurredAt: string;
}): Promise<void> {
  checkOk(
    await supabase.rpc('add_credit_charge', {
      p_id: params.id,
      p_customer_id: params.customerId,
      p_amount_centavos: params.amountCentavos,
      p_occurred_at: params.occurredAt,
    }),
  );
}

/** Removes a hand-typed utang amount. */
export async function voidCreditCharge(id: string): Promise<void> {
  checkOk(await supabase.rpc('void_credit_charge', { p_id: id }));
}
