import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { useAuth } from "@/features/authentication/AuthProvider";
import {
  deleteCourseLesson,
  ensureCourseLessonModule,
  getCourseLessonModules,
  getCourseLessons,
  getTeacherCourses,
  moveCourseLesson,
  saveCourseLesson,
} from "@/features/courses/services/course.service";
import type { Course, Lesson } from "@/features/courses/types/course.types";
import { normalizeYouTubeUrl } from "@/features/courses/utils/youtube";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

type ModuleOption = { id: string; title: string; sort_order: number };
type LessonForm = {
  title: string;
  description: string;
  youtubeUrl: string;
  duration: string;
};

const emptyForm: LessonForm = {
  title: "",
  description: "",
  youtubeUrl: "",
  duration: "0",
};

export default function TeacherLessonsManager({ courseId }: { courseId: string }) {
  const { profile } = useAuth();
  const teacherId = profile?.id;
  const dark = useColorScheme() === "dark";
  const textColor = dark ? "#F8FAFC" : "#0F172A";
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<ModuleOption[]>([]);
  const [moduleId, setModuleId] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!teacherId || !courseId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const teacherCourses = await getTeacherCourses(teacherId);
      const assignedCourse = teacherCourses.find((row) => row.id === courseId);
      if (!assignedCourse) {
        setCourse(null);
        setLessons([]);
        setModules([]);
        setError("Бул курс сизге бекитилген эмес.");
        return;
      }

      setCourse(assignedCourse);
      let [moduleRows, lessonRows] = await Promise.all([
        getCourseLessonModules(courseId),
        getCourseLessons(courseId),
      ]);
      if (moduleRows.length === 0) {
        await ensureCourseLessonModule(courseId);
        moduleRows = await getCourseLessonModules(courseId);
      }
      setModules(moduleRows as ModuleOption[]);
      setModuleId((current) =>
        moduleRows.some((row) => row.id === current)
          ? current
          : moduleRows[0]?.id ?? "",
      );
      setLessons(lessonRows);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Сабактар жүктөлгөн жок.");
    } finally {
      setLoading(false);
    }
  }, [courseId, teacherId]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function editLesson(lesson: Lesson) {
    setEditingId(lesson.id);
    setModuleId(lesson.module_id);
    setForm({
      title: lesson.title,
      description: lesson.description ?? "",
      youtubeUrl: lesson.youtube_url ?? "",
      duration: String(lesson.duration_minutes),
    });
  }

  async function submitLesson() {
    if (!courseId || !moduleId || !form.title.trim()) {
      setError("Сабактын модулун жана аталышын толтуруңуз.");
      return;
    }
    const duration = Number(form.duration);
    if (!Number.isInteger(duration) || duration < 0) {
      setError("Сабактын узактыгы 0 же андан чоң бүтүн сан болушу керек.");
      return;
    }
    const youtubeUrl = form.youtubeUrl.trim()
      ? normalizeYouTubeUrl(form.youtubeUrl)
      : null;
    if (form.youtubeUrl.trim() && !youtubeUrl) {
      setError("Жарактуу YouTube шилтемесин киргизиңиз.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const currentLesson = editingId
        ? lessons.find((row) => row.id === editingId)
        : undefined;
      await saveCourseLesson(
        {
          course_id: courseId,
          module_id: moduleId,
          title: form.title.trim(),
          description: form.description.trim() || null,
          content: currentLesson?.content ?? null,
          video_url: currentLesson?.video_url ?? null,
          youtube_url: youtubeUrl,
          duration_minutes: duration,
          is_free: currentLesson?.is_free ?? false,
        },
        editingId ?? undefined,
      );
      setNotice(editingId ? "Сабак жаңыртылды." : "Сабак кошулду.");
      resetForm();
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Сабак сакталган жок.");
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(lesson: Lesson) {
    Alert.alert("Сабакты өчүрүү", `«${lesson.title}» сабагы өчүрүлөт.`, [
      { text: "Жок", style: "cancel" },
      {
        text: "Өчүрүү",
        style: "destructive",
        onPress: () => {
          void deleteLesson(lesson);
        },
      },
    ]);
  }

  async function deleteLesson(lesson: Lesson) {
    setError("");
    try {
      await deleteCourseLesson(lesson.id);
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Сабак өчүрүлгөн жок.");
    }
  }

  async function reorder(lesson: Lesson, direction: -1 | 1) {
    setError("");
    try {
      await moveCourseLesson(lesson.id, direction);
      await load();
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : "Сабактын ирети өзгөргөн жок.");
    }
  }

  return (
    <AppScreen>
      <DashboardHeader
        title={course?.title ?? "Курстун сабактары"}
        subtitle="Өзүңүзгө бекитилген курстун сабактарын башкаруу"
      />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : !course ? (
        <AppCard><Text style={styles.error}>{error || "Курс табылган жок."}</Text></AppCard>
      ) : (
        <>
          <AppCard>
            <Text style={[styles.heading, { color: textColor }]}>
              {editingId ? "Сабакты түзөтүү" : "Жаңы сабак"}
            </Text>
            <View style={styles.wrap}>
              {modules.map((module) => (
                <Pressable
                  key={module.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: module.id === moduleId }}
                  onPress={() => setModuleId(module.id)}
                  style={[styles.chip, module.id === moduleId && styles.selected]}
                >
                  <Text style={{ color: module.id === moduleId ? "#FFFFFF" : textColor }}>
                    {module.title}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Сабактын аталышы"
              placeholder="Сабактын аталышы"
              placeholderTextColor="#94A3B8"
              value={form.title}
              onChangeText={(title) => setForm((current) => ({ ...current, title }))}
              style={[styles.input, { color: textColor }]}
            />
            <TextInput
              accessibilityLabel="Сүрөттөмө"
              placeholder="Кыскача сүрөттөмө"
              placeholderTextColor="#94A3B8"
              value={form.description}
              onChangeText={(description) => setForm((current) => ({ ...current, description }))}
              style={[styles.input, { color: textColor }]}
            />
            <TextInput
              accessibilityLabel="YouTube шилтемеси"
              placeholder="YouTube шилтемеси"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              keyboardType="url"
              value={form.youtubeUrl}
              onChangeText={(youtubeUrl) => setForm((current) => ({ ...current, youtubeUrl }))}
              style={[styles.input, { color: textColor }]}
            />
            <TextInput
              accessibilityLabel="Узактыгы мүнөт менен"
              placeholder="Узактыгы (мүнөт)"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              value={form.duration}
              onChangeText={(duration) => setForm((current) => ({ ...current, duration }))}
              style={[styles.input, { color: textColor }]}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              style={[styles.button, saving && styles.disabled]}
              onPress={() => void submitLesson()}
            >
              <Text style={styles.buttonText}>
                {saving ? "Сакталууда…" : editingId ? "Сактоо" : "Сабак кошуу"}
              </Text>
            </Pressable>
            {editingId ? (
              <Pressable style={styles.cancel} onPress={resetForm}>
                <Text style={{ color: textColor }}>Жокко чыгаруу</Text>
              </Pressable>
            ) : null}
          </AppCard>
          <Text style={[styles.heading, { color: textColor }]}>Сабактар</Text>
          {lessons.map((lesson, index) => (
            <AppCard key={lesson.id}>
              <Text style={[styles.lessonTitle, { color: textColor }]}>
                {index + 1}. {lesson.title}
              </Text>
              <Text style={styles.detail}>
                {lesson.duration_minutes} мүнөт
                {lesson.youtube_url ? " · YouTube" : ""}
              </Text>
              <View style={styles.row}>
                <Pressable
                  accessibilityLabel="Сабакты өйдө жылдыруу"
                  disabled={index === 0}
                  onPress={() => void reorder(lesson, -1)}
                  style={[styles.smallButton, index === 0 && styles.disabled]}
                >
                  <Text style={styles.buttonText}>↑</Text>
                </Pressable>
                <Pressable
                  accessibilityLabel="Сабакты ылдый жылдыруу"
                  disabled={index === lessons.length - 1}
                  onPress={() => void reorder(lesson, 1)}
                  style={[styles.smallButton, index === lessons.length - 1 && styles.disabled]}
                >
                  <Text style={styles.buttonText}>↓</Text>
                </Pressable>
                <Pressable style={styles.smallButton} onPress={() => editLesson(lesson)}>
                  <Text style={styles.buttonText}>Түзөтүү</Text>
                </Pressable>
                <Pressable style={[styles.smallButton, styles.danger]} onPress={() => confirmDelete(lesson)}>
                  <Text style={styles.buttonText}>Өчүрүү</Text>
                </Pressable>
              </View>
            </AppCard>
          ))}
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  heading: { marginBottom: 8, fontSize: 18, fontWeight: "900" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 16, backgroundColor: "#E2E8F0" },
  selected: { backgroundColor: "#2563EB" },
  input: { minHeight: 44, marginTop: 8, paddingHorizontal: 11, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 9 },
  button: { minHeight: 44, marginTop: 12, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: "#2563EB" },
  smallButton: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: "#2563EB" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  row: { flexDirection: "row", gap: 8, marginTop: 10 },
  lessonTitle: { fontSize: 16, fontWeight: "900" },
  detail: { marginTop: 5, color: "#64748B" },
  error: { marginTop: 8, color: "#DC2626" },
  notice: { marginTop: 8, color: "#15803D" },
  cancel: { alignItems: "center", padding: 10 },
  danger: { backgroundColor: "#DC2626" },
  disabled: { opacity: 0.45 },
});
