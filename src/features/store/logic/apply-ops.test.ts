import { effectiveOps } from '@/lib/offline/overlay';
import { enqueueOp } from '@/lib/offline/outbox';
import type { NewOp, Op } from '@/lib/offline';
import {
  applyExpenseOps,
  applyProductOps,
  applyProfitOps,
  applySaleOps,
  applyUtangOps,
} from './apply-ops';
import { customerBalance } from './credit';
import { periodRange } from './periods';
import { summarize } from './profit';
import {
  adjustStockOp,
  archiveProductOp,
  createChargeOp,
  createCustomerOp,
  voidChargeOp,
  createExpenseOp,
  createPaymentOp,
  createProductOp,
  createRestockOp,
  createSaleOp,
  updateProductOp,
  voidPaymentOp,
  voidSaleOp,
} from '../ops';
import type { CreditEntry, Product, Sale } from '../types';

let n = 0;
const queued = (op: NewOp): Op => {
  n += 1;
  return { ...op, id: `op${n}`, createdAt: '', attempts: 0, status: 'pending', error: null };
};
/** Runs operations through the real outbox rules and returns what would be left to send. */
const outbox = (...ops: NewOp[]): Op[] =>
  ops.reduce<Op[]>((q, op) => enqueueOp(q, op, { id: `o${(n += 1)}`, createdAt: '' }), []);

const coke: Product = {
  id: 'p1',
  familyId: 'f',
  name: 'Coke',
  unitCostCentavos: 1200,
  unitPriceCentavos: 1500,
  stockQty: 10,
  lowStockThreshold: 3,
};
const sale = (extra: Partial<Parameters<typeof createSaleOp>[0]> = {}) =>
  createSaleOp({
    id: 's1',
    productId: 'p1',
    productName: 'Coke',
    qty: 2,
    unitPriceCentavos: 1500,
    unitCostCentavos: 1200,
    soldAt: '2026-12-03T04:00:00.000Z',
    soldBy: 'u1',
    customerId: null,
    creditId: null,
    ...extra,
  });

describe('an offline sale', () => {
  it('lowers stock, shows in the history and counts toward profit', () => {
    const ops = [queued(sale())];
    expect(applyProductOps([coke], ops)[0].stockQty).toBe(8);
    expect(applySaleOps([], ops)).toHaveLength(1);
    const range = periodRange('day', '2026-12-03');
    const profit = applyProfitOps({ sales: [], expenses: [] }, ops, range);
    expect(summarize(profit.sales, profit.expenses)).toMatchObject({
      revenue: 3000,
      cost: 2400,
      grossProfit: 600,
    });
  });
  it('keeps the price it was sold at even if the product price changes before it syncs', () => {
    const ops = [
      queued(sale()),
      queued(
        updateProductOp('p1', {
          name: 'Coke',
          unitCostCentavos: 9000,
          unitPriceCentavos: 9999,
          lowStockThreshold: 3,
        }),
      ),
    ];
    expect(applySaleOps([], ops)[0]).toMatchObject({
      unitPriceCentavos: 1500,
      unitCostCentavos: 1200,
    });
    expect(applyProductOps([coke], ops)[0].unitPriceCentavos).toBe(9999);
  });
  it('on utang adds a charge, and a payment lowers the balance', () => {
    const customer = { id: 'c1', name: 'Aling Nena', note: null };
    const ops = [
      queued(sale({ customerId: 'c1', creditId: 'cr1' })),
      queued(
        createPaymentOp({
          id: 'pay1',
          customerId: 'c1',
          customerName: 'Aling Nena',
          amountCentavos: 1000,
          occurredAt: '2026-12-03T05:00:00.000Z',
        }),
      ),
    ];
    const utang = applyUtangOps({ customers: [customer], entries: [] }, ops);
    expect(utang.entries.find((e) => e.id === 'cr1')).toMatchObject({
      type: 'charge',
      amountCentavos: 3000,
      saleId: 's1',
    });
    expect(customerBalance(utang.entries, 'c1')).toBe(2000);
  });
  it('can be undone: stock, sale, charge and profit all go back', () => {
    const ops = [
      queued(sale({ customerId: 'c1', creditId: 'cr1' })),
      queued(voidSaleOp({ id: 's1', productId: 'p1', productName: 'Coke', qty: 2 })),
    ];
    expect(applyProductOps([coke], ops)[0].stockQty).toBe(10);
    expect(applySaleOps([], ops)).toEqual([]);
    expect(applyUtangOps({ customers: [], entries: [] }, ops).entries).toEqual([]);
  });
});

describe('voiding a sale that already synced', () => {
  const server: Sale = {
    id: 's1',
    productId: 'p1',
    qty: 2,
    unitPriceCentavos: 1500,
    unitCostCentavos: 1200,
    soldAt: '2026-12-03T04:00:00.000Z',
    soldBy: 'u1',
    customerId: 'c1',
  };
  const charge: CreditEntry = {
    id: 'cr1',
    customerId: 'c1',
    type: 'charge',
    amountCentavos: 3000,
    occurredAt: '',
    saleId: 's1',
  };
  it('restores stock and removes the sale and its utang charge', () => {
    const ops = [queued(voidSaleOp({ id: 's1', productId: 'p1', productName: 'Coke', qty: 2 }))];
    expect(applyProductOps([{ ...coke, stockQty: 8 }], ops)[0].stockQty).toBe(10);
    expect(applySaleOps([server], ops)).toEqual([]);
    expect(applyUtangOps({ customers: [], entries: [charge] }, ops).entries).toEqual([]);
  });
});

describe('restock, recount, product changes', () => {
  it('restock adds stock and can update the cost', () => {
    const ops = [
      queued(
        createRestockOp({
          id: 'r1',
          productId: 'p1',
          productName: 'Coke',
          qty: 24,
          unitCostCentavos: 1100,
          updateCost: true,
          restockedAt: '',
        }),
      ),
    ];
    expect(applyProductOps([coke], ops)[0]).toMatchObject({ stockQty: 34, unitCostCentavos: 1100 });
    const keep = [
      queued(
        createRestockOp({
          id: 'r2',
          productId: 'p1',
          productName: 'Coke',
          qty: 5,
          unitCostCentavos: 1100,
          updateCost: false,
          restockedAt: '',
        }),
      ),
    ];
    expect(applyProductOps([coke], keep)[0]).toMatchObject({
      stockQty: 15,
      unitCostCentavos: 1200,
    });
  });
  it('a recount is a delta, so it stacks on top of other changes', () => {
    const ops = [
      queued(sale()),
      queued(adjustStockOp({ id: 'a1', productId: 'p1', productName: 'Coke', delta: -3 })),
    ];
    expect(applyProductOps([coke], ops)[0].stockQty).toBe(5);
  });
  it('adds, edits and removes products', () => {
    const created = applyProductOps(
      [],
      [
        queued(
          createProductOp({
            id: 'p9',
            familyId: 'f',
            input: {
              name: 'Lucky Me',
              unitCostCentavos: 800,
              unitPriceCentavos: 1000,
              stockQty: 12,
              lowStockThreshold: 2,
            },
          }),
        ),
      ],
    );
    expect(created[0]).toMatchObject({ name: 'Lucky Me', stockQty: 12 });
    expect(applyProductOps([coke], [queued(archiveProductOp('p1', 'Coke'))])).toEqual([]);
  });
});

describe('customers and expenses', () => {
  it('adds a customer and a payment can be undone', () => {
    const ops = [
      queued(createCustomerOp({ id: 'c9', familyId: 'f', name: 'Ben', note: null })),
      queued(
        createPaymentOp({
          id: 'pay1',
          customerId: 'c9',
          customerName: 'Ben',
          amountCentavos: 500,
          occurredAt: '',
        }),
      ),
      queued(voidPaymentOp({ id: 'pay1', customerId: 'c9', customerName: 'Ben' })),
    ];
    const utang = applyUtangOps({ customers: [], entries: [] }, ops);
    expect(utang.customers.map((c) => c.name)).toEqual(['Ben']);
    expect(utang.entries).toEqual([]);
  });
  it('adds an expense that reduces net profit in its period only', () => {
    const op = queued(
      createExpenseOp({
        id: 'x1',
        familyId: 'f',
        input: {
          amountCentavos: 50000,
          category: 'Rent',
          note: null,
          occurredAt: new Date('2026-12-03T04:00:00.000Z'),
        },
      }),
    );
    expect(applyExpenseOps([], [op])).toHaveLength(1);
    expect(
      applyProfitOps({ sales: [], expenses: [] }, [op], periodRange('month', '2026-12-10'))
        .expenses,
    ).toHaveLength(1);
    expect(
      applyProfitOps({ sales: [], expenses: [] }, [op], periodRange('month', '2027-01-10'))
        .expenses,
    ).toHaveLength(0);
  });
});

describe('outbox rules for store operations', () => {
  it('a sale undone before it syncs is never sent', () => {
    expect(
      outbox(sale(), voidSaleOp({ id: 's1', productId: 'p1', productName: 'Coke', qty: 2 })),
    ).toEqual([]);
  });
  it('a payment undone before it syncs is never sent', () => {
    const pay = createPaymentOp({
      id: 'pay1',
      customerId: 'c1',
      customerName: 'Ana',
      amountCentavos: 500,
      occurredAt: '',
    });
    expect(
      outbox(pay, voidPaymentOp({ id: 'pay1', customerId: 'c1', customerName: 'Ana' })),
    ).toEqual([]);
  });
  it('editing a product that has not synced keeps its starting stock', () => {
    const q = outbox(
      createProductOp({
        id: 'p9',
        familyId: 'f',
        input: {
          name: 'Lucky Me',
          unitCostCentavos: 800,
          unitPriceCentavos: 1000,
          stockQty: 12,
          lowStockThreshold: 2,
        },
      }),
      updateProductOp('p9', {
        name: 'Lucky Me Pancit',
        unitCostCentavos: 850,
        unitPriceCentavos: 1100,
        lowStockThreshold: 3,
      }),
    );
    expect(q).toHaveLength(1);
    expect(q[0].payload).toMatchObject({
      name: 'Lucky Me Pancit',
      unitPriceCentavos: 1100,
      stockQty: 12,
      familyId: 'f',
    });
  });
  it('does not cancel a new product that a queued sale still depends on', () => {
    const q = outbox(
      createProductOp({
        id: 'p9',
        familyId: 'f',
        input: {
          name: 'X',
          unitCostCentavos: 1,
          unitPriceCentavos: 2,
          stockQty: 5,
          lowStockThreshold: 0,
        },
      }),
      sale({ productId: 'p9' }),
      archiveProductOp('p9', 'X'),
    );
    expect(q.map((o) => o.type)).toEqual([
      'store.product.create',
      'store.sale.create',
      'store.product.archive',
    ]);
  });
});

describe('effectiveOps (no double counting after a sync)', () => {
  const op = queued(sale());
  it('skips confirmed changes the fetched list already contains', () => {
    expect(effectiveOps([], [{ op, at: 1000 }], 2000)).toEqual([]); // fetched after: already included
  });
  it('keeps confirmed changes the fetched list may not contain yet', () => {
    expect(effectiveOps([], [{ op, at: 3000 }], 2000)).toEqual([op]); // fetched before
    expect(effectiveOps([], [{ op, at: 1000 }], 0)).toEqual([op]); // saved copy
  });
  it('always keeps waiting changes, after the confirmed ones', () => {
    const waiting = queued(sale({ id: 's2' }));
    expect(effectiveOps([waiting], [{ op, at: 3000 }], 2000)).toEqual([op, waiting]);
  });
});

describe('hand-typed utang', () => {
  it('adds and removes the amount before it is synced', () => {
    const add = queued(
      createChargeOp({
        id: 'm1',
        customerId: 'c1',
        customerName: 'Ana',
        amountCentavos: 5000,
        occurredAt: '2026-12-08T00:00:00.000Z',
      }),
    );
    const added = applyUtangOps({ customers: [], entries: [] }, [add]);
    expect(customerBalance(added.entries, 'c1')).toBe(5000);
    const removed = applyUtangOps(added, [
      queued(voidChargeOp({ id: 'm1', customerId: 'c1', customerName: 'Ana' })),
    ]);
    expect(removed.entries).toEqual([]);
  });
});
