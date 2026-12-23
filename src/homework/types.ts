export type Role = 'student' | 'teacher' | 'parent';
export type SubmissionStatus = 'submitted' | 'reviewing' | 'accepted' | 'returned';

export type Submission = {
  id: string;
  assignment_id: string;
  student_id: string;
  file_path: string | null;
  file_name: string | null;
  code_text: string | null;
  comment: string | null;
  status: SubmissionStatus;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
  student?: { full_name: string } | null;
  grader?: { full_name: string } | null;
};

export type Assignment = {
  id: string;
  course_id: string;
  title: string;
  description: string;
  due_at: string | null;
  max_score: number;
  course?: { title: string } | null;
  submissions: Submission[];
};

export type PickedFile = { uri: string; name: string; size?: number };
