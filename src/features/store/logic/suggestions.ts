/**
 * One-tap item suggestions for the lista, so common items are not typed again and again. Pure.
 * @module features/store/logic/suggestions
 */

/** Items the store always buys, by group. Add new defaults here. */
export const DEFAULT_SUGGESTIONS = [
  {
    title: 'Cigarettes',
    names: ['Marlboro', 'Marlboro Black', 'Winston', 'Mighty Puti', 'Mighty Pula'],
  },
  {
    title: 'Drinks',
    names: [
      'Water',
      'Sting',
      'C2',
      'Cobra',
      'Coke',
      'Sprite',
      'Royal',
      'Mountain Dew',
      'Gatorade',
      'Zesto',
    ],
  },
] as const;

/** How many of the owner's own names are offered at once. */
const OTHERS_LIMIT = 15;

const key = (name: string) => name.trim().toLowerCase();

/** One row of suggestions. */
export interface SuggestionGroup {
  title: string;
  names: string[];
}

/**
 * Names to offer, grouped: the built-in groups, then "Others" (items typed before and store
 * products). No repeats, nothing already on the list, narrowed to what is being typed. Empty
 * groups are left out.
 *
 * @param sources - Remembered names, product names, names on the lista and the typed text.
 * @example
 * itemSuggestions({ remembered: [], products: [], onList: [], typed: 'sting' })
 * // [{ title: 'Drinks', names: ['Sting'] }]
 */
export function itemSuggestions(sources: {
  remembered: readonly string[];
  products: readonly string[];
  onList: readonly string[];
  typed?: string;
}): SuggestionGroup[] {
  const skip = new Set(sources.onList.map(key));
  const typed = key(sources.typed ?? '');
  const take = (names: readonly string[]) => {
    const result: string[] = [];
    for (const name of names) {
      const id = key(name);
      if (!id || skip.has(id) || !id.includes(typed)) continue;
      skip.add(id);
      result.push(name.trim());
    }
    return result;
  };
  const groups: SuggestionGroup[] = DEFAULT_SUGGESTIONS.map((g) => ({
    title: g.title,
    names: take(g.names),
  }));
  const others = take([...sources.remembered, ...sources.products]).slice(0, OTHERS_LIMIT);
  groups.push({ title: 'Others', names: others });
  return groups.filter((g) => g.names.length > 0);
}

/**
 * Adds a name to the remembered list, newest first, keeping at most 30.
 *
 * @param remembered - Current list.
 * @param name - Name just added to the lista.
 */
export function rememberName(remembered: readonly string[], name: string): string[] {
  return [name.trim(), ...remembered.filter((n) => key(n) !== key(name))].slice(0, 30);
}
