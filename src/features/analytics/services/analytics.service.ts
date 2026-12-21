import type {
  AdminAnalytics,
  AnalyticsCourse,
} from "@/features/analytics/types/analytics.types";
import { supabase } from "@/lib/supabase";

export async function getAnalyticsCourses(): Promise<AnalyticsCourse[]> {
  const { data, error } = await supabase
    .from("courses")
    .select("id,title")
    .order("title");

  if (error) throw error;
  return (data ?? []) as AnalyticsCourse[];
}

export async function getAdminAnalytics(options: {
  monthCount: number;
  courseId: string | null;
}): Promise<AdminAnalytics> {
  const monthEnd = new Date();
  monthEnd.setUTCDate(1);
  monthEnd.setUTCHours(0, 0, 0, 0);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const monthStart = new Date(monthEnd);
  monthStart.setUTCMonth(monthStart.getUTCMonth() - options.monthCount);

  const { data, error } = await supabase.rpc("get_admin_analytics", {
    p_month_start: monthStart.toISOString(),
    p_month_end: monthEnd.toISOString(),
    p_course_id: options.courseId,
  });

  if (error) throw error;
  return data as AdminAnalytics;
}

export interface AdminOverviewStats {
  students: number;
  teachers: number;
  activeCourses: number;
  newApplications: number;
  confirmedPayments: number;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const [students, teachers, activeCourses, applications, payments] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("course_payment_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("payments").select("id", { count: "exact", head: true }).eq("status", "completed"),
  ]);
  for (const result of [students, teachers, activeCourses, applications, payments]) {
    if (result.error) throw result.error;
  }
  return {
    students: students.count ?? 0,
    teachers: teachers.count ?? 0,
    activeCourses: activeCourses.count ?? 0,
    newApplications: applications.count ?? 0,
    confirmedPayments: payments.count ?? 0,
  };
}
