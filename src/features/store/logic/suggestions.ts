/**
 * Item search for the picker: a short list of common sari-sari items to browse, plus a larger
 * product list (see `data/README.md`) used when typing. All on the phone, so it works offline. Pure.
 * @module features/store/logic/suggestions
 */
import PRODUCTS from '../data/products-ph.json';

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

/** Most product-list matches shown for one search. */
const DATABASE_LIMIT = 30;

/** Lower case without accents or punctuation, so "mr chips" finds "Mr. Chips". */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '');

/**
 * Items to show in the picker. Without a search text it shows the chosen category. With one it
 * looks in the owner's own names and the built-in list, then (from 2 characters) the product list;
 * every typed word must appear, in any order. Names are not repeated.
 *
 * @param options - Search text, category and the owner's own names.
 * @example searchItems({ query: 'coke zero', category: 'Drinks', own: [] }) // Coke Zero sizes
 */
export function searchItems(options: {
  query: string;
  category: string;
  own: readonly string[];
}): string[] {
  const words = plain(options.query).split(' ').filter(Boolean);
  const matches = (name: string) => {
    const text = plain(name);
    return words.every((w) => text.includes(w));
  };
  const seen = new Set<string>();
  const unique = (name: string) => {
    const id = key(name);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  };
  const groups = [{ title: MY_ITEMS, names: options.own }, ...CATALOG];
  const listed = groups
    .filter((g) => words.length > 0 || g.title === options.category)
    .flatMap((g) => [...g.names])
    .filter((name) => matches(name) && unique(name));
  if (words.join('').length < 2) return listed;
  const found = (PRODUCTS as string[]).filter((name) => matches(name) && unique(name));
  return [...listed, ...found.slice(0, DATABASE_LIMIT)];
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
