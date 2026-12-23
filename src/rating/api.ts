import { supabase } from '../lib/supabase';
import type { LeaderRow, MyRating } from './types';

// Эсептөө толугу менен серверде (docs/rating-rules.md): клиент жөн гана көрсөтөт.
export async function leaderboard(): Promise<LeaderRow[]> {
  const { data, error } = await supabase.rpc('leaderboard');
  if (error) throw error;
  return data as LeaderRow[];
}

export async function myRating(): Promise<MyRating | null> {
  const { data, error } = await supabase.rpc('my_rating');
  if (error) throw error;
  return (data as MyRating[])[0] ?? null;
}
