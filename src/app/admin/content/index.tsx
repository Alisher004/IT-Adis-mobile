import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, TextInput, useColorScheme, View } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import {
  getAdminCourses,
  moveCourseLesson,
} from "@/features/courses/services/course.service";
import { normalizeYouTubeUrl } from "@/features/courses/utils/youtube";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

type ModuleRow = { id: string; title: string; description: string | null; sort_order: number };
type LessonRow = { id: string; module_id: string; title: string; description: string | null; content: string | null; video_url: string | null; youtube_url: string | null; duration_minutes: number; sort_order: number; is_free: boolean };
const emptyLesson = { title: "", description: "", content: "", video_url: "", youtube_url: "", duration: "0", is_free: false };

function ContentEditor() {
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [lesson, setLesson] = useState(emptyLesson);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    getAdminCourses().then((rows) => { setCourses(rows); if (rows[0]) setCourseId(rows[0].id); })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Курстар жүктөлгөн жок."))
      .finally(() => setLoading(false));
  }, []);

  const loadContent = useCallback(async () => {
    if (!courseId) { setModules([]); setLessons([]); return; }
    const [moduleResult, lessonResult] = await Promise.all([
      supabase.from("course_modules").select("id,title,description,sort_order").eq("course_id", courseId).order("sort_order"),
      supabase.from("lessons").select("id,module_id,title,description,content,video_url,youtube_url,duration_minutes,sort_order,is_free").eq("course_id", courseId).order("sort_order").order("created_at").order("id"),
    ]);
    if (moduleResult.error) throw moduleResult.error;
    if (lessonResult.error) throw lessonResult.error;
    setModules((moduleResult.data ?? []) as ModuleRow[]);
    setLessons((lessonResult.data ?? []) as LessonRow[]);
    if (!moduleId && moduleResult.data?.[0]) setModuleId(moduleResult.data[0].id);
    else if (moduleId && !moduleResult.data?.some((row) => row.id === moduleId)) setModuleId(moduleResult.data?.[0]?.id ?? "");
  }, [courseId, moduleId]);

  useEffect(() => { void Promise.resolve().then(loadContent).catch((e: unknown) => setError(e instanceof Error ? e.message : "Материал жүктөлгөн жок.")); }, [loadContent]);

  async function addModule() {
    if (!courseId || !moduleTitle.trim()) return;
    const { data, error: insertError } = await supabase.from("course_modules").insert({ course_id: courseId, title: moduleTitle.trim(), sort_order: modules.length }).select("id").single();
    if (insertError) { setError(insertError.message); return; }
    setModuleTitle(""); setModuleId(data.id); await loadContent();
  }

  function editLesson(row: LessonRow) {
    setEditingId(row.id); setModuleId(row.module_id);
    setLesson({ title: row.title, description: row.description ?? "", content: row.content ?? "", video_url: row.video_url ?? "", youtube_url: row.youtube_url ?? "", duration: String(row.duration_minutes), is_free: row.is_free });
  }

  function resetLesson() { setEditingId(null); setLesson(emptyLesson); }

  function deleteCourse() {
    const course = courses.find((row) => row.id === courseId);
    if (!course) return;
    Alert.alert("Курсту толук өчүрүү", `«${course.title}» курсу, анын сабактары жана окуу жазуулары өчүрүлөт.`, [
      { text: "Жок", style: "cancel" },
      { text: "Өчүрүү", style: "destructive", onPress: () => { void (async () => {
        const { error: deleteError } = await supabase.from("courses").delete().eq("id", course.id);
        if (deleteError) setError(deleteError.message);
        else { setCourses((current) => current.filter((row) => row.id !== course.id)); setCourseId(""); setModules([]); setLessons([]); await loadContent(); }
      })(); } },
    ]);
  }

  async function saveLesson() {
    if (!courseId || !moduleId || !lesson.title.trim() || !Number.isFinite(Number(lesson.duration)) || Number(lesson.duration) < 0) {
      setError("Модулду, сабактын атын жана туура узактыгын толтуруңуз."); return;
    }
    const youtubeUrl = lesson.youtube_url.trim()
      ? normalizeYouTubeUrl(lesson.youtube_url)
      : null;
    if (lesson.youtube_url.trim() && !youtubeUrl) {
      setError("Жарактуу YouTube шилтемесин киргизиңиз.");
      return;
    }
    setError(""); setNotice(""); setSaving(true);
    try {
      const values = { course_id: courseId, module_id: moduleId, title: lesson.title.trim(), description: lesson.description.trim() || null, content: lesson.content.trim() || null, video_url: lesson.video_url.trim() || null, youtube_url: youtubeUrl, duration_minutes: Number(lesson.duration), is_free: lesson.is_free };
      const result = editingId ? await supabase.from("lessons").update(values).eq("id", editingId) : await supabase.from("lessons").insert({ ...values, sort_order: lessons.length });
      if (result.error) throw result.error;
      setNotice(editingId ? "Сабак өзгөртүлдү." : "Сабак кошулду."); resetLesson(); await loadContent();
    } catch (e) { setError(e instanceof Error ? e.message : "Сабак сакталган жок."); }
    finally { setSaving(false); }
  }

  function deleteLesson(row: LessonRow) {
    Alert.alert("Сабакты өчүрүү", `«${row.title}» сабагы өчүрүлөт.`, [
      { text: "Жок", style: "cancel" },
      { text: "Өчүрүү", style: "destructive", onPress: () => { void (async () => { const { error: deleteError } = await supabase.from("lessons").delete().eq("id", row.id); if (deleteError) setError(deleteError.message); else await loadContent(); })(); } },
    ]);
  }

  async function moveLesson(row: LessonRow, direction: -1 | 1) {
    setError("");
    try {
      await moveCourseLesson(row.id, direction);
      await loadContent();
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : "Сабактын ирети өзгөргөн жок.");
    }
  }

  function deleteModule(row: ModuleRow) {
    Alert.alert("Модулду өчүрүү", `«${row.title}» жана анын сабактары өчүрүлөт.`, [
      { text: "Жок", style: "cancel" },
      { text: "Өчүрүү", style: "destructive", onPress: () => { void (async () => { const { error: deleteError } = await supabase.from("course_modules").delete().eq("id", row.id); if (deleteError) setError(deleteError.message); else { if (moduleId === row.id) setModuleId(""); await loadContent(); } })(); } },
    ]);
  }

  return <AppScreen>
    <DashboardHeader title="Окуу контенти" subtitle="Курс модулдары, сабактар жана видео шилтемелер" />
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : courses.length === 0 ? <AppCard><Text style={{ color }}>Адегенде курс түзүңүз.</Text></AppCard> : <>
      <AppCard><Text style={[styles.heading, { color }]}>Курс тандоо</Text><View style={styles.wrap}>{courses.map((row) => <Pressable key={row.id} onPress={() => { setCourseId(row.id); setModuleId(""); resetLesson(); }} style={[styles.chip, row.id === courseId && styles.selected]}><Text style={{ color: row.id === courseId ? "#FFF" : color }}>{row.title}</Text></Pressable>)}</View><Pressable style={styles.deleteCourse} onPress={deleteCourse}><Text style={styles.deleteCourseText}>Тандалган курсту өчүрүү</Text></Pressable></AppCard>
      <AppCard><Text style={[styles.heading, { color }]}>Модулдар</Text><View style={styles.row}><TextInput value={moduleTitle} onChangeText={setModuleTitle} placeholder="Модулдун аталышы" style={[styles.input, { color, flex: 1 }]} /><Pressable style={styles.smallButton} onPress={() => void addModule()}><Text style={styles.buttonText}>Кошуу</Text></Pressable></View>
        {modules.map((row) => <View key={row.id} style={styles.moduleRow}><Pressable style={[styles.chip, moduleId === row.id && styles.selected]} onPress={() => setModuleId(row.id)}><Text style={{ color: moduleId === row.id ? "#FFF" : color }}>{row.title}</Text></Pressable><Pressable onPress={() => deleteModule(row)}><Text style={styles.deleteText}>Өчүрүү</Text></Pressable></View>)}
      </AppCard>
      <AppCard><Text style={[styles.heading, { color }]}>{editingId ? "Сабакты өзгөртүү" : "Сабак же видео кошуу"}</Text>
        <TextInput value={lesson.title} onChangeText={(v) => setLesson((s) => ({ ...s, title: v }))} placeholder="Сабактын аты" style={[styles.input, { color }]} />
        <TextInput value={lesson.description} onChangeText={(v) => setLesson((s) => ({ ...s, description: v }))} placeholder="Кыскача сүрөттөмө" style={[styles.input, { color }]} />
        <TextInput value={lesson.youtube_url} onChangeText={(v) => setLesson((s) => ({ ...s, youtube_url: v }))} placeholder="YouTube шилтемеси" autoCapitalize="none" keyboardType="url" style={[styles.input, { color }]} />
        <TextInput value={lesson.video_url} onChangeText={(v) => setLesson((s) => ({ ...s, video_url: v }))} placeholder="Кошумча видео URL (legacy)" autoCapitalize="none" keyboardType="url" style={[styles.input, { color }]} />
        <TextInput value={lesson.content} onChangeText={(v) => setLesson((s) => ({ ...s, content: v }))} placeholder="Тексттик материал" multiline style={[styles.input, styles.textarea, { color }]} />
        <TextInput value={lesson.duration} onChangeText={(v) => setLesson((s) => ({ ...s, duration: v }))} placeholder="Мүнөт" keyboardType="number-pad" style={[styles.input, { color }]} />
        <View style={styles.switchRow}><Text style={{ color }}>Акысыз сабак</Text><Switch value={lesson.is_free} onValueChange={(v) => setLesson((s) => ({ ...s, is_free: v }))} /></View>
        {error ? <Text style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <View style={styles.row}><Pressable disabled={saving} style={[styles.smallButton, saving && styles.disabled]} onPress={() => void saveLesson()}><Text style={styles.buttonText}>{saving ? "Сакталууда…" : editingId ? "Өзгөртүүнү сактоо" : "Сабак кошуу"}</Text></Pressable>{editingId ? <Pressable style={styles.cancel} onPress={resetLesson}><Text style={{ color }}>Жокко чыгаруу</Text></Pressable> : null}</View>
      </AppCard>
      <Text style={[styles.heading, { color }]}>Сабактар</Text>
      {lessons.map((row, index) => <AppCard key={row.id}><Text style={[styles.lessonTitle, { color }]}>{row.title}</Text><Text style={styles.detail}>{modules.find((m) => m.id === row.module_id)?.title ?? "Модулсуз"} · {row.duration_minutes} мүн · {row.is_free ? "Акысыз" : "Курс материалы"} · #{index + 1}</Text>{row.youtube_url ? <Text numberOfLines={1} style={styles.detail}>{row.youtube_url}</Text> : row.video_url ? <Text numberOfLines={1} style={styles.detail}>{row.video_url}</Text> : null}<View style={styles.row}><Pressable accessibilityLabel="Сабакты өйдө жылдыруу" disabled={index === 0} style={[styles.smallButton, index === 0 && styles.disabled]} onPress={() => void moveLesson(row, -1)}><Text style={styles.buttonText}>↑</Text></Pressable><Pressable accessibilityLabel="Сабакты ылдый жылдыруу" disabled={index === lessons.length - 1} style={[styles.smallButton, index === lessons.length - 1 && styles.disabled]} onPress={() => void moveLesson(row, 1)}><Text style={styles.buttonText}>↓</Text></Pressable><Pressable style={styles.smallButton} onPress={() => editLesson(row)}><Text style={styles.buttonText}>Түзөтүү</Text></Pressable><Pressable style={[styles.smallButton, styles.danger]} onPress={() => deleteLesson(row)}><Text style={styles.buttonText}>Өчүрүү</Text></Pressable></View></AppCard>)}
    </>}
  </AppScreen>;
}

export default function AdminContentScreen() { return <RoleGuard allowedRoles={["admin"]}><ContentEditor /></RoleGuard>; }

const styles = StyleSheet.create({
  deleteCourse: { minHeight: 40, alignSelf: "flex-start", marginTop: 12, paddingHorizontal: 12, justifyContent: "center", borderRadius: 9, backgroundColor: "#FEE2E2" }, deleteCourseText: { color: "#B91C1C", fontWeight: "800" },
  heading: { fontSize: 18, fontWeight: "900", marginBottom: 8 }, wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }, chip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 16, backgroundColor: "#E2E8F0" }, selected: { backgroundColor: "#2563EB" }, input: { minHeight: 44, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 9, paddingHorizontal: 11, marginTop: 8 }, textarea: { minHeight: 100, textAlignVertical: "top", paddingTop: 10 }, smallButton: { minHeight: 40, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: "#2563EB", paddingHorizontal: 10 }, buttonText: { color: "#FFF", fontWeight: "800" }, moduleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }, deleteText: { color: "#DC2626", fontWeight: "700", padding: 10 }, switchRow: { marginTop: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, lessonTitle: { fontSize: 16, fontWeight: "900" }, detail: { color: "#64748B", marginTop: 5 }, cancel: { padding: 10 }, danger: { backgroundColor: "#DC2626" }, disabled: { opacity: 0.6 }, error: { color: "#DC2626", marginTop: 8 }, notice: { color: "#15803D", marginTop: 8 }, loading: { minHeight: 180, alignItems: "center", justifyContent: "center" },
});
