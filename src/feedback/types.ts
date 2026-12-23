export type FeedbackStatus = 'pending' | 'approved' | 'rejected';

export type MyFeedback = {
  id: string;
  rating: number;
  body: string;
  status: FeedbackStatus;
  moderation_note: string | null;
  created_at: string;
};

export type PublicFeedback = { id: string; rating: number; body: string; author: string; created_at: string };

export type ModerationItem = MyFeedback & { student?: { full_name: string } | null };
