import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { getAdminCourses, getTeachers, saveCourse } from "@/features/courses/services/course.service";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

type Teacher = { id: string; first_name: string; last_name: string; email: string };
const blank = { title: "", slug: "", description: "", category: "", price: "", duration: "1", teacher_id: "" };

function AdminCoursesContent() {
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState<Course["status"]>("active");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => { setLoading(true); try { const [items, instructors] = await Promise.all([getAdminCourses(), getTeachers()]); setCourses(items); setTeachers(instructors as Teacher[]); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Маалымат жүктөлгөн жок"); } finally { setLoading(false); } }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const field = (key: keyof typeof blank, value: string) => setForm(current => ({ ...current, [key]: value }));
  function edit(course: Course) { setEditing(course.id); setStatus(course.status === "published" ? "active" : course.status); setForm({ title: course.title, slug: course.slug, description: course.description ?? "", category: course.category ?? "", price: String(course.price), duration: String(course.duration_months), teacher_id: course.teacher_id ?? "" }); }
  function reset() { setForm(blank); setEditing(null); setStatus("active"); }
  async function submit() {
    setError(""); setNotice("");
    if (!form.title.trim() || !form.slug.trim() || !Number.isFinite(Number(form.price)) || Number(form.price) < 0 || !Number.isInteger(Number(form.duration)) || Number(form.duration) < 1) { setError("Аталыш, slug, жарактуу баа жана узактык киргизиңиз."); return; }
    setSaving(true);
    try { await saveCourse({ ...(editing ? { id: editing } : {}), title: form.title.trim(), slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"), description: form.description.trim() || null, short_description: form.description.trim().slice(0, 160) || null, category: form.category.trim() || null, price: Number(form.price), duration_months: Number(form.duration), teacher_id: form.teacher_id || null, status }); reset(); setNotice("Курс сакталды."); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Курс сакталган жок"); } finally { setSaving(false); }
  }
  async function setCourseStatus(course: Course, next: Course["status"]) { setError(""); try { await saveCourse({ id: course.id, title: course.title, slug: course.slug, price: Number(course.price), status: next }); await load(); } catch (e) { setError(e instanceof Error ? e.message : "Статус өзгөргөн жок"); } }
  return <AppScreen><DashboardHeader title="Курстарды башкаруу" subtitle="Курс түзүү, өзгөртүү жана мугалим бекитүү" />
    <AppCard><Text style={[styles.heading, { color }]}>{editing ? "Курсту түзөтүү" : "Жаңы курс"}</Text>
      <TextInput accessibilityLabel="Курстун аталышы" placeholder="Курстун аталышы" placeholderTextColor="#94A3B8" value={form.title} onChangeText={v => field("title", v)} style={[styles.input, { color }]} />
      <TextInput accessibilityLabel="Slug" placeholder="course-slug" placeholderTextColor="#94A3B8" autoCapitalize="none" value={form.slug} onChangeText={v => field("slug", v)} style={[styles.input, { color }]} />
      <TextInput accessibilityLabel="Сүрөттөмө" placeholder="Курстун толук сүрөттөмөсү" placeholderTextColor="#94A3B8" multiline value={form.description} onChangeText={v => field("description", v)} style={[styles.input, styles.multiline, { color }]} />
      <TextInput accessibilityLabel="Категория" placeholder="Категория (мисалы, Программалоо)" placeholderTextColor="#94A3B8" value={form.category} onChangeText={v => field("category", v)} style={[styles.input, { color }]} />
      <View style={styles.row}><TextInput accessibilityLabel="Баасы" placeholder="Баасы, сом" placeholderTextColor="#94A3B8" keyboardType="decimal-pad" value={form.price} onChangeText={v => field("price", v)} style={[styles.input, styles.half, { color }]} /><TextInput accessibilityLabel="Узактыгы" placeholder="Ай" placeholderTextColor="#94A3B8" keyboardType="number-pad" value={form.duration} onChangeText={v => field("duration", v)} style={[styles.input, styles.half, { color }]} /></View>
      <Text style={[styles.label, { color }]}>Мугалимди бекитүү</Text>
      <View style={styles.wrap}><Pressable accessibilityRole="button" accessibilityState={{ selected: !form.teacher_id }} onPress={() => field("teacher_id", "")} style={[styles.chip, !form.teacher_id && styles.selected]}><Text style={{ color: !form.teacher_id ? "white" : color }}>Бекитилбеген</Text></Pressable>{teachers.map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityState={{ selected: form.teacher_id === t.id }} onPress={() => field("teacher_id", t.id)} style={[styles.chip, form.teacher_id === t.id && styles.selected]}><Text style={{ color: form.teacher_id === t.id ? "white" : color }}>{t.first_name} {t.last_name}</Text></Pressable>)}</View>
      <Text style={[styles.label, { color }]}>Статус</Text><View style={styles.row}>{(["active", "draft", "archived"] as const).map(s => <Pressable key={s} accessibilityRole="button" accessibilityState={{ selected: status === s }} onPress={() => setStatus(s)} style={[styles.chip, status === s && styles.selected]}><Text style={{ color: status === s ? "white" : color }}>{s === "active" ? "Активдүү" : s === "draft" ? "Долбоор" : "Архив"}</Text></Pressable>)}</View>
      {error ? <Text style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable accessibilityRole="button" disabled={saving} style={[styles.button, saving && styles.disabled]} onPress={() => void submit()}><Text style={styles.buttonText}>{saving ? "Сакталууда…" : editing ? "Өзгөртүүлөрдү сактоо" : "Курс түзүү"}</Text></Pressable>{editing ? <Pressable style={styles.cancel} onPress={reset}><Text style={{ color }}>Жокко чыгаруу</Text></Pressable> : null}
    </AppCard>
    <Text style={[styles.heading, { color }]}>Бардык курстар</Text>
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : courses.map(course => <AppCard key={course.id}><Text style={[styles.courseTitle, { color }]}>{course.title}</Text><Text style={styles.detail}>{course.category || "Категория жок"} · {course.status} · {Number(course.price).toLocaleString()} сом · {course.teacher ? `${course.teacher.first_name} ${course.teacher.last_name}` : "Мугалим жок"}</Text><View style={styles.row}><Pressable accessibilityRole="button" style={styles.smallButton} onPress={() => edit(course)}><Text style={styles.buttonText}>Түзөтүү</Text></Pressable>{course.status !== "archived" ? <Pressable accessibilityRole="button" style={[styles.smallButton, styles.archive]} onPress={() => void setCourseStatus(course, "archived")}><Text style={styles.buttonText}>Архивдөө</Text></Pressable> : <Pressable accessibilityRole="button" style={styles.smallButton} onPress={() => void setCourseStatus(course, "active")}><Text style={styles.buttonText}>Активдештирүү</Text></Pressable>}</View></AppCard>)}
  </AppScreen>;
}

export default function AdminCoursesScreen() { return <RoleGuard allowedRoles={["admin"]}><AdminCoursesContent /></RoleGuard>; }
const styles = StyleSheet.create({ heading: { fontSize: 19, fontWeight: "900", marginBottom: 8 }, input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, marginTop: 8 }, multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" }, row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }, half: { flex: 1 }, label: { marginTop: 14, marginBottom: 6, fontWeight: "700" }, wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 }, chip: { borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9, backgroundColor: "#E2E8F0" }, selected: { backgroundColor: "#2563EB" }, button: { minHeight: 46, marginTop: 14, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" }, disabled: { opacity: 0.6 }, buttonText: { color: "white", fontWeight: "800" }, cancel: { alignItems: "center", padding: 10 }, error: { color: "#DC2626", marginTop: 8 }, notice: { color: "#16A34A", marginTop: 8 }, courseTitle: { fontSize: 17, fontWeight: "900" }, detail: { color: "#64748B", marginTop: 6 }, smallButton: { flex: 1, minHeight: 40, borderRadius: 8, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", marginTop: 8 }, archive: { backgroundColor: "#B91C1C" }, loading: { height: 150, alignItems: "center", justifyContent: "center" } });
