<<<<<<< HEAD
import { getLocales } from 'expo-localization';
=======
>>>>>>> ebfc35b (kfh)
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { usePersistedChoice } from '../storage/usePersistedChoice';
import type { TranslationKey } from './ky';
import { formatRecords, languages, translate, type Language } from './translate';

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  records: (count: number) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

/** Биринчи ачылышта түзмөктүн тили; орусча болбосо — кыргызча. */
<<<<<<< HEAD
const deviceLanguage = (): Language => (getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'ky');
=======
const deviceLanguage = (): Language => 'ky';
>>>>>>> ebfc35b (kfh)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage, ready] = usePersistedChoice('settings.language', languages, deviceLanguage());

  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => translate(language, key),
      records: (count) => formatRecords(language, count),
    }),
    [language, setLanguage],
  );

  if (!ready) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n: I18nProvider жок');
  return context;
}
