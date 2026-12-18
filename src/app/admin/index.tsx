import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { RoleGuard } from "@/components/layout/RoleGuard";
import { AccountDeletionCard } from "@/components/AccountDeletionCard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { CourseBarChart } from "@/features/analytics/components/CourseBarChart";
import { MetricCard } from "@/features/analytics/components/MetricCard";
import { PaymentDonut } from "@/features/analytics/components/PaymentDonut";
import { RevenueLineChart } from "@/features/analytics/components/RevenueLineChart";
import {
  getAdminAnalytics,
  getAnalyticsCourses,
} from "@/features/analytics/services/analytics.service";
import type {
  AdminAnalytics,
  AnalyticsCourse,
} from "@/features/analytics/types/analytics.types";

const MONTH_OPTIONS = [3, 6, 12] as const;

export default function AdminDashboard() {
  const { signOut } = useAuth();
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { width } = useWindowDimensions();
  const compact = width < 720;

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [courses, setCourses] = useState<AnalyticsCourse[]>([]);
  const [monthCount, setMonthCount] =
    useState<(typeof MONTH_OPTIONS)[number]>(12);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [coursesResult, analyticsResult] = await Promise.all([
        getAnalyticsCourses(),
        getAdminAnalytics({ monthCount, courseId }),
      ]);
      setCourses(coursesResult);
      setAnalytics(analyticsResult);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Маалымат жүктөлбөй калды",
      );
    } finally {
      setLoading(false);
    }
  }, [monthCount, courseId]);

  useEffect(() => {
    Promise.all([
      getAnalyticsCourses(),
      getAdminAnalytics({ monthCount, courseId }),
    ])
      .then(([coursesResult, analyticsResult]) => {
        setCourses(coursesResult);
        setAnalytics(analyticsResult);
        setLoading(false);
      })
      .catch((loadError) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Маалымат жүктөлбөй калды",
        );
        setLoading(false);
      });
  }, [monthCount, courseId]);

  const colors = {
    background: isDark ? "#0F172A" : "#F8FAFC",
    surface: isDark ? "#1E293B" : "#FFFFFF",
    text: isDark ? "#F8FAFC" : "#0F172A",
    muted: isDark ? "#94A3B8" : "#64748B",
    border: isDark ? "#334155" : "#E2E8F0",
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
      >
        <ScrollView
          contentContainerStyle={[styles.page, compact && styles.pageCompact]}
        >
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text }]}>
                Админ Analytics
              </Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                Реалдуу база маалыматтары
              </Text>
            </View>
            <Pressable
              style={[styles.refresh, { borderColor: colors.border }]}
              onPress={() => void loadAnalytics()}
            >
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                Жаңыртуу
              </Text>
            </Pressable>
            <Pressable
              style={[styles.refresh, { borderColor: colors.border }]}
              onPress={() => {
                void signOut().then(() => router.replace("/auth/login"));
              }}
            >
              <Text style={{ color: colors.text, fontWeight: "700" }}>
                Чыгуу
              </Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            <Text style={[styles.filterLabel, { color: colors.muted }]}>
              Ай:
            </Text>
            {MONTH_OPTIONS.map((months) => (
              <Pressable
                key={months}
                style={[
                  styles.filterChip,
                  { borderColor: colors.border },
                  monthCount === months && styles.filterChipActive,
                ]}
                onPress={() => setMonthCount(months)}
              >
                <Text
                  style={[
                    styles.filterText,
                    monthCount === months && styles.filterTextActive,
                  ]}
                >
                  {months} ай
                </Text>
              </Pressable>
            ))}

            <Text style={[styles.filterLabel, { color: colors.muted }]}>
              Курс:
            </Text>
            <Pressable
              style={[
                styles.filterChip,
                { borderColor: colors.border },
                courseId === null && styles.filterChipActive,
              ]}
              onPress={() => setCourseId(null)}
            >
              <Text
                style={[
                  styles.filterText,
                  courseId === null && styles.filterTextActive,
                ]}
              >
                Бардыгы
              </Text>
            </Pressable>
            {courses.map((course) => (
              <Pressable
                key={course.id}
                style={[
                  styles.filterChip,
                  { borderColor: colors.border },
                  courseId === course.id && styles.filterChipActive,
                ]}
                onPress={() => setCourseId(course.id)}
              >
                <Text
                  style={[
                    styles.filterText,
                    courseId === course.id && styles.filterTextActive,
                  ]}
                >
                  {course.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator size="large" color="#2563EB" />
            </View>
          ) : error ? (
            <View
              style={[
                styles.errorCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={styles.errorTitle}>Маалымат жүктөлбөй калды</Text>
              <Text style={[styles.errorText, { color: colors.muted }]}>
                {error}
              </Text>
            </View>
          ) : analytics ? (
            <>
              <View style={styles.metricsGrid}>
                <MetricCard
                  label="Жалпы студенттер"
                  value={String(analytics.summary.total_students)}
                />
                <MetricCard
                  label="Активдүү студенттер"
                  value={String(analytics.summary.active_students)}
                  accent="#16A34A"
                />
                <MetricCard
                  label="Мугалимдер"
                  value={String(analytics.summary.total_teachers)}
                  accent="#7C3AED"
                />
                <MetricCard
                  label="Курстар"
                  value={String(analytics.summary.total_courses)}
                  accent="#F59E0B"
                />
                <MetricCard
                  label="Жалпы киреше"
                  value={`${Number(analytics.summary.total_revenue).toLocaleString()} сом`}
                  accent="#0EA5E9"
                />
                <MetricCard
                  label="Айлык киреше"
                  value={`${Number(analytics.summary.monthly_revenue).toLocaleString()} сом`}
                  accent="#16A34A"
                />
                <MetricCard
                  label="Аяктагандар"
                  value={String(analytics.summary.completed_enrollments)}
                  accent="#64748B"
                />
                <MetricCard
                  label="Орточо прогресс"
                  value={`${Number(analytics.summary.average_progress).toFixed(1)}%`}
                  accent="#DC2626"
                />
              </View>

              <View
                style={[styles.chartGrid, compact && styles.chartGridCompact]}
              >
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    Айлар боюнча киреше
                  </Text>
                  <RevenueLineChart data={analytics.monthly_revenue_chart} />
                </View>

                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    Төлөмдөр
                  </Text>
                  <PaymentDonut data={analytics.payment_stats} />
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Курстарга катталуу
                </Text>
                <CourseBarChart data={analytics.course_stats} />
              </View>

              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Курстардын статистикасы
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View style={styles.table}>
                    <View style={[styles.tableRow, styles.tableHeader]}>
                      <Text
                        style={[
                          styles.tableCell,
                          styles.courseColumn,
                          { color: colors.muted },
                        ]}
                      >
                        Курс
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Катталган
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Аяктаган
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Прогресс
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Аяктоо
                      </Text>
                    </View>
                    {analytics.course_stats.map((course) => (
                      <View key={course.id} style={styles.tableRow}>
                        <Text
                          style={[
                            styles.tableCell,
                            styles.courseColumn,
                            { color: colors.text },
                          ]}
                        >
                          {course.title}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {course.enrolled_students}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {course.completed_students}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {Number(course.average_progress).toFixed(1)}%
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {Number(course.completion_rate).toFixed(1)}%
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>

              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.text }]}>
                  Студенттердин окуу прогресси
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator>
                  <View style={styles.table}>
                    <View style={[styles.tableRow, styles.tableHeader]}>
                      <Text
                        style={[
                          styles.tableCell,
                          styles.studentColumn,
                          { color: colors.muted },
                        ]}
                      >
                        Студент
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Курстар
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Аяктаган
                      </Text>
                      <Text style={[styles.tableCell, { color: colors.muted }]}>
                        Орточо прогресс
                      </Text>
                    </View>
                    {analytics.student_progress.map((student) => (
                      <View key={student.student_id} style={styles.tableRow}>
                        <Text
                          style={[
                            styles.tableCell,
                            styles.studentColumn,
                            { color: colors.text },
                          ]}
                        >
                          {`${student.first_name} ${student.last_name}`.trim()}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {student.enrolled_courses}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {student.completed_courses}
                        </Text>
                        <Text
                          style={[styles.tableCell, { color: colors.text }]}
                        >
                          {Number(student.average_progress).toFixed(1)}%
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </>
          ) : null}
          <AccountDeletionCard />
        </ScrollView>
      </SafeAreaView>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  page: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    gap: 20,
    padding: 24,
    paddingBottom: 48,
  },
  pageCompact: { paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { marginTop: 4, fontSize: 14 },
  refresh: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  filters: { alignItems: "center", gap: 8, paddingVertical: 2 },
  filterLabel: { fontSize: 13, fontWeight: "700", marginHorizontal: 4 },
  filterChip: {
    height: 38,
    maxWidth: 220,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: { backgroundColor: "#2563EB", borderColor: "#2563EB" },
  filterText: { color: "#64748B", fontSize: 13, fontWeight: "700" },
  filterTextActive: { color: "#FFFFFF" },
  loading: { height: 320, alignItems: "center", justifyContent: "center" },
  errorCard: { borderRadius: 16, borderWidth: 1, padding: 24 },
  errorTitle: {
    color: "#DC2626",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 6,
  },
  errorText: { lineHeight: 20 },
  metricsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  chartGrid: { flexDirection: "row", gap: 16 },
  chartGridCompact: { flexDirection: "column" },
  card: {
    flex: 1,
    minWidth: 280,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 4 },
  table: { minWidth: 620 },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    minHeight: 48,
    alignItems: "center",
  },
  tableHeader: { borderBottomWidth: 2 },
  tableCell: { width: 110, paddingHorizontal: 8, fontSize: 13 },
  courseColumn: { width: 230 },
  studentColumn: { width: 220 },
});
