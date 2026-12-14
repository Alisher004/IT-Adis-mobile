import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { getCourseCategories, getPublishedCourses } from "@/features/courses/services/course.service";
import type { Course } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function CoursesScreen() {
  const dark = useColorScheme() === "dark";
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const [items, tags] = await Promise.all([getPublishedCourses({ category, search, maxPrice: maxPrice ? Number(maxPrice) : undefined }), getCourseCategories()]); setCourses(items); setCategories(tags); }
    catch (e) { setError(e instanceof Error ? e.message : "Курстар жүктөлгөн жок"); }
    finally { setLoading(false); }
  }, [category, search, maxPrice]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const text = dark ? "#F8FAFC" : "#0F172A";
  return <AppScreen>
    <DashboardHeader title="Курстар" subtitle="Активдүү курстар каталогы" />
    <TextInput value={search} onChangeText={setSearch} placeholder="Курсту издөө" placeholderTextColor="#94A3B8" accessibilityLabel="Курсту издөө" style={[styles.input, { color: text }]} />
    <TextInput value={maxPrice} onChangeText={setMaxPrice} placeholder="Максималдуу баа (сом)" placeholderTextColor="#94A3B8" keyboardType="numeric" accessibilityLabel="Максималдуу баа" style={[styles.input, { color: text }]} />
    <FlatList horizontal data={["", ...categories]} keyExtractor={(item, index) => item || `all-${index}`} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: category === item }} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.selected]}><Text style={{ color: category === item ? "white" : text }}>{item || "Баары"}</Text></Pressable>} />
    {loading ? <View style={styles.center}><ActivityIndicator size="large" color="#2563EB" /></View> : error ? <AppCard><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>Кайра жүктөө</Text></Pressable></AppCard> : courses.length === 0 ? <AppCard><Text style={{ color: text }}>Шарттарга туура келген активдүү курс жок.</Text></AppCard> : <View style={styles.list}>{courses.map(course => <AppCard key={course.id}>
      <Text style={styles.level}>{course.category || course.level}</Text><Text style={[styles.title, { color: text }]}>{course.title}</Text><Text style={styles.description} numberOfLines={3}>{course.short_description || course.description || "Курс тууралуу маалымат жок."}</Text>
      <Text style={styles.teacher}>{course.teacher ? `Мугалим: ${course.teacher.first_name} ${course.teacher.last_name}` : "Мугалим бекитиле элек"}</Text>
      <View style={styles.row}><Text style={{ color: text }}>{course.duration_months} ай</Text><Text style={[styles.price, { color: text }]}>{Number(course.price).toLocaleString()} сом</Text></View>
      <Link href={{ pathname: "/courses/[courseId]", params: { courseId: course.id } } as never} asChild><Pressable accessibilityRole="button" style={styles.button}><Text style={styles.buttonText}>Толук маалымат</Text></Pressable></Link>
    </AppCard>)}</View>}
  </AppScreen>;
}

const styles = StyleSheet.create({ input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, marginBottom: 10 }, chips: { gap: 8, paddingVertical: 8 }, chip: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: "#64748B" }, selected: { backgroundColor: "#2563EB" }, center: { height: 220, alignItems: "center", justifyContent: "center" }, list: { gap: 12 }, level: { color: "#2563EB", fontSize: 12, fontWeight: "800", textTransform: "uppercase" }, title: { marginTop: 6, fontSize: 20, fontWeight: "900" }, description: { color: "#64748B", lineHeight: 21, marginTop: 7 }, teacher: { color: "#475569", marginTop: 10 }, row: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 }, price: { fontWeight: "900" }, button: { minHeight: 44, marginTop: 14, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" }, buttonText: { color: "white", fontWeight: "800" }, error: { color: "#DC2626" }, link: { color: "#2563EB", marginTop: 10 } });
