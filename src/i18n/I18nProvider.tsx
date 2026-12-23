import { getLocales } from 'expo-localization';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { usePersistedChoice } from '../storage/usePersistedChoice';
import type { TranslationKey } from './ky';
import { formatGap, formatRecords, languages, translate, type Language } from './translate';

type I18nValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  records: (count: number) => string;
  gap: (place: number, points: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

/** Биринчи ачылышта түзмөктүн тили; орусча болбосо — кыргызча. */
const deviceLanguage = (): Language => (getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'ky');

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage, ready] = usePersistedChoice('settings.language', languages, deviceLanguage());

  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => translate(language, key),
      records: (count) => formatRecords(language, count),
      gap: (place, points) => formatGap(language, place, points),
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
