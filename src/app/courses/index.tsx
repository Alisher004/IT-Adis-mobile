import { Link } from "expo-router";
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
import { getPublishedCourses } from "@/features/courses/services/course.service";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function CoursesScreen() {
  const isDark = useColorScheme() === "dark";
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCourses(await getPublishedCourses());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Курстар жүктөлбөй калды",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  return (
    <AppScreen>
      <DashboardHeader title="Курстар" subtitle="IT-Adis окуу программалары" />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : error ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>
        </AppCard>
      ) : courses.length === 0 ? (
        <AppCard>
          <Text
            style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
          >
            Жарыяланган курс жок.
          </Text>
        </AppCard>
      ) : (
        <View style={styles.grid}>
          {courses.map((course) => (
            <AppCard key={course.id}>
              <Text style={[styles.level, { color: "#2563EB" }]}>
                {course.level}
              </Text>
              <Text
                style={[
                  styles.courseTitle,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {course.title}
              </Text>
              <Text
                numberOfLines={3}
                style={[
                  styles.description,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {course.short_description ??
                  course.description ??
                  "Курстун сүрөттөлүшү жок."}
              </Text>
              <View style={styles.metaRow}>
                <Text
                  style={[
                    styles.meta,
                    { color: isDark ? "#CBD5E1" : "#475569" },
                  ]}
                >
                  {course.duration_months} ай
                </Text>
                <Text
                  style={[
                    styles.price,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {Number(course.price).toLocaleString()} сом
                </Text>
              </View>
              <Link
                href={
                  {
                    pathname: "/courses/[courseId]",
                    params: { courseId: course.id },
                  } as never
                }
                asChild
              >
                <Pressable style={styles.button}>
                  <Text style={styles.buttonText}>Толук маалымат</Text>
                </Pressable>
              </Link>
            </AppCard>
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: { height: 240, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  level: { fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  courseTitle: { marginTop: 8, fontSize: 20, fontWeight: "900" },
  description: { minHeight: 63, marginTop: 8, lineHeight: 21 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
  },
  meta: { fontSize: 13, fontWeight: "700" },
  price: { fontSize: 15, fontWeight: "900" },
  button: {
    height: 44,
    marginTop: 16,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  empty: { textAlign: "center", paddingVertical: 24 },
  error: { color: "#DC2626", textAlign: "center" },
});
