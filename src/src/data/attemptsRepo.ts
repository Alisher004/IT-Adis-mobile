import { scoreTest } from '../domain/scoring';
import { newId } from '../domain/ids';
import type { Answers, Attempt, AttemptStatus, Test } from '../types';
import { getDb } from './db';

/** Убакыт бүткөндөн кийин тапшырууга берилүүчү кошумча убакыт (тармак кечигүүсү үчүн). */
const LATE_GRACE_MS = 30_000;

interface AttemptRow {
  id: string;
  user_id: string;
  test_id: string;
  test_snapshot_json: string;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  answers_json: string;
  score_json: string | null;
}

function toAttempt(r: AttemptRow): Attempt {
  return {
    id: r.id,
    userId: r.user_id,
    testId: r.test_id,
    testSnapshot: JSON.parse(r.test_snapshot_json),
    status: r.status,
    startedAt: r.started_at,
    submittedAt: r.submitted_at,
    answers: JSON.parse(r.answers_json),
    score: r.score_json ? JSON.parse(r.score_json) : null,
  };
}

/**
 * Аракетти ID жана user_id боюнча гана алат.
 * Башка колдонуучунун аракети бул жерден кайтпайт.
 */
export async function getAttempt(userId: string, attemptId: string): Promise<Attempt | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<AttemptRow>(
    'SELECT * FROM attempts WHERE id = ? AND user_id = ?',
    [attemptId, userId],
  );
  return row ? toAttempt(row) : null;
}

/** Колдонуучунун аракеттери, жаңысы биринчи. testId берилсе ошол тест боюнча. */
export async function listAttempts(userId: string, testId?: string): Promise<Attempt[]> {
  const db = await getDb();
  const rows = testId
    ? await db.getAllAsync<AttemptRow>(
        'SELECT * FROM attempts WHERE user_id = ? AND test_id = ? ORDER BY started_at DESC',
        [userId, testId],
      )
    : await db.getAllAsync<AttemptRow>(
        'SELECT * FROM attempts WHERE user_id = ? ORDER BY started_at DESC',
        [userId],
      );
  return rows.map(toAttempt);
}

/** Улантуудагы аракет бар болсо ошону кайтарат, жок болсо жаңы аракет түзөт. */
export async function startOrResumeAttempt(userId: string, test: Test): Promise<Attempt> {
  const db = await getDb();
  const existing = await db.getFirstAsync<AttemptRow>(
    "SELECT * FROM attempts WHERE user_id = ? AND test_id = ? AND status = 'in_progress'",
    [userId, test.id],
  );
  if (existing) return toAttempt(existing);

  const id = newId();
  const startedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO attempts (id, user_id, test_id, test_snapshot_json, status, started_at, answers_json)
     VALUES (?, ?, ?, ?, 'in_progress', ?, '{}')`,
    [id, userId, test.id, JSON.stringify(test), startedAt],
  );

  const created = await getAttempt(userId, id);
  if (!created) throw new Error('Аракетти түзүү мүмкүн болгон жок');
  return created;
}

/** Жоопторду драфт катары сактайт (улантуудагы аракет гана). */
export async function saveDraft(userId: string, attemptId: string, answers: Answers): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "UPDATE attempts SET answers_json = ? WHERE id = ? AND user_id = ? AND status = 'in_progress'",
    [JSON.stringify(answers), attemptId, userId],
  );
}

/**
 * Аракетти тапшырат жана упайды эсептейт.
 * - Эгер убакыт бүтүп, grace мөөнөтү да өтүп кетсе, UI жиберген жоопторго эмес,
 *   акыркы сакталган драфтка негизделет.
 * - Бүткөн аракет кайра эсептелбейт (идемпотенттүү).
 */
export async function finishAttempt(
  userId: string,
  attemptId: string,
  answers: Answers,
  expired: boolean,
  nowMs: number = Date.now(),
): Promise<Attempt> {
  const db = await getDb();
  const current = await getAttempt(userId, attemptId);
  if (!current) throw new Error('Аракет табылган жок');
  if (current.status !== 'in_progress') return current;

  const limitSec = current.testSnapshot.timeLimitSec;
  const startedMs = Date.parse(current.startedAt);
  const late = limitSec !== null && nowMs > startedMs + limitSec * 1000 + LATE_GRACE_MS;

  const finalAnswers = late ? current.answers : answers;
  const status: AttemptStatus = expired || late ? 'expired' : 'submitted';
  const score = scoreTest(current.testSnapshot, finalAnswers);

  await db.runAsync(
    `UPDATE attempts
        SET status = ?, submitted_at = ?, answers_json = ?, score_json = ?
      WHERE id = ? AND user_id = ? AND status = 'in_progress'`,
    [status, new Date(nowMs).toISOString(), JSON.stringify(finalAnswers), JSON.stringify(score), attemptId, userId],
  );

  const updated = await getAttempt(userId, attemptId);
  if (!updated) throw new Error('Аракет жаңыртылбай калды');
  return updated;
}
