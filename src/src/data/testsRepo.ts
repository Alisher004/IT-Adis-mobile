import { newId } from '../domain/ids';
import type { Question, QuestionType, Test, TestInput } from '../types';
import { getDb } from './db';

interface TestRow {
  id: string;
  title: string;
  description: string;
  time_limit_sec: number | null;
  pass_score: number;
  updated_at: string;
}

interface QuestionRow {
  id: string;
  test_id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  points: number;
  options_json: string;
  correct_json: string;
  accepted_json: string;
}

function toQuestion(r: QuestionRow): Question {
  return {
    id: r.id,
    type: r.type,
    prompt: r.prompt,
    points: r.points,
    options: JSON.parse(r.options_json),
    correctOptionIds: JSON.parse(r.correct_json),
    acceptedAnswers: JSON.parse(r.accepted_json),
  };
}

function toTest(row: TestRow, questions: Question[]): Test {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    timeLimitSec: row.time_limit_sec,
    passScore: row.pass_score,
    questions,
    updatedAt: row.updated_at,
  };
}

/** Бардык тесттер (студент да, мугалим да көрөт). */
export async function listTests(): Promise<Test[]> {
  const db = await getDb();
  const tests = await db.getAllAsync<TestRow>('SELECT * FROM tests ORDER BY title COLLATE NOCASE');
  const rows = await db.getAllAsync<QuestionRow>('SELECT * FROM questions ORDER BY position');

  const byTest = new Map<string, Question[]>();
  for (const r of rows) {
    const list = byTest.get(r.test_id) ?? [];
    list.push(toQuestion(r));
    byTest.set(r.test_id, list);
  }
  return tests.map((t) => toTest(t, byTest.get(t.id) ?? []));
}

export async function getTest(id: string): Promise<Test | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<TestRow>('SELECT * FROM tests WHERE id = ?', [id]);
  if (!row) return null;
  const rows = await db.getAllAsync<QuestionRow>('SELECT * FROM questions WHERE test_id = ? ORDER BY position', [id]);
  return toTest(row, rows.map(toQuestion));
}

/** Жаңы тест (id = null) же бар тестти жаңыртуу. Суроолор толук алмаштырылат. */
export async function saveTest(id: string | null, input: TestInput): Promise<string> {
  const db = await getDb();
  const testId = id ?? newId();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO tests (id, title, description, time_limit_sec, pass_score, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         description = excluded.description,
         time_limit_sec = excluded.time_limit_sec,
         pass_score = excluded.pass_score,
         updated_at = excluded.updated_at`,
      [testId, input.title.trim(), input.description.trim(), input.timeLimitSec, input.passScore, now],
    );

    await db.runAsync('DELETE FROM questions WHERE test_id = ?', [testId]);

    for (let i = 0; i < input.questions.length; i++) {
      const q = input.questions[i];
      await db.runAsync(
        `INSERT INTO questions (id, test_id, position, type, prompt, points, options_json, correct_json, accepted_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          q.id,
          testId,
          i,
          q.type,
          q.prompt.trim(),
          q.points,
          JSON.stringify(q.options),
          JSON.stringify(q.correctOptionIds),
          JSON.stringify(q.acceptedAnswers.map((a) => a.trim()).filter(Boolean)),
        ],
      );
    }
  });

  return testId;
}

/** Тестти өчүрөт. Аракеттердин тарыхы сакталып калат (snapshot бар). */
export async function deleteTest(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM tests WHERE id = ?', [id]);
}
