import { supabase } from '../lib/supabase';
import type { Achievement } from '../parent/types';
import type { CourseTest, LessonDetail, LessonRow, MyCourse, Progress } from './types';

// Курстун материалы жана прогресси серверде аккаунтка байланган (RLS + security definer): башка студенттин маалыматы келбейт.

export async function myCourses(): Promise<MyCourse[]> {
  const { data, error } = await supabase.rpc('my_courses');
  if (error) throw error;
  return data as MyCourse[];
}

export async function courseLessons(courseId: string): Promise<LessonRow[]> {
  const { data, error } = await supabase.rpc('course_lessons', { p_course: courseId });
  if (error) throw error;
  return data as LessonRow[];
}

export async function lessonDetail(lessonId: string): Promise<LessonDetail | null> {
  const { data, error } = await supabase.rpc('lesson_detail', { p_lesson: lessonId });
  if (error) throw error;
  return (data as LessonDetail[])[0] ?? null;
}

export async function setLessonDone(lessonId: string, done: boolean): Promise<Progress> {
  const { data, error } = await supabase.rpc('set_lesson_done', { p_lesson: lessonId, p_done: done });
  if (error) throw error;
  return (data as Progress[])[0];
}

export async function myTests(): Promise<CourseTest[]> {
  const { data, error } = await supabase.rpc('my_tests');
  if (error) throw error;
  return data as CourseTest[];
}

export async function myAchievements(): Promise<Achievement[]> {
  const { data, error } = await supabase.rpc('my_achievements');
  if (error) throw error;
  return data as Achievement[];
}
