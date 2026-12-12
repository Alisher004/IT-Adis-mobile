export interface AnalyticsSummary {
  total_students: number;
  active_students: number;
  total_teachers: number;
  total_courses: number;
  total_revenue: number;
  monthly_revenue: number;
  completed_enrollments: number;
  average_progress: number;
}

export interface CourseStat {
  id: string;
  title: string;
  price: number;
  status: "draft" | "published" | "archived";
  enrolled_students: number;
  completed_students: number;
  average_progress: number;
  completion_rate: number;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
}

export interface PaymentStat {
  status: "pending" | "completed" | "failed" | "refunded";
  payment_count: number;
  total_amount: number;
}

export interface StudentProgress {
  student_id: string;
  first_name: string;
  last_name: string;
  enrolled_courses: number;
  completed_courses: number;
  average_progress: number;
}

export interface AdminAnalytics {
  summary: AnalyticsSummary;
  course_stats: CourseStat[];
  monthly_revenue_chart: MonthlyRevenue[];
  payment_stats: PaymentStat[];
  student_progress: StudentProgress[];
}

export interface AnalyticsCourse {
  id: string;
  title: string;
}
