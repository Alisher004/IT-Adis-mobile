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
import {
  getTeacherCourses,
  getTeacherSubmissions,
} from "@/features/courses/services/course.service";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function TeacherDashboard() {
  const { profile, signOut } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [courseCount, setCourseCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const name =
    `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() ||
    "Мугалим";

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    Promise.all([
      getTeacherCourses(profile.id),
      getTeacherSubmissions(profile.id),
    ])
      .then(([courses, submissions]) => {
        setCourseCount(courses.length);
        setPendingCount(
          submissions.filter(
            (item: { status: string }) => item.status !== "reviewed",
          ).length,
        );
      })
      .catch(() => {
        setCourseCount(0);
        setPendingCount(0);
      })
      .finally(() => setLoading(false));
  }, [profile?.id]);

  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <AppScreen>
        <DashboardHeader
          title={`Кош келдиңиз, ${name}`}
          subtitle="Мугалим кабинети"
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
                  {courseCount}
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Текшериле элек
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {pendingCount}
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Студенттер
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  —
                </Text>
              </AppCard>
              <AppCard>
                <Text
                  style={[
                    styles.cardLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Жакынкы сабак
                </Text>
                <Text
                  style={[
                    styles.cardValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  —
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
                Мугалим панели
              </Text>
              <Text
                style={[
                  styles.emptyText,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Курстар жана тапшырмалар менен иштөөнү төмөнкү менюдан баштаңыз.
              </Text>
            </AppCard>
          </>
        )}
        <AccountDeletionCard />
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cardLabel: { fontSize: 13, fontWeight: "600" },
  cardValue: { fontSize: 28, fontWeight: "800", marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "800" },
  emptyText: { marginTop: 8, lineHeight: 21 },
});
