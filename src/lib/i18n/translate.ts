/**
 * Pure label lookup.
 * @module lib/i18n/translate
 */
import { TRANSLATIONS } from './translations';

/** Supported languages: English, Bisaya (Cebuano), Tagalog. */
export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ceb', name: 'Bisaya' },
  { code: 'tl', name: 'Tagalog' },
] as const;

/** A supported language code. */
export type Language = (typeof LANGUAGES)[number]['code'];

/**
 * Translates an English label.
 *
 * @param language - Target language.
 * @param text - The English label, which may contain `{name}` placeholders.
 * @param params - Values for the placeholders.
 * @returns The translation, or the English text when there is none.
 * @example translate('ceb', 'Left: {amount}', { amount: '₱5.00' }) // 'Nahabilin: ₱5.00'
 */
export function translate(
  language: Language,
  text: string,
  params: Record<string, string | number> = {},
): string {
  const entry = Object.hasOwn(TRANSLATIONS, text) ? TRANSLATIONS[text] : undefined;
  const found = language === 'en' || !entry ? text : entry[language === 'ceb' ? 0 : 1];
  return found.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole));
}
