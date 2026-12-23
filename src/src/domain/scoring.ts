import type { AnswerValue, Answers, Question, QuestionResult, Score, Test } from '../types';

/**
 * Text жоопторун салыштыруу үчүн normalize кылат:
 * регистр, кошумча бошлуктар, NFKC форма, аягындагы "()" жана ";" алынып салынат.
 * Мисал: "  LEN() " -> "len"
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\(\s*\)$/, '')
    .replace(/;$/, '')
    .trim();
}

function sameSet(a: readonly string[], b: readonly string[]): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const id of setA) {
    if (!setB.has(id)) return false;
  }
  return true;
}

/** Суроого жооп берилгенби (бош жооп эсептелбейт). */
export function isAnswered(question: Question, value: AnswerValue | undefined): boolean {
  if (!value) return false;
  if ('optionIds' in value) return value.optionIds.length > 0;
  return value.text.trim().length > 0;
}

/**
 * Жооп туурабы.
 * - single: бир гана вариант тандалып, ал туура болушу керек.
 * - multiple: тандалган топтом туура топтом менен так бирдей болушу керек
 *   (кемчилиги же ашыгы бар жооп 0 упай). Тартиби маанилүү эмес.
 * - text: normalize кылынган жооп кабыл алынуучу жооптордун бирине дал келиши керек.
 */
export function isCorrect(question: Question, value: AnswerValue | undefined): boolean {
  if (!value || !isAnswered(question, value)) return false;

  if (question.type === 'text') {
    if (!('text' in value)) return false;
    const given = normalizeText(value.text);
    return question.acceptedAnswers.some((accepted) => normalizeText(accepted) === given);
  }

  if (!('optionIds' in value) || question.correctOptionIds.length === 0) return false;
  if (question.type === 'single' && value.optionIds.length !== 1) return false;
  return sameSet(value.optionIds, question.correctOptionIds);
}

/**
 * Тесттин жыйынтыгын эсептейт.
 * passed: earned / maxPoints >= passScore / 100, бөлчөктү бүтүн сандар менен салыштырат
 * (60.00000001 жана 59.99999 сыяктуу ката болбойт).
 */
export function scoreTest(test: Test, answers: Answers): Score {
  const results: QuestionResult[] = test.questions.map((question) => {
    const correct = isCorrect(question, answers[question.id]);
    return {
      questionId: question.id,
      correct,
      earned: correct ? question.points : 0,
      maxPoints: question.points,
    };
  });

  const earned = results.reduce((sum, r) => sum + r.earned, 0);
  const maxPoints = results.reduce((sum, r) => sum + r.maxPoints, 0);
  const passed = maxPoints > 0 && earned * 100 >= test.passScore * maxPoints;
  const percent = maxPoints > 0 ? Math.round((earned * 100) / maxPoints) : 0;

  return { earned, maxPoints, percent, passed, results };
}
