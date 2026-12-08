import { cashOptions } from './cash';

describe('cashOptions', () => {
  it('offers the exact amount and the bills that cover it', () => {
    expect(cashOptions(13500)).toEqual([13500, 20000, 50000, 100000]);
    expect(cashOptions(10000)).toEqual([10000, 20000, 50000, 100000]);
    expect(cashOptions(0)).toEqual([]);
  });
});
