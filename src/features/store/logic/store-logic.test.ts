import { storeAccess } from './access';
import {
  balancesByCustomer,
  customerBalance,
  customersWithBalances,
  totalOwed,
  validatePayment,
} from './credit';
import { periodRange, shiftAnchor } from './periods';
import { summarize, summarizePeriod } from './profit';
import { lowStockProducts, oversellWarning, stockStatus } from './stock';
import {
  validateCustomerName,
  validateExpenseForm,
  validateProductForm,
  validateRestockForm,
} from './validate-store';
import type { CreditEntry, Product, Sale, StoreExpense } from '../types';

function sale(extra: Partial<Sale> = {}): Sale {
  return {
    id: 's',
    productId: 'p',
    qty: 1,
    unitPriceCentavos: 1500,
    unitCostCentavos: 1200,
    soldAt: '2026-12-03T04:00:00.000Z',
    soldBy: 'u',
    customerId: null,
    ...extra,
  };
}
function expense(amountCentavos: number, occurredAt = '2026-12-03T04:00:00.000Z'): StoreExpense {
  return { id: 'e', amountCentavos, category: 'Rent', note: null, occurredAt };
}
function product(extra: Partial<Product> = {}): Product {
  return {
    id: 'p',
    familyId: 'f',
    name: 'Coke',
    unitCostCentavos: 1200,
    unitPriceCentavos: 1500,
    stockQty: 10,
    lowStockThreshold: 5,
    ...extra,
  };
}
function entry(
  customerId: string,
  type: 'charge' | 'payment',
  amountCentavos: number,
): CreditEntry {
  return {
    id: `${customerId}${type}${amountCentavos}`,
    customerId,
    type,
    amountCentavos,
    occurredAt: '',
    saleId: null,
  };
}

describe('storeAccess', () => {
  it('is private to the store owner by default', () => {
    expect(storeAccess('store_owner', false)).toEqual({ canRead: true, canWrite: true });
    expect(storeAccess('admin', false)).toEqual({ canRead: false, canWrite: false });
    expect(storeAccess('member', false)).toEqual({ canRead: false, canWrite: false });
  });
  it('shares read-only when the family allows it', () => {
    expect(storeAccess('member', true)).toEqual({ canRead: true, canWrite: false });
    expect(storeAccess('admin', true)).toEqual({ canRead: true, canWrite: false });
    expect(storeAccess('store_owner', true)).toEqual({ canRead: true, canWrite: true });
  });
});

describe('summarize', () => {
  it('is all zeros with no data', () => {
    expect(summarize([], [])).toEqual({
      revenue: 0,
      cost: 0,
      grossProfit: 0,
      expenses: 0,
      netProfit: 0,
      saleCount: 0,
      itemCount: 0,
    });
  });
  it('computes revenue, cost, gross and net profit', () => {
    const s = summarize(
      [sale({ qty: 2 }), sale({ qty: 3, unitPriceCentavos: 1000, unitCostCentavos: 600 })],
      [expense(500)],
    );
    expect(s).toEqual({
      revenue: 2 * 1500 + 3 * 1000,
      cost: 2 * 1200 + 3 * 600,
      grossProfit: 6000 - 4200,
      expenses: 500,
      netProfit: 6000 - 4200 - 500,
      saleCount: 2,
      itemCount: 5,
    });
  });
  it('can be a loss', () => {
    expect(summarize([sale()], [expense(1000)]).netProfit).toBe(300 - 1000);
  });
  it('uses the snapshot on each sale, so editing a product never changes past profit', () => {
    const before = summarize([sale({ unitPriceCentavos: 1500, unitCostCentavos: 1200 })], []);
    const editedProduct = product({ unitPriceCentavos: 9999, unitCostCentavos: 9000 });
    expect(editedProduct.unitPriceCentavos).toBe(9999); // product changed...
    expect(summarize([sale({ unitPriceCentavos: 1500, unitCostCentavos: 1200 })], [])).toEqual(
      before,
    );
    expect(before.grossProfit).toBe(300);
  });
  it('stays in integers', () => {
    const s = summarize([sale({ qty: 3, unitPriceCentavos: 3333, unitCostCentavos: 1111 })], []);
    expect(Number.isInteger(s.netProfit)).toBe(true);
  });
});

describe('periods', () => {
  it('day, week (Mon-Sun) and month ranges in Manila time', () => {
    expect(periodRange('day', '2026-12-03').start.toISOString()).toBe('2026-12-02T16:00:00.000Z');
    const week = periodRange('week', '2026-12-06'); // Sunday
    expect(week.label).toBe('2026-11-30 to 2026-12-06');
    expect(week.start.toISOString()).toBe('2026-11-29T16:00:00.000Z');
    expect(week.end.toISOString()).toBe('2026-12-06T16:00:00.000Z');
    expect(periodRange('month', '2026-02-10').label).toBe('2026-02');
  });
  it('shifts anchors across month and year ends', () => {
    expect(shiftAnchor('day', '2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftAnchor('week', '2026-12-30', 1)).toBe('2027-01-06');
    expect(shiftAnchor('month', '2026-01-15', -1)).toBe('2025-12-01');
  });
  it('puts sales near midnight in the right Manila day and month', () => {
    const lateDec31 = sale({ soldAt: '2026-12-31T15:59:00.000Z' }); // 23:59 Manila
    const earlyJan1 = sale({ soldAt: '2026-12-31T16:01:00.000Z' }); // 00:01 Manila
    const sales = [lateDec31, earlyJan1];
    expect(summarizePeriod(sales, [], periodRange('day', '2026-12-31')).saleCount).toBe(1);
    expect(summarizePeriod(sales, [], periodRange('day', '2027-01-01')).saleCount).toBe(1);
    expect(summarizePeriod(sales, [], periodRange('month', '2026-12-15')).saleCount).toBe(1);
    expect(
      summarizePeriod(
        sales,
        [expense(100, '2026-12-31T16:30:00.000Z')],
        periodRange('month', '2027-01-15'),
      ).expenses,
    ).toBe(100);
  });
});

describe('credit', () => {
  const entries = [
    entry('a', 'charge', 5000),
    entry('a', 'payment', 2000),
    entry('b', 'charge', 1000),
  ];
  it('balances charges minus payments', () => {
    expect(customerBalance(entries, 'a')).toBe(3000);
    expect(customerBalance(entries, 'b')).toBe(1000);
    expect(customerBalance(entries, 'none')).toBe(0);
    expect(balancesByCustomer(entries).get('a')).toBe(3000);
    expect(totalOwed(entries)).toBe(4000);
  });
  it('handles partial then full payment', () => {
    const more = [...entries, entry('a', 'payment', 1000), entry('a', 'payment', 2000)];
    expect(customerBalance(more, 'a')).toBe(0);
    expect(totalOwed(more)).toBe(1000);
  });
  it('rejects overpayment and bad amounts but allows paying exactly what is owed', () => {
    expect(validatePayment(3000, 3000)).toBeNull();
    expect(validatePayment(1, 3000)).toBeNull();
    expect(validatePayment(3001, 3000)).toMatch(/more than/);
    expect(validatePayment(0, 3000)).not.toBeNull();
    expect(validatePayment(1.5, 3000)).not.toBeNull();
  });
  it('sorts customers by who owes the most', () => {
    const customers = [
      { id: 'a', name: 'Ana', note: null },
      { id: 'b', name: 'Ben', note: null },
      { id: 'c', name: 'Cora', note: null },
    ];
    expect(customersWithBalances(customers, entries).map((r) => r.customer.name)).toEqual([
      'Ana',
      'Ben',
      'Cora',
    ]);
  });
});

describe('stock', () => {
  it('classifies stock', () => {
    expect(stockStatus({ stockQty: 10, lowStockThreshold: 5 })).toBe('ok');
    expect(stockStatus({ stockQty: 5, lowStockThreshold: 5 })).toBe('low');
    expect(stockStatus({ stockQty: 0, lowStockThreshold: 5 })).toBe('out');
    expect(stockStatus({ stockQty: -2, lowStockThreshold: 0 })).toBe('out');
    expect(stockStatus({ stockQty: 1, lowStockThreshold: 0 })).toBe('ok'); // 0 = no alert
  });
  it('warns when selling more than is on hand, never blocks', () => {
    expect(oversellWarning(product({ stockQty: 3 }), 3)).toBeNull();
    expect(oversellWarning(product({ stockQty: 3 }), 4)).toMatch(/only 3 left/);
    expect(oversellWarning(product({ stockQty: 0 }), 1)).toMatch(/no stock/);
  });
  it('lists low and out products, emptiest first', () => {
    const list = lowStockProducts([
      product({ id: '1', stockQty: 9 }),
      product({ id: '2', stockQty: 4 }),
      product({ id: '3', stockQty: 0 }),
    ]);
    expect(list.map((p) => p.id)).toEqual(['3', '2']);
  });
});

describe('validators', () => {
  it('validates a product', () => {
    const ok = validateProductForm({
      name: ' Coke ',
      costText: '12',
      priceText: '15.50',
      stockText: '24',
      thresholdText: '6',
    });
    expect(ok.value).toEqual({
      name: 'Coke',
      unitCostCentavos: 1200,
      unitPriceCentavos: 1550,
      stockQty: 24,
      lowStockThreshold: 6,
    });
    const blank = validateProductForm({
      name: '',
      costText: '',
      priceText: '0',
      stockText: '1.5',
      thresholdText: '-1',
    });
    expect(Object.keys(blank.errors).sort()).toEqual([
      'cost',
      'name',
      'price',
      'stock',
      'threshold',
    ]);
    expect(
      validateProductForm({
        name: 'Free',
        costText: '0',
        priceText: '1',
        stockText: '',
        thresholdText: '',
      }).value?.stockQty,
    ).toBe(0);
  });
  it('validates a restock', () => {
    expect(validateRestockForm({ qtyText: '24', costText: '11.5' }).value).toEqual({
      qty: 24,
      unitCostCentavos: 1150,
    });
    expect(validateRestockForm({ qtyText: '0', costText: 'x' }).valid).toBe(false);
  });
  it('validates a store expense', () => {
    const now = new Date('2026-12-03T06:00:00.000Z');
    const base = { amountText: '500', category: ' Rent ', note: '', dateText: '2026-12-03' };
    expect(validateExpenseForm(base, now).value).toMatchObject({
      amountCentavos: 50000,
      category: 'Rent',
      note: null,
    });
    expect(validateExpenseForm({ ...base, amountText: '0' }, now).errors.amount).toBeDefined();
    expect(validateExpenseForm({ ...base, category: '' }, now).errors.category).toBeDefined();
    expect(validateExpenseForm({ ...base, dateText: '2026-12-09' }, now).errors.date).toMatch(
      /future/,
    );
  });
  it('validates a customer name', () => {
    expect(validateCustomerName(' Aling Nena ').name).toBe('Aling Nena');
    expect(validateCustomerName('  ').error).toBeDefined();
  });
});
