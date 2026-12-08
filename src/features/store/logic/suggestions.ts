/**
 * One-tap item suggestions for the lista, so common items are not typed again and again. Pure.
 * @module features/store/logic/suggestions
 */

/** Items the store always buys. Add new defaults here. */
export const DEFAULT_SUGGESTIONS = [
  'Marlboro',
  'Marlboro Black',
  'Winston',
  'Mighty Puti',
  'Mighty Pula',
] as const;

/** How many suggestions are shown at once. */
const LIMIT = 10;

const key = (name: string) => name.trim().toLowerCase();

/**
 * Names to offer: the defaults, then items typed before, then store products; without repeats or
 * items already on the list, narrowed to what is being typed.
 *
 * @param sources - Remembered names, product names, names on the lista and the typed text.
 * @returns At most 10 names.
 * @example
 * itemSuggestions({ remembered: [], products: [], onList: [], typed: 'black' }) // ['Marlboro Black']
 */
export function itemSuggestions(sources: {
  remembered: readonly string[];
  products: readonly string[];
  onList: readonly string[];
  typed?: string;
}): string[] {
  const skip = new Set(sources.onList.map(key));
  const typed = key(sources.typed ?? '');
  const result: string[] = [];
  for (const name of [...DEFAULT_SUGGESTIONS, ...sources.remembered, ...sources.products]) {
    const id = key(name);
    if (!id || skip.has(id) || !id.includes(typed)) continue;
    skip.add(id);
    result.push(name.trim());
  }
  return result.slice(0, LIMIT);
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
