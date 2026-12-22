import { supabase } from '../lib/supabase';
import type { FeedbackStatus, ModerationItem, MyFeedback, PublicFeedback } from './types';

export async function sendFeedback(rating: number, body: string) {
  const { error } = await supabase.from('feedback').insert({ rating, body: body.trim() });
  if (error) throw error;
}

export async function myFeedback(): Promise<MyFeedback[]> {
  const { data, error } = await supabase.from('feedback').select('id, rating, body, status, moderation_note, created_at').order('created_at', { ascending: false });
  if (error) throw error;
  return data as MyFeedback[];
}

/** Жарыяланган (approved) пикирлер гана: сервер функциясы башкалардын pending/rejected пикирин бербейт. */
export async function publishedFeedback(): Promise<PublicFeedback[]> {
  const { data, error } = await supabase.rpc('public_feedback', { p_limit: 50 });
  if (error) throw error;
  return data as PublicFeedback[];
}

export async function feedbackByStatus(status: FeedbackStatus): Promise<ModerationItem[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('id, rating, body, status, moderation_note, created_at, student:profiles!student_id(full_name)')
    .eq('status', status)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as ModerationItem[];
}

export async function moderate(id: string, status: 'approved' | 'rejected', note: string) {
  const { error } = await supabase.from('feedback').update({ status, moderation_note: note.trim() || null }).eq('id', id);
  if (error) throw error;
}
