export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  short_description: string | null;
  thumbnail_url: string | null;
  price: number;
  duration_months: number;
  level: "beginner" | "intermediate" | "advanced";
  category: string | null;
  status: "draft" | "active" | "published" | "archived";
  teacher_id: string | null;
  teacher?: { id: string; first_name: string; last_name: string; avatar_url: string | null } | null;
  lessons?: Pick<Lesson, "id">[];
  lesson_count?: number;
  created_at: string;
}

export interface LessonOutline {
  id: string;
  course_id: string;
  title: string;
  order: number;
}

export interface Lesson {
  id: string;
  course_id: string;
  module_id: string;
  title: string;
  description: string | null;
  content: string | null;
  video_url: string | null;
  youtube_url: string | null;
  duration_minutes: number;
  sort_order: number;
  is_free: boolean;
  created_at: string;
}

export interface Enrollment {
  id: string;
  student_id: string;
  course_id: string;
  status: "active" | "completed" | "cancelled";
  progress_percent: number;
  enrolled_at: string;
  completed_at: string | null;
  courses?: Course;
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    is_active: boolean;
  };
}

export interface CoursePaymentRequest {
  id: string;
  student_id: string;
  course_id: string;
  amount: number;
  currency: string;
  receipt_url: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  courses?: Pick<Course, "id" | "title" | "price"> | null;
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  } | null;
}
