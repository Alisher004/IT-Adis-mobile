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
