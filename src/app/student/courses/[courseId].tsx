import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
import {
  completeLesson,
  getCourseById,
  getCourseLessons,
  getCourseLessonTitles,
  getEnrollmentForCourse,
  getLessonProgress,
} from "@/features/courses/services/course.service";
import type { Lesson, LessonOutline } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function StudentCourseLessonsScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [lessons, setLessons] = useState<(Lesson | LessonOutline)[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const studentId = profile?.id;
    if (!courseId || !studentId) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    async function loadLessons(authenticatedStudentId: string) {
      setLoading(true);
      setAccessError(null);
      try {
        await getCourseById(courseId);
        const enrollment = await getEnrollmentForCourse(authenticatedStudentId, courseId);
        const hasEnrollment = Boolean(enrollment);
        setHasAccess(hasEnrollment);

        if (!hasEnrollment) {
          setLessons(await getCourseLessonTitles(courseId));
          setCompleted([]);
          return;
        }

        const [lessonRows, progressRows] = await Promise.all([
          getCourseLessons(courseId),
          getLessonProgress(authenticatedStudentId, courseId),
        ]);
        setLessons(lessonRows);
        setCompleted(
          (progressRows as { lesson_id: string; is_completed: boolean }[])
            .filter((row) => row.is_completed)
            .map((row) => row.lesson_id),
        );
      } catch (loadError) {
        setAccessError(loadError instanceof Error ? loadError.message : "Сабактарды жүктөө мүмкүн болгон жок.");
      } finally {
        setLoading(false);
      }
    }
    void loadLessons(studentId);
  }, [courseId, profile?.id]);

  async function complete(id: string) {
    if (!profile?.id) return;
    try {
      await completeLesson(profile.id, id);
      setCompleted((current) =>
        current.includes(id) ? current : [...current, id],
      );
    } catch (completionError) {
      setAccessError(completionError instanceof Error ? completionError.message : "Сабак аяктаган жок.");
    }
  }

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title="Сабактар"
          subtitle="Курс программасы жана окуу прогресси"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : accessError ? (
          <AppCard>
            <Text style={styles.detail}>{accessError}</Text>
            <Pressable style={styles.button} onPress={() => router.replace({ pathname: "/courses/[courseId]", params: { courseId } } as never)}>
              <Text style={styles.buttonText}>Курс барагына кайтуу</Text>
            </Pressable>
          </AppCard>
        ) : lessons.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Сабактар кошула элек.
            </Text>
          </AppCard>
        ) : (
          <>
            {!hasAccess ? (
              <AppCard>
                <Text style={styles.detail}>Сабактардын аталыштары гана көрүнөт. Толук маалымат жана видео үчүн курска катталыңыз.</Text>
                <Pressable style={styles.button} onPress={() => router.push({ pathname: "/courses/[courseId]", params: { courseId } } as never)}>
                  <Text style={styles.buttonText}>Курска өтүү</Text>
                </Pressable>
              </AppCard>
            ) : null}
            {lessons.map((lesson) => (
            <AppCard key={lesson.id}>
              <Pressable
                accessibilityRole={hasAccess ? "button" : undefined}
                disabled={!hasAccess}
                onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: lesson.id } } as never)}
              >
                <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {lesson.title}
              </Text>
              </Pressable>
              {hasAccess && "sort_order" in lesson ? (
                <>
                  <Text style={[styles.detail, { color: isDark ? "#94A3B8" : "#64748B" }]}>
                    {lesson.description ?? "Сабак сүрөттөлүшү жок."}
                  </Text>
                  <Text style={[styles.detail, { color: isDark ? "#94A3B8" : "#64748B" }]}>
                    {lesson.duration_minutes} мүнөт
                  </Text>
                  <Pressable
                    disabled={completed.includes(lesson.id)}
                    style={[
                      styles.button,
                      completed.includes(lesson.id) && styles.completed,
                    ]}
                    onPress={() => void complete(lesson.id)}
                  >
                    <Text style={styles.buttonText}>
                      {completed.includes(lesson.id) ? "Аяктады" : "Сабакты аяктоо"}
                    </Text>
                  </Pressable>
                </>
              ) : null}
            </AppCard>
            ))}
          </>
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", paddingVertical: 24 },
  title: { fontSize: 18, fontWeight: "900" },
  detail: { marginTop: 8, lineHeight: 20 },
  button: {
    height: 44,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  completed: { backgroundColor: "#16A34A" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
});
