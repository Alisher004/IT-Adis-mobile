export type Role = 'student' | 'teacher';
export type QuestionType = 'single' | 'multiple';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  points: number;
  options: Option[];
}

/** Вариант без признака правильности: именно такой видит студент во время теста. */
export interface PublicOption {
  id: string;
  text: string;
}

export interface PublicQuestion {
  id: string;
  text: string;
  type: QuestionType;
  points: number;
  options: PublicOption[];
}

export interface TestInfo {
  id: string;
  title: string;
  description: string;
  passingScore: number;
  questionCount: number;
  totalPoints: number;
}

export interface Attempt {
  id: string;
  testId: string;
  userId: string;
  startedAt: string;
  submittedAt: string | null;
  earnedPoints: number | null;
  totalPoints: number | null;
  percent: number | null;
  passed: boolean | null;
}

export interface AttemptListItem extends Attempt {
  testTitle: string;
}

/** Выбранные варианты по каждому вопросу: questionId -> optionId[] */
export type AnswerMap = Record<string, string[]>;

export interface QuestionReview {
  questionId: string;
  text: string;
  type: QuestionType;
  points: number;
  earned: number;
  selectedIds: string[];
  options: Option[];
}

export interface AttemptResult {
  attempt: Attempt;
  testTitle: string;
  passingScore: number;
  review: QuestionReview[];
}
