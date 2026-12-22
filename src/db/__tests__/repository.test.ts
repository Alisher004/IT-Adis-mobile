/**
 * Интеграционные тесты репозитория. expo-sqlite подменяется на node:sqlite (in-memory),
 * поэтому проверяется реальный SQL, подсчёт и проверки прав, а не моки.
 */

import {
  createUser,
  deleteQuestion,
  getAttemptResult,
  getAttemptSession,
  getTestForEditing,
  getTestStartInfo,
  listAttemptsForUser,
  listTests,
  saveAnswer,
  saveQuestion,
  saveTest,
  startOrResumeAttempt,
  submitAttempt,
} from '@/db/repository';
import type { Question, User } from '@/types';

jest.mock('expo-sqlite', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require('node:sqlite');
  return {
    openDatabaseSync: () => {
      const db = new DatabaseSync(':memory:');
      return {
        execSync: (sql: string) => db.exec(sql),
        getFirstSync: (sql: string, params: unknown[] = []) => db.prepare(sql).get(...params) ?? null,
        getAllSync: (sql: string, params: unknown[] = []) => db.prepare(sql).all(...params),
        runSync: (sql: string, params: unknown[] = []) => db.prepare(sql).run(...params),
      };
    },
  };
});

function errorName(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return (error as Error).name;
  }
  return 'NO_ERROR';
}

function question(text: string, type: 'single' | 'multiple', points: number, correct: number[], count = 3): Question {
  return {
    id: `q-${text}-${Math.random().toString(36).slice(2)}`,
    text,
    type,
    points,
    options: Array.from({ length: count }, (_, i) => ({
      id: `o-${i}-${Math.random().toString(36).slice(2)}`,
      text: `Вариант ${i + 1}`,
      isCorrect: correct.includes(i),
    })),
  };
}

describe('repository', () => {
  let teacher: User;
  let alice: User;
  let bob: User;
  let testId: string;
  let q1: Question; // single, 1 балл, правильный вариант 0
  let q2: Question; // multiple, 3 балла, правильные варианты 0 и 1

  beforeAll(() => {
    teacher = createUser('Мугалим', 'teacher');
    alice = createUser('Алиса', 'student');
    bob = createUser('Борис', 'student');

    testId = saveTest(teacher, { title: 'Тест', description: 'Описание', passingScore: 70 });
    q1 = question('Первый', 'single', 1, [0]);
    q2 = question('Второй', 'multiple', 3, [0, 1]);
    saveQuestion(teacher, testId, q1);
    saveQuestion(teacher, testId, q2);
  });

  it('lists tests with question count, total points and passing score', () => {
    const [test] = listTests().filter((t) => t.id === testId);
    expect(test).toMatchObject({ title: 'Тест', passingScore: 70, questionCount: 2, totalPoints: 4 });
  });

  it('hides correct answers from the student during the test', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    const session = getAttemptSession(alice, attempt.id);
    for (const q of session.questions) {
      for (const option of q.options) {
        expect(Object.keys(option).sort()).toEqual(['id', 'text']);
      }
    }
  });

  it('resumes the open attempt instead of creating a new one', () => {
    const first = startOrResumeAttempt(alice, testId);
    const second = startOrResumeAttempt(alice, testId);
    expect(second.id).toBe(first.id);
  });

  it('stores answers and restores them after reload', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    saveAnswer(alice, attempt.id, q2.id, [q2.options[0].id, q2.options[1].id]);
    const session = getAttemptSession(alice, attempt.id);
    expect(session.answers[q2.id]).toEqual([q2.options[0].id, q2.options[1].id]);
  });

  it('rejects an option that does not belong to the question', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    expect(errorName(() => saveAnswer(alice, attempt.id, q1.id, [q2.options[0].id]))).toBe('ValidationFailedError');
  });

  it('scores the attempt on the server and stores the result', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    // q1 верно (1 балл), q2 неполностью (0 из 3)
    saveAnswer(alice, attempt.id, q1.id, [q1.options[0].id]);
    saveAnswer(alice, attempt.id, q2.id, [q2.options[0].id]);

    const result = submitAttempt(alice, attempt.id);
    expect(result.attempt).toMatchObject({ earnedPoints: 1, totalPoints: 4, percent: 25, passed: false });
    expect(result.review.map((r) => r.earned)).toEqual([1, 0]);

    const history = listAttemptsForUser(alice, alice.id);
    expect(history.find((a) => a.id === attempt.id)).toMatchObject({ percent: 25, passed: false });
  });

  it('does not change a submitted attempt when submitted again', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    saveAnswer(alice, attempt.id, q1.id, [q1.options[0].id]);
    const first = submitAttempt(alice, attempt.id);
    const second = submitAttempt(alice, attempt.id);
    expect(second.attempt.earnedPoints).toBe(first.attempt.earnedPoints);
    expect(second.attempt.submittedAt).toBe(first.attempt.submittedAt);
  });

  it('blocks answer changes after submission', () => {
    const attempt = startOrResumeAttempt(alice, testId);
    submitAttempt(alice, attempt.id);
    expect(errorName(() => saveAnswer(alice, attempt.id, q1.id, [q1.options[1].id]))).toBe('InvalidStateError');
  });

  it('starts a new attempt after the previous one was submitted', () => {
    const previous = startOrResumeAttempt(alice, testId);
    submitAttempt(alice, previous.id);
    const next = startOrResumeAttempt(alice, testId);
    expect(next.id).not.toBe(previous.id);
    const info = getTestStartInfo(alice, testId);
    expect(info.openAttemptId).toBe(next.id);
    expect(info.lastSubmitted?.id).toBe(previous.id);
  });

  it('gives a passing result when the threshold is reached', () => {
    const passingTestId = saveTest(teacher, { title: 'Лёгкий', description: '', passingScore: 50 });
    const easy = question('Лёгкий вопрос', 'single', 1, [0]);
    saveQuestion(teacher, passingTestId, easy);
    const attempt = startOrResumeAttempt(bob, passingTestId);
    saveAnswer(bob, attempt.id, easy.id, [easy.options[0].id]);
    expect(submitAttempt(bob, attempt.id).attempt.passed).toBe(true);
  });

  describe('access control', () => {
    let aliceAttemptId: string;

    beforeAll(() => {
      const attempt = startOrResumeAttempt(alice, testId);
      saveAnswer(alice, attempt.id, q1.id, [q1.options[0].id]);
      submitAttempt(alice, attempt.id);
      aliceAttemptId = attempt.id;
    });

    it('a student cannot read another student attempt', () => {
      expect(errorName(() => getAttemptResult(bob, aliceAttemptId))).toBe('AccessDeniedError');
      expect(errorName(() => getAttemptSession(bob, aliceAttemptId))).toBe('AccessDeniedError');
    });

    it('a student cannot write into another student attempt', () => {
      const bobAttempt = startOrResumeAttempt(bob, testId);
      expect(errorName(() => saveAnswer(alice, bobAttempt.id, q1.id, [q1.options[0].id]))).toBe('AccessDeniedError');
      expect(errorName(() => submitAttempt(alice, bobAttempt.id))).toBe('AccessDeniedError');
    });

    it('a student cannot list another student history', () => {
      expect(errorName(() => listAttemptsForUser(bob, alice.id))).toBe('AccessDeniedError');
    });

    it('a teacher can review a submitted attempt', () => {
      expect(getAttemptResult(teacher, aliceAttemptId).attempt.userId).toBe(alice.id);
    });

    it('nobody can read an attempt that is still in progress through the result API', () => {
      const open = startOrResumeAttempt(bob, testId);
      expect(errorName(() => getAttemptResult(bob, open.id))).toBe('InvalidStateError');
    });

    it('a student cannot edit tests or questions', () => {
      expect(errorName(() => saveTest(alice, { title: 'x', description: '', passingScore: 1 }))).toBe(
        'AccessDeniedError',
      );
      expect(errorName(() => saveQuestion(alice, testId, q1))).toBe('AccessDeniedError');
      expect(errorName(() => getTestForEditing(alice, testId))).toBe('AccessDeniedError');
      expect(errorName(() => deleteQuestion(alice, q1.id))).toBe('AccessDeniedError');
    });

    it('a teacher cannot start an attempt', () => {
      expect(errorName(() => startOrResumeAttempt(teacher, testId))).toBe('AccessDeniedError');
    });
  });

  describe('editing', () => {
    it('keeps question and option ids when a question is edited, so stored answers stay valid', () => {
      const editable = question('Редактируемый', 'single', 1, [0]);
      const editTestId = saveTest(teacher, { title: 'Редактирование', description: '', passingScore: 0 });
      saveQuestion(teacher, editTestId, editable);

      const attempt = startOrResumeAttempt(alice, editTestId);
      saveAnswer(alice, attempt.id, editable.id, [editable.options[0].id]);
      submitAttempt(alice, attempt.id);

      const edited: Question = {
        ...editable,
        text: 'Изменённый текст',
        options: editable.options.map((o, i) => ({ ...o, text: `Новый ${i}` })),
      };
      saveQuestion(teacher, editTestId, edited);

      const result = getAttemptResult(alice, attempt.id);
      expect(result.review[0].selectedIds).toEqual([editable.options[0].id]);
      expect(result.review[0].earned).toBe(1);
    });

    it('rejects invalid question data before it reaches the database', () => {
      const broken = { ...question('Ошибочный', 'single', 1, []) };
      expect(errorName(() => saveQuestion(teacher, testId, broken))).toBe('ValidationFailedError');
    });

    it('returns the test with its questions for the teacher editor', () => {
      const { test, questions } = getTestForEditing(teacher, testId);
      expect(test.title).toBe('Тест');
      expect(questions.map((q) => q.id)).toEqual([q1.id, q2.id]);
      expect(questions[1].options.filter((o) => o.isCorrect)).toHaveLength(2);
    });
  });
});
