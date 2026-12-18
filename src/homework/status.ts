import type { StatusKey } from '../theme/tokens';
import type { Assignment, Submission } from './types';

export const statusOf = (submission: Submission | undefined | null): StatusKey => submission?.status ?? 'assigned';

/** Студент тапшыра алат: али тапшырган жок же кайра иштөөгө кайтарылган. */
export const canSubmit = (status: StatusKey) => status === 'assigned' || status === 'returned';

export const mySubmission = (assignment: Assignment, userId: string) =>
  assignment.submissions.find((s) => s.student_id === userId);

export function gradeIssue(raw: string, max: number): 'score' | null {
  if (raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= max ? null : 'score';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** «Бүгүн 23:59» же «12.12.2026». Intl колдонулбайт: Hermes'те ky локалы жок болушу мүмкүн. */
export function formatDue(iso: string, now: Date, todayWord: string): string {
  const d = new Date(iso);
  const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
  return sameDay ? `${todayWord} ${pad(d.getHours())}:${pad(d.getMinutes())}` : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
