import { MY_ITEMS, rememberName, searchItems } from './suggestions';

describe('searchItems', () => {
  it('shows the chosen category', () => {
    expect(searchItems({ query: '', category: 'Snacks', own: [] })).toContain('Piattos');
    expect(searchItems({ query: '', category: MY_ITEMS, own: ['Yelo', 'yelo'] })).toEqual(['Yelo']);
  });

  it('searches every group when typing', () => {
    expect(searchItems({ query: 'MARL', category: 'Drinks', own: ['marlboro'] })).toEqual([
      'marlboro',
      'Marlboro Black',
    ]);
  });

  it('remembers newest first without repeats', () => {
    expect(rememberName(['Yelo', 'Coke'], 'coke ')).toEqual(['coke', 'Yelo']);
  });
});
