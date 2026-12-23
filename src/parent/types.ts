import type { LinkStatus } from './validation';

export type LinkResult = { status: LinkStatus; child_id: string | null; child_name: string | null; course_title: string | null };

export type Child = { student_id: string; full_name: string; courses: string; points: number; progress: number; rank: number | null; total: number };

export type ChildAssignment = {
  assignment_id: string;
  title: string;
  course_title: string;
  due_at: string | null;
  max_score: number;
  status: 'assigned' | 'submitted' | 'reviewing' | 'accepted' | 'returned';
  score: number | null;
  feedback: string | null;
};

export type Achievement = { key: string; earned: boolean };

export type AcademyRow = { key: string; value_ky: string; value_ru: string };

export type ParentCode = { parent_code: string; valid_until: string };
