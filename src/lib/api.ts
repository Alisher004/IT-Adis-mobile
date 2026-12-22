import { supabase } from './supabase';

export type Role = 'student' | 'teacher' | 'admin';
export type QuestionType = 'single' | 'multiple' | 'text';
export type AttemptStatus = 'in_progress' | 'submitted' | 'expired';
/** single/multiple: selected option ids; text: the typed answer */
export type AnswerValue = string[] | string;

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
}

export interface Option {
  id: string;
  text: string;
}

export interface Test {
  id: string;
  title: string;
  description: string;
  time_limit_minutes: number | null;
  pass_percent: number;
  is_published: boolean;
}

export interface Question {
  id: string;
  test_id: string;
  position: number;
  type: QuestionType;
  body: string;
  options: Option[];
  points: number;
}

export interface Attempt {
  id: string;
  test_id: string;
  user_id: string;
  started_at: string;
  submitted_at: string | null;
  status: AttemptStatus;
  score: number | null;
  max_score: number | null;
  percent: number | null;
  passed: boolean | null;
  tests?: { title: string; pass_percent: number } | null;
}

export interface AttemptAnswer {
  question_id: string;
  answer: AnswerValue | null;
  /** null until the attempt is graded */
  is_correct: boolean | null;
  points_awarded: number;
  questions?: { body: string; type: QuestionType; options: Option[]; position: number } | null;
}

export interface NewTestInput {
  title: string;
  description: string;
  time_limit_minutes: number | null;
  pass_percent: number;
}

export interface NewQuestionInput {
  test_id: string;
  type: QuestionType;
  body: string;
  options: Option[];
  /** single/multiple: correct option ids; text: accepted answers */
  correct: string[];
  points: number;
}

type Res<T> = { data: T | null; error: { message: string } | null };

function unwrap<T>(res: Res<T>): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- profile ----------

export async function getProfile(userId: string): Promise<Profile> {
  return unwrap(await supabase.from('profiles').select('id, full_name, role').eq('id', userId).single());
}

// ---------- student: tests & attempts ----------

export async function listTests(): Promise<Test[]> {
  return unwrap(await supabase.from('tests').select('*').order('created_at', { ascending: false }));
}

export async function getTest(testId: string): Promise<Test> {
  return unwrap(await supabase.from('tests').select('*').eq('id', testId).single());
}

export async function listQuestions(testId: string): Promise<Question[]> {
  return unwrap(await supabase.from('questions').select('*').eq('test_id', testId).order('position'));
}

/** Returns the open attempt if one exists, otherwise creates a new one. */
export async function startAttempt(testId: string): Promise<Attempt> {
  return unwrap(await supabase.rpc('start_attempt', { p_test_id: testId }));
}

export async function saveAnswer(attemptId: string, questionId: string, answer: AnswerValue): Promise<void> {
  unwrap(
    await supabase.rpc('save_answer', {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_answer: answer,
    }),
  );
}

/** Grades the attempt on the server and returns the graded row. */
export async function submitAttempt(attemptId: string): Promise<Attempt> {
  return unwrap(await supabase.rpc('submit_attempt', { p_attempt_id: attemptId }));
}

export async function getAttempt(attemptId: string): Promise<Attempt> {
  return unwrap(
    await supabase.from('attempts').select('*, tests(title, pass_percent)').eq('id', attemptId).single(),
  );
}

export async function listMyAttempts(): Promise<Attempt[]> {
  return unwrap(
    await supabase.from('attempts').select('*, tests(title, pass_percent)').order('started_at', { ascending: false }),
  );
}

export async function getAttemptAnswers(attemptId: string): Promise<AttemptAnswer[]> {
  const res = await supabase
    .from('attempt_answers')
    .select('question_id, answer, is_correct, points_awarded, questions(body, type, options, position)')
    .eq('attempt_id', attemptId);
  // The embedded `questions` is a to-one relation, so PostgREST returns an object, not an array.
  return unwrap(res as unknown as Res<AttemptAnswer[]>);
}

// ---------- teacher / admin ----------

export async function createTest(input: NewTestInput): Promise<Test> {
  return unwrap(await supabase.from('tests').insert(input).select().single());
}

export async function setTestPublished(testId: string, published: boolean): Promise<void> {
  unwrap(await supabase.from('tests').update({ is_published: published }).eq('id', testId).select());
}

export async function addQuestion(input: NewQuestionInput): Promise<string> {
  return unwrap(
    await supabase.rpc('staff_add_question', {
      p_test_id: input.test_id,
      p_type: input.type,
      p_body: input.body,
      p_options: input.options,
      p_correct: input.correct,
      p_points: input.points,
    }),
  );
}
