import { itemSuggestions, rememberName } from './suggestions';

describe('itemSuggestions', () => {
  const base = { remembered: ['Yelo'], products: ['winston', 'Bread'], onList: [] as string[] };

  it('groups built-ins and the owner’s own names without repeats', () => {
    const groups = itemSuggestions(base);
    expect(groups.map((g) => g.title)).toEqual(['Cigarettes', 'Drinks', 'Others']);
    expect(groups[1].names).toEqual(expect.arrayContaining(['Water', 'Sting', 'C2']));
    expect(groups[2].names).toEqual(['Yelo', 'Bread']);
  });

  it('hides what is already listed, follows the typed text and drops empty groups', () => {
    expect(itemSuggestions({ ...base, onList: ['MARLBORO'], typed: 'marl' })).toEqual([
      { title: 'Cigarettes', names: ['Marlboro Black'] },
    ]);
  });

  it('remembers newest first without repeats', () => {
    expect(rememberName(['Yelo', 'Coke'], 'coke ')).toEqual(['coke', 'Yelo']);
  });
});
