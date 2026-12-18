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
}
