import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listAssignments } from './api';
import type { Assignment } from './types';

/** Экран ар ачылганда тизмени жаңыртат. */
export function useAssignments() {
  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setItems(await listAssignments());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { items, loading, failed, reload: load };
}
