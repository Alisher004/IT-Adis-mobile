import { scoreAttempt, scoreQuestion } from '@/domain/scoring';
import { validateQuestion, validateTestMeta, validateUserName } from '@/domain/validation';
import type {
  AnswerMap,
  Attempt,
  AttemptListItem,
  AttemptResult,
  PublicQuestion,
  Question,
  QuestionType,
  Role,
  TestInfo,
  User,
} from '@/types';
import { newId, nowIso } from '@/utils/id';
import { getDb, transaction } from './database';
import {
  AccessDeniedError,
  InvalidStateError,
  NotFoundError,
  ValidationFailedError,
} from './errors';

/*
 * Единая точка доступа к данным. Каждая функция получает `viewer` (текущего пользователя)
 * и проверяет права ДО чтения или записи:
 *  - студент видит и меняет только свои попытки;
 *  - правильные ответы не попадают в выдачу студенту во время теста;
 *  - создавать и редактировать тесты может только мугалим.
 * Если бэкенд появится, эти же проверки нужно повторить на сервере.
 */

// ---------- Строки таблиц ----------

interface UserRow {
  id: string;
  name: string;
  role: Role;
}

interface TestInfoRow {
  id: string;
  title: string;
  description: string;
  passing_score: number;
  question_count: number;
  total_points: number;
}

interface QuestionRow {
  id: string;
  test_id: string;
  position: number;
  text: string;
  type: QuestionType;
  points: number;
}

interface OptionRow {
  id: string;
  question_id: string;
  position: number;
  text: string;
  is_correct: number;
}

interface AttemptRow {
  id: string;
  test_id: string;
  user_id: string;
  started_at: string;
  submitted_at: string | null;
  earned_points: number | null;
  total_points: number | null;
  percent: number | null;
  passed: number | null;
}

interface AnswerRow {
  question_id: string;
  selected_option_ids: string;
}

const TEST_INFO_SELECT = `
  SELECT t.id, t.title, t.description, t.passing_score,
         COUNT(q.id) AS question_count,
         COALESCE(SUM(q.points), 0) AS total_points
  FROM tests t
  LEFT JOIN questions q ON q.test_id = t.id`;

// ---------- Преобразование ----------

function toUser(row: UserRow): User {
  return { id: row.id, name: row.name, role: row.role };
}

function toTestInfo(row: TestInfoRow): TestInfo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    passingScore: row.passing_score,
    questionCount: row.question_count,
    totalPoints: row.total_points,
  };
}

function toAttempt(row: AttemptRow): Attempt {
  return {
    id: row.id,
    testId: row.test_id,
    userId: row.user_id,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    earnedPoints: row.earned_points,
    totalPoints: row.total_points,
    percent: row.percent,
    passed: row.passed === null ? null : row.passed === 1,
  };
}

function toPublicQuestion(question: Question): PublicQuestion {
  return {
    id: question.id,
    text: question.text,
    type: question.type,
    points: question.points,
    options: question.options.map((o) => ({ id: o.id, text: o.text })),
  };
}

// ---------- Проверки прав ----------

function requireRole(viewer: User, role: Role): void {
  if (viewer.role !== role) throw new AccessDeniedError();
}

function loadAttemptRow(attemptId: string): AttemptRow {
  const row = getDb().getFirstSync<AttemptRow>('SELECT * FROM attempts WHERE id = ?', [attemptId]);
  if (!row) throw new NotFoundError();
  return row;
}

/** Студент видит только свою попытку. Мугалим может открыть любую сданную. */
function assertCanView(viewer: User, row: AttemptRow): void {
  if (viewer.role === 'teacher') return;
  if (row.user_id !== viewer.id) throw new AccessDeniedError();
}

function assertOwner(viewer: User, row: AttemptRow): void {
  if (row.user_id !== viewer.id) throw new AccessDeniedError();
}

// ---------- Внутренние выборки ----------

function getTestInfo(testId: string): TestInfo | null {
  const row = getDb().getFirstSync<TestInfoRow>(`${TEST_INFO_SELECT} WHERE t.id = ? GROUP BY t.id`, [testId]);
  return row ? toTestInfo(row) : null;
}

function loadQuestionsWithOptions(testId: string): Question[] {
  const db = getDb();
  const questionRows = db.getAllSync<QuestionRow>(
    'SELECT id, test_id, position, text, type, points FROM questions WHERE test_id = ? ORDER BY position',
    [testId],
  );
  const optionRows = db.getAllSync<OptionRow>(
    `SELECT o.id, o.question_id, o.position, o.text, o.is_correct
     FROM options o
     JOIN questions q ON q.id = o.question_id
     WHERE q.test_id = ?
     ORDER BY o.question_id, o.position`,
    [testId],
  );

  const optionsByQuestion = new Map<string, Question['options']>();
  for (const row of optionRows) {
    const list = optionsByQuestion.get(row.question_id) ?? [];
    list.push({ id: row.id, text: row.text, isCorrect: row.is_correct === 1 });
    optionsByQuestion.set(row.question_id, list);
  }

  return questionRows.map((q) => ({
    id: q.id,
    text: q.text,
    type: q.type,
    points: q.points,
    options: optionsByQuestion.get(q.id) ?? [],
  }));
}

function loadAnswers(attemptId: string): AnswerMap {
  const rows = getDb().getAllSync<AnswerRow>(
    'SELECT question_id, selected_option_ids FROM attempt_answers WHERE attempt_id = ?',
    [attemptId],
  );
  const answers: AnswerMap = {};
  for (const row of rows) {
    answers[row.question_id] = JSON.parse(row.selected_option_ids) as string[];
  }
  return answers;
}

// ---------- Пользователи ----------

export function listUsers(): User[] {
  return getDb()
    .getAllSync<UserRow>('SELECT id, name, role FROM users ORDER BY role, name')
    .map(toUser);
}

export function createUser(name: string, role: Role): User {
  const errors = validateUserName(name);
  if (errors.length > 0) throw new ValidationFailedError(errors);

  const user: User = { id: newId(), name: name.trim(), role };
  getDb().runSync('INSERT INTO users (id, name, role, created_at) VALUES (?, ?, ?, ?)', [
    user.id,
    user.name,
    user.role,
    nowIso(),
  ]);
  return user;
}

// ---------- Тесты: просмотр (оба роли) ----------

export function listTests(): TestInfo[] {
  return getDb()
    .getAllSync<TestInfoRow>(`${TEST_INFO_SELECT} GROUP BY t.id ORDER BY t.created_at DESC`)
    .map(toTestInfo);
}

export interface TestStartInfo {
  test: TestInfo;
  openAttemptId: string | null;
  lastSubmitted: Attempt | null;
}

export function getTestStartInfo(viewer: User, testId: string): TestStartInfo {
  const test = getTestInfo(testId);
  if (!test) throw new NotFoundError();
  if (viewer.role === 'teacher') {
    return { test, openAttemptId: null, lastSubmitted: null };
  }

  const db = getDb();
  const open = db.getFirstSync<{ id: string }>(
    `SELECT id FROM attempts
     WHERE user_id = ? AND test_id = ? AND submitted_at IS NULL
     ORDER BY started_at DESC LIMIT 1`,
    [viewer.id, testId],
  );
  const last = db.getFirstSync<AttemptRow>(
    `SELECT * FROM attempts
     WHERE user_id = ? AND test_id = ? AND submitted_at IS NOT NULL
     ORDER BY submitted_at DESC LIMIT 1`,
    [viewer.id, testId],
  );
  return {
    test,
    openAttemptId: open?.id ?? null,
    lastSubmitted: last ? toAttempt(last) : null,
  };
}

// ---------- Тесты: редактирование (только мугалим) ----------

export function getTestForEditing(viewer: User, testId: string): { test: TestInfo; questions: Question[] } {
  requireRole(viewer, 'teacher');
  const test = getTestInfo(testId);
  if (!test) throw new NotFoundError();
  return { test, questions: loadQuestionsWithOptions(testId) };
}

export interface TestMetaInput {
  id?: string;
  title: string;
  description: string;
  passingScore: number;
}

export function saveTest(viewer: User, input: TestMetaInput): string {
  requireRole(viewer, 'teacher');
  const errors = validateTestMeta(input);
  if (errors.length > 0) throw new ValidationFailedError(errors);

  const db = getDb();
  const title = input.title.trim();
  const description = input.description.trim();
  const timestamp = nowIso();

  const existing = input.id
    ? db.getFirstSync<{ id: string }>('SELECT id FROM tests WHERE id = ?', [input.id])
    : null;

  if (existing && input.id) {
    db.runSync(
      'UPDATE tests SET title = ?, description = ?, passing_score = ?, updated_at = ? WHERE id = ?',
      [title, description, input.passingScore, timestamp, input.id],
    );
    return input.id;
  }

  const id = input.id ?? newId();
  db.runSync(
    `INSERT INTO tests (id, title, description, passing_score, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, title, description, input.passingScore, viewer.id, timestamp, timestamp],
  );
  return id;
}

/** Удаляет тест вместе с суроолорду и попыткаларды (каскад). */
export function deleteTest(viewer: User, testId: string): void {
  requireRole(viewer, 'teacher');
  getDb().runSync('DELETE FROM tests WHERE id = ?', [testId]);
}

/**
 * Сохраняет вопрос вместе с вариантами. ID вопросов и вариантов стабильны,
 * поэтому ссылки из уже сохранённых ответов студентов не ломаются.
 */
export function saveQuestion(viewer: User, testId: string, input: Question): void {
  requireRole(viewer, 'teacher');
  const errors = validateQuestion(input);
  if (errors.length > 0) throw new ValidationFailedError(errors);

  const db = getDb();
  if (!getTestInfo(testId)) throw new NotFoundError();

  transaction(() => {
    const existing = db.getFirstSync<{ test_id: string }>('SELECT test_id FROM questions WHERE id = ?', [
      input.id,
    ]);
    if (existing && existing.test_id !== testId) throw new NotFoundError();

    if (!existing) {
      const next = db.getFirstSync<{ next_position: number }>(
        'SELECT COALESCE(MAX(position), 0) + 1 AS next_position FROM questions WHERE test_id = ?',
        [testId],
      );
      db.runSync(
        'INSERT INTO questions (id, test_id, position, text, type, points) VALUES (?, ?, ?, ?, ?, ?)',
        [input.id, testId, next?.next_position ?? 1, input.text.trim(), input.type, input.points],
      );
    } else {
      db.runSync('UPDATE questions SET text = ?, type = ?, points = ? WHERE id = ?', [
        input.text.trim(),
        input.type,
        input.points,
        input.id,
      ]);
    }

    const keepIds = input.options.map((o) => o.id);
    const placeholders = keepIds.map(() => '?').join(', ');
    db.runSync(`DELETE FROM options WHERE question_id = ? AND id NOT IN (${placeholders})`, [
      input.id,
      ...keepIds,
    ]);

    input.options.forEach((option, index) => {
      db.runSync(
        `INSERT INTO options (id, question_id, position, text, is_correct)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           position = excluded.position,
           text = excluded.text,
           is_correct = excluded.is_correct`,
        [option.id, input.id, index, option.text.trim(), option.isCorrect ? 1 : 0],
      );
    });

    db.runSync('UPDATE tests SET updated_at = ? WHERE id = ?', [nowIso(), testId]);
  });
}

export function deleteQuestion(viewer: User, questionId: string): void {
  requireRole(viewer, 'teacher');
  getDb().runSync('DELETE FROM questions WHERE id = ?', [questionId]);
}

/** Загрузка тестов и вопросов в редакторе: мугалим получает полные данные с признаками правильности. */
export function getQuestionForEditing(viewer: User, testId: string, questionId: string): Question | null {
  const { questions } = getTestForEditing(viewer, testId);
  return questions.find((q) => q.id === questionId) ?? null;
}

// ---------- Попытки студента ----------

export interface AttemptSession {
  attempt: Attempt;
  test: { id: string; title: string; passingScore: number };
  questions: PublicQuestion[];
  answers: AnswerMap;
}

/** Начинает новую попытку или возвращает незавершённую, чтобы студент мог продолжить. */
export function startOrResumeAttempt(viewer: User, testId: string): Attempt {
  requireRole(viewer, 'student');
  if (!getTestInfo(testId)) throw new NotFoundError();

  const db = getDb();
  const open = db.getFirstSync<AttemptRow>(
    `SELECT * FROM attempts
     WHERE user_id = ? AND test_id = ? AND submitted_at IS NULL
     ORDER BY started_at DESC LIMIT 1`,
    [viewer.id, testId],
  );
  if (open) return toAttempt(open);

  const id = newId();
  db.runSync('INSERT INTO attempts (id, test_id, user_id, started_at) VALUES (?, ?, ?, ?)', [
    id,
    testId,
    viewer.id,
    nowIso(),
  ]);
  return toAttempt(loadAttemptRow(id));
}

export function getAttemptSession(viewer: User, attemptId: string): AttemptSession {
  const row = loadAttemptRow(attemptId);
  assertOwner(viewer, row);

  const test = getTestInfo(row.test_id);
  if (!test) throw new NotFoundError();

  return {
    attempt: toAttempt(row),
    test: { id: test.id, title: test.title, passingScore: test.passingScore },
    questions: loadQuestionsWithOptions(row.test_id).map(toPublicQuestion),
    answers: loadAnswers(attemptId),
  };
}

/** Сохраняет выбор студента сразу после каждого клика, чтобы прогресс не терялся. */
export function saveAnswer(viewer: User, attemptId: string, questionId: string, optionIds: string[]): void {
  const row = loadAttemptRow(attemptId);
  assertOwner(viewer, row);
  if (row.submitted_at) throw new InvalidStateError('ATTEMPT_SUBMITTED');

  const db = getDb();
  const question = db.getFirstSync<{ id: string }>('SELECT id FROM questions WHERE id = ? AND test_id = ?', [
    questionId,
    row.test_id,
  ]);
  if (!question) throw new NotFoundError();

  const validIds = new Set(
    db.getAllSync<{ id: string }>('SELECT id FROM options WHERE question_id = ?', [questionId]).map((r) => r.id),
  );
  const unique = [...new Set(optionIds)];
  if (unique.some((id) => !validIds.has(id))) throw new ValidationFailedError(['INVALID_OPTION']);

  if (unique.length === 0) {
    db.runSync('DELETE FROM attempt_answers WHERE attempt_id = ? AND question_id = ?', [attemptId, questionId]);
    return;
  }

  db.runSync(
    `INSERT INTO attempt_answers (attempt_id, question_id, selected_option_ids)
     VALUES (?, ?, ?)
     ON CONFLICT(attempt_id, question_id) DO UPDATE SET selected_option_ids = excluded.selected_option_ids`,
    [attemptId, questionId, JSON.stringify(unique)],
  );
}

/**
 * Подсчёт выполняется здесь, по правильным ответам из базы, а не по данным клиента.
 * Повторная отправка уже сданной попытки ничего не меняет.
 */
export function submitAttempt(viewer: User, attemptId: string): AttemptResult {
  const row = loadAttemptRow(attemptId);
  assertOwner(viewer, row);
  if (row.submitted_at) return getAttemptResult(viewer, attemptId);

  transaction(() => {
    const db = getDb();
    const test = getTestInfo(row.test_id);
    if (!test) throw new NotFoundError();

    const questions = loadQuestionsWithOptions(row.test_id);
    const answers = loadAnswers(attemptId);
    const score = scoreAttempt(questions, answers, test.passingScore);

    db.runSync(
      `UPDATE attempts
       SET submitted_at = ?, earned_points = ?, total_points = ?, percent = ?, passed = ?
       WHERE id = ? AND submitted_at IS NULL`,
      [nowIso(), score.earnedPoints, score.totalPoints, score.percent, score.passed ? 1 : 0, attemptId],
    );
  });

  return getAttemptResult(viewer, attemptId);
}

export function getAttemptResult(viewer: User, attemptId: string): AttemptResult {
  const row = loadAttemptRow(attemptId);
  assertCanView(viewer, row);
  if (!row.submitted_at) throw new InvalidStateError('ATTEMPT_NOT_SUBMITTED');

  const test = getTestInfo(row.test_id);
  if (!test) throw new NotFoundError();

  const questions = loadQuestionsWithOptions(row.test_id);
  const answers = loadAnswers(attemptId);

  return {
    attempt: toAttempt(row),
    testTitle: test.title,
    passingScore: test.passingScore,
    review: questions.map((q) => {
      const selectedIds = answers[q.id] ?? [];
      return {
        questionId: q.id,
        text: q.text,
        type: q.type,
        points: q.points,
        earned: scoreQuestion(q, selectedIds),
        selectedIds,
        options: q.options,
      };
    }),
  };
}

/** История попыток. Студент может запросить только свою историю. */
export function listAttemptsForUser(viewer: User, userId: string): AttemptListItem[] {
  if (viewer.role === 'student' && viewer.id !== userId) throw new AccessDeniedError();

  return getDb()
    .getAllSync<AttemptRow & { test_title: string }>(
      `SELECT a.*, t.title AS test_title
       FROM attempts a
       JOIN tests t ON t.id = a.test_id
       WHERE a.user_id = ?
       ORDER BY a.started_at DESC`,
      [userId],
    )
    .map((row) => ({ ...toAttempt(row), testTitle: row.test_title }));
}
