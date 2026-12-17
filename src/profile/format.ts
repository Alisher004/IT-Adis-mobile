const pad = (n: number) => String(n).padStart(2, '0');

/** «2026-09-02T…» → «02.09.2026» (жергиликтүү убакыт боюнча). */
export function formatDate(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
