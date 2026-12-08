import { itemSuggestions, rememberName } from './suggestions';

describe('itemSuggestions', () => {
  const base = { remembered: ['Yelo'], products: ['winston', 'Coke'], onList: [] as string[] };

  it('offers defaults, remembered items and products without repeats', () => {
    expect(itemSuggestions(base)).toEqual([
      'Marlboro',
      'Marlboro Black',
      'Winston',
      'Mighty Puti',
      'Mighty Pula',
      'Yelo',
      'Coke',
    ]);
  });

  it('hides what is already listed and follows the typed text', () => {
    expect(itemSuggestions({ ...base, onList: ['MARLBORO'], typed: 'marl' })).toEqual([
      'Marlboro Black',
    ]);
  });

  it('remembers newest first without repeats', () => {
    expect(rememberName(['Yelo', 'Coke'], 'coke ')).toEqual(['coke', 'Yelo']);
  });
});
