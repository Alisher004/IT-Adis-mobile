export type QuestionType = 'single' | 'multiple' | 'text';
export type UserRole = 'student' | 'teacher' | 'admin';
export type AttemptStatus = 'in_progress' | 'submitted' | 'expired';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export interface Option {
  id: string;
  label: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  /** Оң бүтүн сан. Туура жооп үчүн берилүүчү упай. */
  points: number;
  /** single / multiple үчүн варианттар. text үчүн бош. */
  options: Option[];
  /** single / multiple үчүн туура вариант ID'лери. */
  correctOptionIds: string[];
  /** text үчүн кабыл алынуучу жооптор (салыштыруу normalize кылынгандан кийин). */
  acceptedAnswers: string[];
}

export interface Test {
  id: string;
  title: string;
  description: string;
  /** null = убакыт чектөөсүз */
  timeLimitSec: number | null;
  /** Өтүү балл, 0..100 пайыз менен */
  passScore: number;
  questions: Question[];
  updatedAt: string;
}

export type TestInput = Pick<Test, 'title' | 'description' | 'timeLimitSec' | 'passScore' | 'questions'>;

export type AnswerValue = { optionIds: string[] } | { text: string };

/** questionId -> жооп */
export type Answers = Record<string, AnswerValue>;

export interface QuestionResult {
  questionId: string;
  correct: boolean;
  earned: number;
  maxPoints: number;
}

export interface Score {
  earned: number;
  maxPoints: number;
  /** Көрсөтүү үчүн тегеректелген пайыз */
  percent: number;
  passed: boolean;
  results: QuestionResult[];
}

export interface Attempt {
  id: string;
  userId: string;
  testId: string;
  /** Тапшырууга чейинки тесттин көчүрмөсү. Тест кийин өзгөрсө да тарых туура калат. */
  testSnapshot: Test;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  answers: Answers;
  score: Score | null;
}
