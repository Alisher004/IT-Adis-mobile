import type { QuestionType } from '@/types';

export type ValidationCode =
  | 'USER_NAME_REQUIRED'
  | 'TITLE_REQUIRED'
  | 'PASSING_SCORE_RANGE'
  | 'QUESTION_TEXT_REQUIRED'
  | 'POINTS_INVALID'
  | 'OPTIONS_MIN'
  | 'OPTION_TEXT_REQUIRED'
  | 'NO_CORRECT_OPTION'
  | 'SINGLE_NEEDS_ONE_CORRECT'
  | 'INVALID_OPTION';

export function validateUserName(name: string): ValidationCode[] {
  return name.trim() ? [] : ['USER_NAME_REQUIRED'];
}

export function validateTestMeta(input: { title: string; passingScore: number }): ValidationCode[] {
  const errors: ValidationCode[] = [];
  if (!input.title.trim()) errors.push('TITLE_REQUIRED');
  if (!Number.isInteger(input.passingScore) || input.passingScore < 0 || input.passingScore > 100) {
    errors.push('PASSING_SCORE_RANGE');
  }
  return errors;
}

export function validateQuestion(input: {
  text: string;
  type: QuestionType;
  points: number;
  options: { text: string; isCorrect: boolean }[];
}): ValidationCode[] {
  const errors: ValidationCode[] = [];
  if (!input.text.trim()) errors.push('QUESTION_TEXT_REQUIRED');
  if (!Number.isInteger(input.points) || input.points < 1 || input.points > 100) {
    errors.push('POINTS_INVALID');
  }
  if (input.options.length < 2) errors.push('OPTIONS_MIN');
  if (input.options.some((o) => !o.text.trim())) errors.push('OPTION_TEXT_REQUIRED');

  const correctCount = input.options.filter((o) => o.isCorrect).length;
  if (correctCount === 0) errors.push('NO_CORRECT_OPTION');
  if (input.type === 'single' && correctCount > 1) errors.push('SINGLE_NEEDS_ONE_CORRECT');
  return errors;
}
