export type SizeClass = 'compact' | 'medium' | 'expanded';

/** compact — телефон, medium — чоң телефон туурасынан/планшет, expanded — кең экран. */
export function getSizeClass(width: number): SizeClass {
  if (width < 600) return 'compact';
  if (width < 1024) return 'medium';
  return 'expanded';
}

export const columnsFor: Record<SizeClass, number> = { compact: 1, medium: 2, expanded: 3 };
