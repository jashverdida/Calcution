import { MY_ITEMS, rememberName, searchItems } from './suggestions';

describe('searchItems', () => {
  it('shows the chosen category', () => {
    expect(searchItems({ query: '', category: 'Snacks', own: [] })).toContain('Piattos');
    expect(searchItems({ query: '', category: MY_ITEMS, own: ['Yelo', 'yelo'] })).toEqual(['Yelo']);
  });

  it('searches every group when typing', () => {
    expect(
      searchItems({ query: 'MARL', category: 'Drinks', own: ['marlboro'] }).slice(0, 2),
    ).toEqual(['marlboro', 'Marlboro Black']);
  });

  it('finds products from the product list by words in any order', () => {
    const found = searchItems({ query: 'zero coke', category: 'Drinks', own: [] });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((n) => /coke/i.test(n) && /zero/i.test(n))).toBe(true);
  });

  it('does not search the product list for a single letter', () => {
    expect(searchItems({ query: 'z', category: 'Drinks', own: [] })).toEqual(['Zesto']);
  });

  it('remembers newest first without repeats', () => {
    expect(rememberName(['Yelo', 'Coke'], 'coke ')).toEqual(['coke', 'Yelo']);
  });
});
