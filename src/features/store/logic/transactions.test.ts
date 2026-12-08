import { transactionsByDay } from './transactions';

const source = {
  sales: [
    {
      id: 's',
      productId: 'p',
      qty: 2,
      unitPriceCentavos: 1500,
      unitCostCentavos: 1000,
      soldAt: '2026-12-07T17:00:00.000Z', // Dec 8, 1 AM in Manila
      soldBy: 'u',
      customerId: 'c',
    },
  ],
  expenses: [
    {
      id: 'e',
      amountCentavos: 500,
      category: 'Ice',
      note: null,
      occurredAt: '2026-12-07T02:00:00.000Z',
    },
  ],
  entries: [
    {
      id: 'charge',
      customerId: 'c',
      type: 'charge' as const,
      amountCentavos: 3000,
      occurredAt: '2026-12-07T17:00:00.000Z',
      saleId: 's',
    },
  ],
  restocks: [],
  productNames: new Map([['p', 'Coke']]),
  customerNames: new Map([['c', 'Ana']]),
};

describe('transactionsByDay', () => {
  it('groups by Manila day, newest first, without listing utang charges twice', () => {
    const days = transactionsByDay(source);
    expect(days.map((d) => [d.date, d.data.map((t) => t.id)])).toEqual([
      ['2026-12-08', ['s']],
      ['2026-12-07', ['e']],
    ]);
    expect(days[0].data[0]).toMatchObject({ amountCentavos: 3000, onUtang: true, name: 'Coke' });
  });

  it('can show one kind only', () => {
    expect(transactionsByDay(source, 'expense')).toHaveLength(1);
    expect(transactionsByDay(source, 'restock')).toEqual([]);
  });
});
