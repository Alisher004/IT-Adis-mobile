import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { getTeacherCourses } from "@/features/courses/services/course.service";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function TeacherCoursesScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setCourses(await getTeacherCourses(profile.id));
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <AppScreen>
        <DashboardHeader
          title="Менин курстарым"
          subtitle="Мугалимге байланышкан курстар"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : courses.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Сизге байланышкан курс жок.
            </Text>
          </AppCard>
        ) : (
          courses.map((course) => (
            <AppCard key={course.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {course.title}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {course.level} • {course.duration_months} ай • {course.status}
              </Text>
              <Pressable
                accessibilityRole="button"
                style={styles.manageButton}
                onPress={() => router.push({
                  pathname: "/teacher/courses/[courseId]/lessons",
                  params: { courseId: course.id },
                } as never)}
              >
                <Text style={styles.manageButtonText}>Сабактарды башкаруу</Text>
              </Pressable>
            </AppCard>
          ))
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", paddingVertical: 24 },
  title: { fontSize: 18, fontWeight: "900" },
  detail: { marginTop: 8 },
  manageButton: { minHeight: 42, marginTop: 12, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: "#2563EB" },
  manageButtonText: { color: "#FFFFFF", fontWeight: "800" },
});
