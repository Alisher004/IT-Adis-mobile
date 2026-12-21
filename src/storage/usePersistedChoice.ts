<<<<<<< HEAD
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Чектелген маанилердин бирин тандап, түзмөктө сактайт.
 * `ready` — сакталган маани окулуп бүткөнүн билдирет.
 */
export function usePersistedChoice<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  const touched = useRef(false);
  const allowedRef = useRef(allowed);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((stored) => {
        // Колдонуучу окуу бүтө электе тандап койсо, анын тандоосу артыкчылыктуу.
        if (active && !touched.current && allowedRef.current.includes(stored as T)) {
          setValue(stored as T);
        }
      })
      .catch((error) => console.warn(`Окуу катасы: ${key}`, error))
      .finally(() => active && setReady(true));
    return () => {
      active = false;
    };
  }, [key]);

  const choose = useCallback(
    (next: T) => {
      touched.current = true;
      setValue(next);
      AsyncStorage.setItem(key, next).catch((error) => console.warn(`Сактоо катасы: ${key}`, error));
    },
    [key],
  );

  return [value, choose, ready] as const;
=======
import { useCallback, useState } from 'react';

/**
 * Keeps a selected value in React state for the lifetime of the app session.
 * Storage can be added later when a native persistence package is installed.
 */
export function usePersistedChoice<T extends string>(
  _key: string,
  allowed: readonly T[],
  fallback: T,
) {
  const [value, setValue] = useState<T>(fallback);
  const choose = useCallback(
    (next: T) => {
      if (allowed.includes(next)) setValue(next);
    },
    [allowed],
  );

  return [value, choose, true] as const;
>>>>>>> ebfc35b (kfh)
}
