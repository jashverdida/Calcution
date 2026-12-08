/**
 * Built-in catalog of common sari-sari items, searched on the phone so it works offline. Pure.
 * @module features/store/logic/suggestions
 */

/** Add new items or groups here. */
export const CATALOG = [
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
  {
    title: 'Snacks',
    names: [
      'Piattos',
      'Nova',
      'V-Cut',
      'Chippy',
      'Oishi Prawn Crackers',
      'Boy Bawang',
      'Clover Chips',
      'Tortillos',
      'Mr. Chips',
      'Skyflakes',
      'Fita',
      'Rebisco',
      'Cream-O',
      'Choc Nut',
    ],
  },
] as const;

/** The group holding the owner's own items (typed before, or store products). */
export const MY_ITEMS = 'My items';

/** Tabs of the picker. */
export const CATEGORIES: readonly string[] = [MY_ITEMS, ...CATALOG.map((g) => g.title)];

const key = (name: string) => name.trim().toLowerCase();

/**
 * Items to show in the picker. With a search text it looks everywhere; without one it shows the
 * chosen category. Names are not repeated.
 *
 * @param options - Search text, category and the owner's own names.
 * @example searchItems({ query: 'marl', category: 'Drinks', own: [] }) // ['Marlboro', 'Marlboro Black']
 */
export function searchItems(options: {
  query: string;
  category: string;
  own: readonly string[];
}): string[] {
  const query = key(options.query);
  const groups = [{ title: MY_ITEMS, names: options.own }, ...CATALOG];
  const names = groups
    .filter((g) => query || g.title === options.category)
    .flatMap((g) => [...g.names]);
  const seen = new Set<string>();
  return names.filter((name) => {
    const id = key(name);
    if (!id || seen.has(id) || !id.includes(query)) return false;
    seen.add(id);
    return true;
  });
}

/**
 * Adds a name to the remembered list, newest first, keeping at most 30.
 *
 * @param remembered - Current list.
 * @param name - Name just added.
 */
export function rememberName(remembered: readonly string[], name: string): string[] {
  return [name.trim(), ...remembered.filter((n) => key(n) !== key(name))].slice(0, 30);
}
