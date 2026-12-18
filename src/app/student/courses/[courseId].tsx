import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
  getEnrollmentForCourse,
  getLessonProgress,
} from "@/features/courses/services/course.service";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

interface LessonRow {
  id: string;
  title: string;
  description: string | null;
  is_free: boolean;
  duration_minutes: number;
}

export default function StudentCourseLessonsScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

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
        const course = await getCourseById(courseId);
        if (course && Number(course.price) > 0) {
          const enrollment = await getEnrollmentForCourse(authenticatedStudentId, courseId);
          if (!enrollment) {
            setAccessError("Бул акы төлөнүүчү курстун сабактары төлөм ырасталгандан кийин ачылат.");
            Alert.alert("Сабактар жабык", "Бул курска enrollment жок. Адегенде курс барагынан төлөм өтүнмөсүн бериңиз.");
            setTimeout(() => router.replace({ pathname: "/courses/[courseId]", params: { courseId } } as never), 1800);
            return;
          }
        }
        const [lessonRows, progressRows] = await Promise.all([
          getCourseLessons(courseId),
          getLessonProgress(authenticatedStudentId, courseId),
        ]);
        setLessons(lessonRows as LessonRow[]);
        setCompleted(
          (progressRows as { lesson_id: string; is_completed: boolean }[])
            .filter((row) => row.is_completed)
            .map((row) => row.lesson_id),
        );
      } catch {
        setAccessError("Сабактарды жүктөө мүмкүн болгон жок.");
      } finally {
        setLoading(false);
      }
    }
    void loadLessons(studentId);
  }, [courseId, profile?.id]);

  async function complete(id: string) {
    if (!profile?.id) return;
    await completeLesson(profile.id, id);
    setCompleted((current) =>
      current.includes(id) ? current : [...current, id],
    );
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
          lessons.map((lesson) => (
            <AppCard key={lesson.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {lesson.title}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {lesson.description ?? "Сабак сүрөттөлүшү жок."}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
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
