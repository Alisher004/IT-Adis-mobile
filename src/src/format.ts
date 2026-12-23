/** 23.12.2026 14:05 формасында */
export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function formatMinutes(timeLimitSec: number | null): string {
  return timeLimitSec ? `${Math.round(timeLimitSec / 60)} мүн.` : 'Чектөөсүз';
}
