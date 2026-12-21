import type { Course, CoursePaymentRequest, Enrollment, Lesson, LessonOutline } from "@/features/courses/types/course.types";
import { File } from "expo-file-system";

import { supabase } from "@/lib/supabase";
import { storageService } from "@/lib/supabase-storage-service";

export interface AssignmentAttachment {
  uri: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
}

const MAX_ASSIGNMENT_ATTACHMENT_SIZE = 25 * 1024 * 1024;

export async function getPublishedCourses(filters: { search?: string; category?: string; maxPrice?: number } = {}): Promise<Course[]> {
  let query = supabase.from("courses").select("*, teacher:profiles!courses_teacher_id_fkey(id,first_name,last_name,avatar_url)").eq("status", "active").order("created_at", { ascending: false });
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
  if (filters.search?.trim()) query = query.ilike("title", `%${filters.search.trim()}%`);
  const { data, error } = await query;

  if (error) throw error;
  const courses = (data ?? []) as Course[];
  if (courses.length === 0) return courses;

  const { data: counts, error: countError } = await supabase.rpc("get_course_lesson_counts", {
    p_course_ids: courses.map((course) => course.id),
  });
  if (countError) throw countError;

  const countByCourseId = new Map(
    ((counts ?? []) as { course_id: string; lesson_count: number }[]).map((row) => [
      row.course_id,
      row.lesson_count,
    ]),
  );
  return courses.map((course) => ({
    ...course,
    lesson_count: countByCourseId.get(course.id) ?? 0,
  }));
}

export async function getCourseById(courseId: string): Promise<Course | null> {
  const { data, error } = await supabase
    .from("courses")
    .select("*, teacher:profiles!courses_teacher_id_fkey(id,first_name,last_name,avatar_url)")
    .eq("id", courseId)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw error;
  return data as Course | null;
}

export async function getCourseCategories(): Promise<string[]> {
  const { data, error } = await supabase.from("courses").select("category").eq("status", "active").not("category", "is", null).order("category");
  if (error) throw error;
  return [...new Set((data ?? []).map((row) => row.category).filter((category): category is string => Boolean(category)))];
}

export async function getAdminCourses(): Promise<Course[]> {
  const { data, error } = await supabase.from("courses").select("*,teacher:profiles!courses_teacher_id_fkey(id,first_name,last_name,avatar_url)").order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Course[];
}

export async function getTeachers() {
  const { data, error } = await supabase.from("profiles").select("id,first_name,last_name,email").eq("role", "teacher").eq("is_active", true).order("first_name");
  if (error) throw error;
  return data ?? [];
}

export async function saveCourse(course: Partial<Course> & Pick<Course, "title" | "slug" | "price">) {
  const { id, ...values } = course;
  const query = id ? supabase.from("courses").update(values).eq("id", id) : supabase.from("courses").insert(values);
  const { error } = await query;
  if (error) throw error;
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

export async function getEnrollmentForCourse(studentId: string, courseId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .select("id,status,course_id")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .in("status", ["active", "completed"])
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getMyCoursePaymentRequest(studentId: string, courseId: string) {
  const { data, error } = await supabase
    .from("course_payment_requests")
    .select("*")
    .eq("student_id", studentId)
    .eq("course_id", courseId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data as CoursePaymentRequest | null;
}

export async function getMyCoursePaymentRequests(studentId: string) {
  const { data, error } = await supabase
    .from("course_payment_requests")
    .select("*, courses(id,title,price)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as CoursePaymentRequest[];
}

export async function submitCoursePaymentRequest(courseId: string, receiptUrl: string) {
  const { data, error } = await supabase.rpc("submit_course_payment_request", {
    p_course_id: courseId,
    p_receipt_url: receiptUrl.trim() || null,
  });
  if (error) throw error;
  return data;
}

export async function getAdminCoursePaymentRequests() {
  const { data, error } = await supabase
    .from("course_payment_requests")
    .select("*, courses(id,title,price), profiles!course_payment_requests_student_id_fkey(id,first_name,last_name,email)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as CoursePaymentRequest[];
}

export async function reviewCoursePaymentRequest(
  requestId: string,
  decision: "approved" | "rejected",
  adminNote: string,
) {
  const { data, error } = await supabase.rpc("review_course_payment_request", {
    p_request_id: requestId,
    p_decision: decision,
    p_admin_note: adminNote.trim() || null,
  });
  if (error) throw error;
  return data;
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
    .select(
      "*, profiles!enrollments_student_id_fkey(id,first_name,last_name,email,is_active)",
    )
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

    const gradeValues = {
      student_id: submission.student_id,
      course_id: assignment.course_id,
      assignment_id: submission.assignment_id,
      score: Math.max(0, Math.min(grade, Number(assignment.max_score))),
      max_score: assignment.max_score,
      comment: comment ?? null,
    };

    const { data: existingGrade, error: existingGradeError } = await supabase
      .from("grades")
      .select("id")
      .eq("assignment_id", submission.assignment_id)
      .eq("student_id", submission.student_id)
      .maybeSingle();

    if (existingGradeError) throw existingGradeError;

    const gradeQuery = existingGrade
      ? supabase.from("grades").update(gradeValues).eq("id", existingGrade.id)
      : supabase.from("grades").insert(gradeValues);
    const { error: gradeError } = await gradeQuery;

    if (gradeError) throw gradeError;
  }
}

export async function getCourseLessons(courseId: string) {
  const { data, error } = await supabase
    .from("lessons")
    .select("id,course_id,module_id,title,description,content,video_url,youtube_url,duration_minutes,sort_order,is_free,created_at")
    .eq("course_id", courseId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw error;
  return (data ?? []) as Lesson[];
}

export async function getCourseLessonTitles(courseId: string): Promise<LessonOutline[]> {
  const { data, error } = await supabase.rpc("get_course_lesson_titles", {
    p_course_id: courseId,
  });

  if (error) throw error;
  return ((data ?? []) as LessonOutline[]).sort(
    (left, right) => left.order - right.order || left.id.localeCompare(right.id),
  );
}

export async function getCourseLessonModules(courseId: string) {
  const { data, error } = await supabase
    .from("course_modules")
    .select("id,title,sort_order,created_at")
    .eq("course_id", courseId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function ensureCourseLessonModule(courseId: string): Promise<string> {
  const { data, error } = await supabase.rpc("ensure_course_lesson_module", {
    p_course_id: courseId,
  });

  if (error) throw error;
  if (typeof data !== "string") {
    throw new Error("Сабак модулун түзүү мүмкүн болгон жок.");
  }
  return data;
}

export async function getLessonById(lessonId: string): Promise<Lesson | null> {
  const { data, error } = await supabase
    .from("lessons")
    .select("id,course_id,module_id,title,description,content,video_url,youtube_url,duration_minutes,sort_order,is_free,created_at")
    .eq("id", lessonId)
    .maybeSingle();

  if (error) throw error;
  return data as Lesson | null;
}

export async function saveCourseLesson(
  lesson: Omit<Lesson, "id" | "created_at" | "sort_order">,
  lessonId?: string,
): Promise<void> {
  if (lessonId) {
    const { error } = await supabase.from("lessons").update(lesson).eq("id", lessonId);
    if (error) throw error;
    return;
  }

  const { data: lastLesson, error: orderError } = await supabase
    .from("lessons")
    .select("sort_order")
    .eq("course_id", lesson.course_id)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (orderError) throw orderError;
  const { error } = await supabase.from("lessons").insert({
    ...lesson,
    sort_order: (lastLesson?.sort_order ?? -1) + 1,
  });
  if (error) throw error;
}

export async function deleteCourseLesson(lessonId: string): Promise<void> {
  const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
  if (error) throw error;
}

export async function moveCourseLesson(
  lessonId: string,
  direction: -1 | 1,
): Promise<void> {
  const { error } = await supabase.rpc("move_course_lesson", {
    p_lesson_id: lessonId,
    p_direction: direction,
  });
  if (error) throw error;
}

export async function getLessonProgress(studentId: string, courseId: string) {
  const { data, error } = await supabase
    .from("lesson_progress")
    .select("lesson_id,is_completed")
    .eq("student_id", studentId)
    .in(
      "lesson_id",
      (await getCourseLessonTitles(courseId)).map(
        (lesson) => lesson.id,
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
  attachment?: AssignmentAttachment,
) {
  const { data: previous, error: previousError } = await supabase
    .from("assignment_submissions")
    .select("file_url")
    .eq("assignment_id", assignmentId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (previousError) throw previousError;

  let uploadedPath: string | null = null;
  if (attachment) {
    const file = new File(attachment.uri);
    const size = attachment.size ?? file.size;
    if (size > MAX_ASSIGNMENT_ATTACHMENT_SIZE) {
      throw new Error("Файл 25 МБдан кичине болушу керек.");
    }

    const safeName = attachment.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueName = `${Date.now().toString(36)}-${safeName}`;
    const path = `${studentId}/${assignmentId}/${uniqueName}`;
    const { data: upload, error: uploadError } = await storageService.upload(
      "assignment-submissions",
      path,
      await file.arrayBuffer(),
      {
        contentType: attachment.mimeType || "application/octet-stream",
        upsert: false,
      },
    );

    if (uploadError) throw uploadError;
    uploadedPath = upload.path;
  }

  const { error } = await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      student_id: studentId,
      answer_text: answerText,
      file_url: uploadedPath,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,student_id" },
  );

  if (error) {
    if (uploadedPath) {
      await storageService.remove("assignment-submissions", [uploadedPath]);
    }
    throw error;
  }

  if (previous?.file_url && previous.file_url !== uploadedPath) {
    await storageService.remove("assignment-submissions", [previous.file_url]);
  }
}

export async function getAssignmentAttachmentUrl(path: string) {
  const { data, error } = await storageService.createSignedUrl(
    "assignment-submissions",
    path,
    5 * 60,
  );

  if (error) throw error;
  return data.signedUrl;
}
