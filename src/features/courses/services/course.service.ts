import type { Course, Enrollment } from "@/features/courses/types/course.types";
import { supabase } from "@/lib/supabase";

export async function getPublishedCourses(): Promise<Course[]> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Course[];
}

export async function getCourseById(courseId: string): Promise<Course | null> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .maybeSingle();

  if (error) throw error;
  return data as Course | null;
}

export async function getMyEnrollments(
  studentId: string,
): Promise<Enrollment[]> {
  const { data, error } = await supabase
    .from("enrollments")
    .select("*, courses(*)")
    .eq("student_id", studentId)
    .in("status", ["active", "completed"])
    .order("enrolled_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Enrollment[];
}

export async function enrollInCourse(
  courseId: string,
  studentId: string,
): Promise<void> {
  const { error } = await supabase.from("enrollments").insert({
    course_id: courseId,
    student_id: studentId,
    status: "active",
    progress_percent: 0,
  });

  if (error) throw error;
}

export async function getTeacherCourses(teacherId: string): Promise<Course[]> {
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("teacher_id", teacherId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Course[];
}

export async function getCourseEnrollments(
  courseId: string,
): Promise<Enrollment[]> {
  const { data, error } = await supabase
    .from("enrollments")
    .select("*, profiles:student_id(id,first_name,last_name,email,is_active)")
    .eq("course_id", courseId)
    .order("enrolled_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Enrollment[];
}

export async function getTeacherSubmissions(teacherId: string) {
  const { data, error } = await supabase
    .from("assignment_submissions")
    .select(
      "*, assignments!inner(id,title,course_id,courses!inner(teacher_id,title))",
    )
    .eq("assignments.courses.teacher_id", teacherId)
    .order("submitted_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function reviewSubmission(
  submissionId: string,
  status: "reviewed" | "returned",
  grade?: number,
  comment?: string,
) {
  const { data: submission, error: submissionError } = await supabase
    .from("assignment_submissions")
    .select("id,student_id,assignment_id")
    .eq("id", submissionId)
    .single();

  if (submissionError) throw submissionError;

  const { error } = await supabase
    .from("assignment_submissions")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", submissionId);

  if (error) throw error;

  if (grade !== undefined) {
    const { data: assignment, error: assignmentError } = await supabase
      .from("assignments")
      .select("course_id,max_score")
      .eq("id", submission.assignment_id)
      .single();

    if (assignmentError) throw assignmentError;

    const { error: gradeError } = await supabase.from("grades").insert({
      student_id: submission.student_id,
      course_id: assignment.course_id,
      assignment_id: submission.assignment_id,
      score: Math.max(0, Math.min(grade, Number(assignment.max_score))),
      max_score: assignment.max_score,
      comment: comment ?? null,
    });

    if (gradeError) throw gradeError;
  }
}

export async function getCourseLessons(courseId: string) {
  const { data, error } = await supabase
    .from("lessons")
    .select("*, course_modules(title)")
    .eq("course_id", courseId)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getLessonProgress(studentId: string, courseId: string) {
  const { data, error } = await supabase
    .from("lesson_progress")
    .select("lesson_id,is_completed")
    .eq("student_id", studentId)
    .in(
      "lesson_id",
      (await getCourseLessons(courseId)).map(
        (lesson: { id: string }) => lesson.id,
      ),
    );

  if (error) throw error;
  return data ?? [];
}

export async function completeLesson(studentId: string, lessonId: string) {
  const { error } = await supabase.from("lesson_progress").upsert(
    {
      student_id: studentId,
      lesson_id: lessonId,
      is_completed: true,
      completed_at: new Date().toISOString(),
    },
    { onConflict: "student_id,lesson_id" },
  );

  if (error) throw error;
}

export async function getStudentAssignments(studentId: string) {
  const { data, error } = await supabase
    .from("assignments")
    .select(
      "*, courses(title), assignment_submissions(id,status,submitted_at,student_id)",
    )
    .order("deadline", { ascending: true });

  if (error) throw error;
  return (data ?? []).filter(
    (assignment: { assignment_submissions?: { student_id: string }[] }) =>
      !assignment.assignment_submissions ||
      assignment.assignment_submissions.length === 0 ||
      assignment.assignment_submissions.some(
        (submission) => submission.student_id === studentId,
      ),
  );
}

export async function submitAssignment(
  assignmentId: string,
  studentId: string,
  answerText: string,
) {
  const { error } = await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      student_id: studentId,
      answer_text: answerText,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" },
  );

  if (error) throw error;
}
