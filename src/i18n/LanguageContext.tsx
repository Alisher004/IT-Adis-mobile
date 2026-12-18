import * as SecureStore from "expo-secure-store";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ky, type TranslationKeys } from "./ky";
import { ru } from "./ru";

export type Language = "ky" | "ru";
const dictionaries = { ky, ru };
type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: TranslationKeys };
const LanguageContext = createContext<LanguageContextValue>({ language: "ky", setLanguage: () => undefined, t: ky });
export function LanguageProvider({ children }: React.PropsWithChildren) {
  const [language, updateLanguage] = useState<Language>("ky");
  useEffect(() => { void SecureStore.getItemAsync("app-language").then((stored) => { if (stored === "ru" || stored === "ky") updateLanguage(stored); }).catch(() => undefined); }, []);
  const setLanguage = useCallback((next: Language) => { updateLanguage(next); void SecureStore.setItemAsync("app-language", next).catch(() => undefined); }, []);
  const value = useMemo(() => ({ language, setLanguage, t: dictionaries[language] }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
