import type { AnswerMap } from '@/types';

export interface ScorableOption {
  id: string;
  isCorrect: boolean;
}

export interface ScorableQuestion {
  id: string;
  points: number;
  options: ScorableOption[];
}

export interface ScoreSummary {
  earnedPoints: number;
  totalPoints: number;
  /** Процент с точностью до 2 знаков, только для показа. */
  percent: number;
  passed: boolean;
}

/**
 * Ответ засчитывается только если выбраны ВСЕ правильные варианты и ни одного лишнего.
 * Повторы в выборе не учитываются. Вопрос без правильных вариантов никогда не засчитывается.
 */
export function isCorrectSelection(question: ScorableQuestion, selectedIds: readonly string[]): boolean {
  const correct = question.options
    .filter((o) => o.isCorrect)
    .map((o) => o.id)
    .sort();
  if (correct.length === 0) return false;

  const selected = [...new Set(selectedIds)].sort();
  return correct.length === selected.length && correct.every((id, i) => id === selected[i]);
}

export function scoreQuestion(question: ScorableQuestion, selectedIds: readonly string[]): number {
  return isCorrectSelection(question, selectedIds) ? question.points : 0;
}

export function calculatePercent(earned: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((earned / total) * 10000) / 100;
}

/**
 * Сравнение с порогом идёт по точным баллам (earned * 100 >= passing * total),
 * а не по округлённому проценту, чтобы округление не давало лишнего «зачёта».
 */
export function scoreAttempt(
  questions: readonly ScorableQuestion[],
  answers: AnswerMap,
  passingScore: number,
): ScoreSummary {
  let earnedPoints = 0;
  let totalPoints = 0;
  for (const question of questions) {
    totalPoints += question.points;
    earnedPoints += scoreQuestion(question, answers[question.id] ?? []);
  }
  const passed = totalPoints > 0 && earnedPoints * 100 >= passingScore * totalPoints;
  return {
    earnedPoints,
    totalPoints,
    percent: calculatePercent(earnedPoints, totalPoints),
    passed,
  };
}
