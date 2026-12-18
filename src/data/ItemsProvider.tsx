import { createContext, useContext, useState, type ReactNode } from 'react';

import type { TranslationKey } from '../i18n/ky';

/** Үлгү маалымат (эстутумда гана). Чыныгы долбоордо API менен алмаштырылат. */
export type Item = { id: string; titleKey: TranslationKey } | { id: string; title: string };

const samples: Item[] = [
  { id: '1', titleKey: 'sample.meeting' },
  { id: '2', titleKey: 'sample.report' },
  { id: '3', titleKey: 'sample.call' },
];

type ItemsValue = { items: Item[]; add: (title: string) => void; remove: (id: string) => void };

const ItemsContext = createContext<ItemsValue | null>(null);

export function ItemsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(samples);
  const add = (title: string) => setItems((current) => [{ id: `${Date.now()}`, title }, ...current]);
  const remove = (id: string) => setItems((current) => current.filter((item) => item.id !== id));
  return <ItemsContext.Provider value={{ items, add, remove }}>{children}</ItemsContext.Provider>;
}

export function useItems() {
  const context = useContext(ItemsContext);
  if (!context) throw new Error('useItems: ItemsProvider жок');
  return context;
}
