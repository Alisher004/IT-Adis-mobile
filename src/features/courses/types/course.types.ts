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
  status: "draft" | "published" | "archived";
  teacher_id: string | null;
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
