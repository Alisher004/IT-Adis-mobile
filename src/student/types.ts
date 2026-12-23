export type CourseStatus = 'active' | 'finished' | 'locked';

export type MyCourse = {
  course_id: string;
  title: string;
  description: string;
  status: CourseStatus;
  total_lessons: number;
  done_lessons: number;
  percent: number;
  next_lesson: string | null;
};

export type LessonRow = { lesson_id: string; lesson_no: number; title: string; done: boolean };

export type LessonDetail = {
  lesson_id: string;
  course_id: string;
  course_title: string;
  lesson_no: number;
  title: string;
  content: string;
  video_url: string | null;
  done: boolean;
  total_lessons: number;
  done_lessons: number;
};

export type Progress = { done_lessons: number; total_lessons: number; percent: number };
export type CourseTest = { test_id: string; course_title: string; title: string; url: string };
