/** «Нурсултан Асанов» → «НА». */
export function initials(name: string): string {
  const letters = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0]?.toUpperCase() ?? '');
  return letters.join('') || '?';
}

/** 1355 → «1 355» (ичинде кыска боштук, ар түрдүү түзмөктө Intl'ге таянбай). */
export function formatPoints(n: number): string {
  return String(Math.trunc(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}
