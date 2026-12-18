import { supabase } from '../lib/supabase';
import { buildPath, checkFile, MAX_FILE_BYTES } from './validation';
import type { Assignment, PickedFile, Submission, SubmissionStatus } from './types';

const BUCKET = 'submissions';

// RLS өзү чыпкалайт: студент өз тапшырууларын, мугалим өз курстарынын тапшырууларын гана алат.
const SELECT = '*, course:courses(title), submissions(*, student:profiles!student_id(full_name), grader:profiles!graded_by(full_name))';

export class SubmissionError extends Error {
  constructor(public reason: 'format' | 'size') {
    super(reason);
  }
}

export async function listAssignments(): Promise<Assignment[]> {
  const { data, error } = await supabase.from('assignments').select(SELECT).order('due_at', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data as Assignment[];
}

export async function getAssignment(id: string): Promise<Assignment> {
  const { data, error } = await supabase.from('assignments').select(SELECT).eq('id', id).single();
  if (error) throw error;
  return data as Assignment;
}

type SubmitInput = { assignment: Assignment; studentId: string; file: PickedFile | null; code: string; comment: string };

export async function submitHomework({ assignment, studentId, file, code, comment }: SubmitInput) {
  const existing = assignment.submissions.find((s) => s.student_id === studentId);
  let uploadedPath: string | null = null;

  if (file) {
    const check = checkFile(file.name, file.size);
    if (!check.ok) throw new SubmissionError(check.reason);
    const body = await (await fetch(file.uri)).arrayBuffer();
    if (body.byteLength > MAX_FILE_BYTES) throw new SubmissionError('size');
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = buildPath(studentId, assignment.id, check.ext, nonce);
    const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: check.mime });
    if (error) throw error;
    uploadedPath = path;
  }

  const row = {
    file_path: uploadedPath ?? existing?.file_path ?? null,
    file_name: uploadedPath ? file!.name : (existing?.file_name ?? null),
    code_text: code.trim() || null,
    comment: comment.trim() || null,
  };
  const { error } = existing
    ? await supabase.from('submissions').update(row).eq('id', existing.id)
    : await supabase.from('submissions').insert({ ...row, assignment_id: assignment.id, student_id: studentId });

  if (error) {
    if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath]);
    throw error;
  }
}

export async function gradeSubmission(
  id: string,
  patch: { status: Exclude<SubmissionStatus, 'submitted'>; score: number | null; feedback: string },
) {
  const { error } = await supabase.from('submissions').update({ ...patch, feedback: patch.feedback.trim() || null }).eq('id', id);
  if (error) throw error;
}

export async function signedFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export type { Submission };
