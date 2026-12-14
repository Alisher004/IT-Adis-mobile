import { router, useLocalSearchParams } from "expo-router";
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
import { useAuth } from "@/features/authentication/AuthProvider";
import {
  enrollInCourse,
  getCourseById,
} from "@/features/courses/services/course.service";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const { session, profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      setCourse(await getCourseById(courseId));
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Курс жүктөлбөй калды",
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function handleEnroll() {
    if (!session || !profile) {
      router.push("/auth/login" as never);
      return;
    }

    if (profile.role !== "student") {
      setError("Курска катталуу үчүн студент аккаунту керек.");
      return;
    }

    if (!courseId) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await enrollInCourse(courseId, profile.id);
      setSuccess("Курска ийгиликтүү катталдыңыз.");
    } catch (enrollError) {
      setError(
        enrollError instanceof Error
          ? enrollError.message
          : "Катталуу ишке ашкан жок",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppScreen>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : error && !course ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>
        </AppCard>
      ) : !course ? (
        <AppCard>
          <Text
            style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
          >
            Курс табылган жок.
          </Text>
        </AppCard>
      ) : (
        <>
          <DashboardHeader
            title={course.title}
            subtitle={`${course.level} • ${course.duration_months} ай`}
          />

          <AppCard>
            {course.teacher ? <View style={styles.teacherBox}>
              <Text style={[styles.metaLabel, { color: isDark ? "#94A3B8" : "#64748B" }]}>Мугалим</Text>
              <Text style={[styles.metaValue, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>{course.teacher.first_name} {course.teacher.last_name}</Text>
            </View> : null}
            <Text
              style={[
                styles.description,
                { color: isDark ? "#CBD5E1" : "#475569" },
              ]}
            >
              {course.description ?? "Курстун толук сүрөттөлүшү кошула элек."}
            </Text>

            <View style={styles.metaGrid}>
              <View>
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Баасы
                </Text>
                <Text
                  style={[
                    styles.metaValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {Number(course.price).toLocaleString()} сом
                </Text>
              </View>
              <View>
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Узактыгы
                </Text>
                <Text
                  style={[
                    styles.metaValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {course.duration_months} ай
                </Text>
              </View>
              <View>
                <Text
                  style={[
                    styles.metaLabel,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Деңгээли
                </Text>
                <Text
                  style={[
                    styles.metaValue,
                    { color: isDark ? "#F8FAFC" : "#0F172A" },
                  ]}
                >
                  {course.level}
                </Text>
              </View>
            </View>

            <Text style={[styles.lessonsTitle, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>Сабактар ({course.lessons?.length ?? 0})</Text>
            {course.lessons?.length ? [...course.lessons].sort((a, b) => a.sort_order - b.sort_order).map((lesson, index) => <View key={lesson.id} style={styles.lessonRow}>
              <Text style={[styles.lessonIndex, { color: isDark ? "#94A3B8" : "#64748B" }]}>{index + 1}.</Text>
              <View style={styles.lessonCopy}><Text style={[styles.lessonTitle, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>{lesson.title}</Text>{lesson.description ? <Text style={styles.lessonDescription}>{lesson.description}</Text> : null}</View>
              <Text style={styles.lessonDuration}>{lesson.duration_minutes} мүн</Text>
            </View>) : <Text style={styles.lessonDescription}>Сабактар азырынча кошула элек.</Text>}

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {success ? <Text style={styles.success}>{success}</Text> : null}

            <Pressable
              style={[styles.button, submitting && styles.buttonDisabled]}
              onPress={handleEnroll}
              disabled={submitting}
            >
              <Text style={styles.buttonText}>
                {submitting ? "Катталууда..." : "Курска катталуу"}
              </Text>
            </Pressable>
          </AppCard>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  center: { height: 240, alignItems: "center", justifyContent: "center" },
  description: { fontSize: 16, lineHeight: 25 },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 28, marginTop: 24 },
  metaLabel: { fontSize: 12, fontWeight: "700" },
  metaValue: { marginTop: 5, fontSize: 18, fontWeight: "900" },
  button: {
    height: 50,
    marginTop: 24,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  error: { color: "#DC2626", marginTop: 12 },
  success: { color: "#16A34A", marginTop: 12, fontWeight: "700" },
  teacherBox: { marginBottom: 16 },
  lessonsTitle: { marginTop: 24, marginBottom: 8, fontSize: 18, fontWeight: "900" },
  lessonRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#CBD5E1" },
  lessonIndex: { fontWeight: "800" }, lessonCopy: { flex: 1 }, lessonTitle: { fontWeight: "700" }, lessonDescription: { color: "#64748B", marginTop: 3, lineHeight: 19 }, lessonDuration: { color: "#64748B", fontSize: 12 },
  empty: { textAlign: "center", paddingVertical: 24 },
});
