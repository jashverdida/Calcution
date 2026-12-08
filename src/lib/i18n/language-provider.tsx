/**
 * Holds the chosen language. It is a setting of this phone, so Mama's can differ from others.
 * @module lib/i18n/language-provider
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { asyncStorageStore } from '@/lib/offline/async-storage-store';
import { LANGUAGES, translate, type Language } from './translate';

const KEY = 'fl-language';

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageState>({
  language: 'en',
  setLanguage: () => undefined,
});

/** Loads the saved language and provides it to the app. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language>('en');

  useEffect(() => {
    void asyncStorageStore.get(KEY).then((saved) => {
      const match = LANGUAGES.find((l) => l.code === saved);
      if (match) setState(match.code);
    });
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setState(next);
    void asyncStorageStore.set(KEY, next).catch(() => undefined);
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

/** The current language and how to change it. */
export function useLanguage(): LanguageState {
  return useContext(LanguageContext);
}

/**
 * @returns `t(text, params?)`, which translates an English label into the chosen language.
 * @example const t = useT(); t('Add entry')
 */
export function useT() {
  const { language } = useContext(LanguageContext);
  return useCallback(
    (text: string, params?: Record<string, string | number>) => translate(language, text, params),
    [language],
  );
}
