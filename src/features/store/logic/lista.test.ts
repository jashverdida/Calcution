import type { NewOp, Op } from '@/lib/offline';
import { createListaOp, deleteListaOp, updateListaOp } from '../ops';
import type { ShoppingItem } from '../types';
import { applyListaOps } from './apply-ops';
import { change, equals, evaluate, pressKey } from './calculator';
import { listaTotals, restockableItems, sortForShopping, validateListaForm } from './lista';

const item = (over: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id: 'i1',
  name: 'Coke',
  qty: 2,
  unitPriceCentavos: 1500,
  productId: 'p1',
  checked: false,
  ...over,
});
const type = (keys: string) => [...keys].reduce(pressKey, '');

describe('lista', () => {
  it('totals everything, the cart and what is left', () => {
    const items = [item({ checked: true }), item({ id: 'i2', qty: 1, unitPriceCentavos: 500 })];
    expect(listaTotals(items, 2000)).toEqual({
      allCentavos: 3500,
      cartCentavos: 3000,
      leftCentavos: -1000,
    });
    expect(listaTotals(items, null).leftCentavos).toBeNull();
  });

  it('restocks only ticked, priced items of existing products', () => {
    const items = [
      item({ checked: true }),
      item({ id: 'unticked' }),
      item({ id: 'free', checked: true, unitPriceCentavos: 0 }),
      item({ id: 'other', checked: true, productId: null }),
      item({ id: 'gone', checked: true, productId: 'removed' }),
    ];
    expect(restockableItems(items, new Set(['p1'])).map((i) => i.id)).toEqual(['i1']);
  });

  it('validates the form and allows an unknown price', () => {
    const form = { name: ' Rice ', qtyText: '3', priceText: '', productId: null };
    expect(validateListaForm(form).value).toEqual({
      name: 'Rice',
      qty: 3,
      unitPriceCentavos: 0,
      productId: null,
    });
    expect(validateListaForm({ ...form, name: '', qtyText: '0', priceText: 'x' }).errors).toEqual({
      name: expect.any(String),
      qty: expect.any(String),
      price: expect.any(String),
    });
  });

  it('shows waiting changes', () => {
    const queued = (op: NewOp): Op => ({
      ...op,
      id: 'op',
      createdAt: '',
      attempts: 0,
      status: 'pending',
      error: null,
    });
    const added = applyListaOps([], [queued(createListaOp('f', item()))]);
    expect(added).toEqual([item()]);
    const ticked = applyListaOps(added, [queued(updateListaOp(item({ checked: true })))]);
    expect(ticked[0].checked).toBe(true);
    expect(applyListaOps(ticked, [queued(deleteListaOp('i1', 'Coke'))])).toEqual([]);
  });
});

describe('calculator', () => {
  it('does × and ÷ first, in exact hundredths', () => {
    expect(evaluate('2+3×1.50')).toBe(650);
    expect(evaluate('0.10+0.20')).toBe(30);
    expect(evaluate('100−30÷4')).toBe(9250);
    expect(evaluate('5−8')).toBe(-300);
    expect(evaluate('12+')).toBe(1200);
  });

  it('returns null for nothing or division by zero', () => {
    expect(evaluate('')).toBeNull();
    expect(evaluate('5÷0')).toBeNull();
  });

  it('keeps typed input well formed', () => {
    expect(type('×5+×2')).toBe('5×2');
    expect(type('1..239')).toBe('1.23');
    expect(type('007')).toBe('7');
    expect(type('.5')).toBe('0.5');
    expect(type('12⌫')).toBe('1');
    expect(type('12C')).toBe('');
  });

  it('computes sukli', () => {
    expect(change(3500, 5000)).toBe(1500);
    expect(change(3500, 2000)).toBe(-1500);
  });
});

describe('shopping order and equals', () => {
  it('puts ticked items last', () => {
    const items = [item({ id: 'a', checked: true }), item({ id: 'b' }), item({ id: 'c' })];
    expect(sortForShopping(items).map((i) => i.id)).toEqual(['b', 'c', 'a']);
  });

  it('turns the result into the new expression', () => {
    expect(equals('2+3×1.50')).toBe('6.50');
    expect(equals('2×3')).toBe('6');
    expect(equals('1−5')).toBe('1−5');
    expect(equals('5÷0')).toBe('5÷0');
  });
});
