import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { router } from "expo-router";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { AccountDeletionCard } from "@/components/AccountDeletionCard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { getMyEnrollments } from "@/features/courses/services/course.service";
import type { Enrollment } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function StudentDashboard() {
  const { profile, signOut } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const name =
    `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() ||
    "Студент";

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    getMyEnrollments(profile.id)
      .then(setEnrollments)
      .catch(() => setEnrollments([]))
      .finally(() => setLoading(false));
  }, [profile?.id]);

  const averageProgress =
    enrollments.length > 0
      ? (
          enrollments.reduce(
            (sum, enrollment) => sum + Number(enrollment.progress_percent),
            0,
          ) / enrollments.length
        ).toFixed(1)
      : 0;
  const completedCount = enrollments.filter(
    (enrollment) => enrollment.status === "completed",
  ).length;

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title={`Кош келдиңиз, ${name}`}
          subtitle="Студент кабинети"
          actionLabel="Чыгуу"
          onAction={() => {
            void signOut().then(() => router.replace("/auth/login"));
          }}
        />

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          <>
            <View style={styles.grid}>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Менин курстарым
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {enrollments.length}
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Окуу прогресси
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {averageProgress}%
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Аяктаган курстар
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {completedCount}
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Активдүү курстар
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {enrollments.length - completedCount}
                </Text>
              </AppCard>
            </View>

            <AppCard>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                Менин курстарым
              </Text>
              {enrollments.length === 0 ? (
                <Text
                  style={[
                    styles.emptyText,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Сиз азырынча курска катталган эмессиз.
                </Text>
              ) : (
                enrollments.map((enrollment) => (
                  <View key={enrollment.id} style={styles.courseRow}>
                    <View style={styles.courseText}>
                      <Text
                        style={[
                          styles.courseTitle,
                          { color: isDark ? "#F8FAFC" : "#0F172A" },
                        ]}
                      >
                        {enrollment.courses?.title ?? "Курс"}
                      </Text>
                      <Text
                        style={{
                          color: isDark ? "#94A3B8" : "#64748B",
                        }}
                      >
                        Прогресс:{" "}
                        {Number(enrollment.progress_percent).toFixed(1)}%
                      </Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                Number(enrollment.progress_percent),
                              ),
                            )}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))
              )}
            </AppCard>
          </>
        )}
        <AccountDeletionCard />
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 240, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cardLabel: { fontSize: 13, fontWeight: "600" },
  cardValue: { fontSize: 28, fontWeight: "800", marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "800" },
  emptyText: { marginTop: 10, lineHeight: 21 },
  courseRow: { marginTop: 14, gap: 8 },
  courseText: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  courseTitle: { flex: 1, fontWeight: "800" },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  progressFill: { height: 8, backgroundColor: "#2563EB" },
});
