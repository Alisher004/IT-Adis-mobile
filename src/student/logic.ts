import type { CourseStatus, MyCourse } from './types';

/** Курстарды кошумча таблар боюнча бөлөт. */
export function countByStatus(courses: MyCourse[]): Record<CourseStatus, number> {
  const out: Record<CourseStatus, number> = { active: 0, finished: 0, locked: 0 };
  for (const c of courses) out[c.status] += 1;
  return out;
}

/** Жалпы прогресс: кулпуланбаган курстардын сабактары боюнча. Сабак жок болсо 0 (0га бөлүү жок). */
export function overallProgress(courses: MyCourse[]): { done: number; total: number; percent: number } {
  const open = courses.filter((c) => c.status !== 'locked');
  const done = open.reduce((n, c) => n + c.done_lessons, 0);
  const total = open.reduce((n, c) => n + c.total_lessons, 0);
  return { done, total, percent: total === 0 ? 0 : Math.round((100 * done) / total) };
}

/** «Улантуу» үчүн биринчи активдүү курстун кийинки сабагы. */
export function continueTarget(courses: MyCourse[]): MyCourse | null {
  return courses.find((c) => c.status === 'active' && c.next_lesson) ?? null;
}

/** Фоллбек: URL жалаң http(s) болсо гана ачылат. */
export function safeUrl(url: string | null | undefined): string | null {
  return url && /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}
