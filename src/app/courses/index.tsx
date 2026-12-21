import { Image } from "expo-image";
import { router, Link } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
  getCourseCategories,
  getMyCoursePaymentRequests,
  getMyEnrollments,
  getPublishedCourses,
} from "@/features/courses/services/course.service";
import type {
  Course,
  CoursePaymentRequest,
  Enrollment,
} from "@/features/courses/types/course.types";
import { supabase } from "@/lib/supabase";

type CatalogStatus = "free" | "pending" | "locked" | "approved";

export default function CoursesScreen() {
  const { profile } = useAuth();
  const systemDark = useColorScheme() === "dark";
  const [dark, setDark] = useState(systemDark);
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [requests, setRequests] = useState<CoursePaymentRequest[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("Баары");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseRows, categoryRows] = await Promise.all([
        getPublishedCourses(),
        getCourseCategories(),
      ]);
      setCourses(courseRows);
      setCategories(categoryRows);

      if (profile?.role === "student") {
        const [enrollmentRows, requestRows] = await Promise.all([
          getMyEnrollments(profile.id),
          getMyCoursePaymentRequests(profile.id),
        ]);
        setEnrollments(enrollmentRows);
        setRequests(requestRows);
        const { count } = await supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", profile.id)
          .is("read_at", null);
        setUnreadCount(count ?? 0);
      } else {
        setEnrollments([]);
        setRequests([]);
        setUnreadCount(0);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Курстарды жүктөө мүмкүн болгон жок.");
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const visibleCourses = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return courses.filter((course) => {
      const matchesSearch = !query || [course.title, course.category, course.short_description, course.description]
        .some((value) => value?.toLocaleLowerCase().includes(query));
      const matchesCategory = selectedCategory === "Баары"
        || (selectedCategory === "Акысыз" ? Number(course.price) === 0 : course.category === selectedCategory);
      return matchesSearch && matchesCategory;
    });
  }, [courses, search, selectedCategory]);

  const colors = dark
    ? { page: "#0F172A", card: "#172554", text: "#F8FAFC", muted: "#94A3B8", border: "#334155", input: "#1E293B" }
    : { page: "#F8FAFC", card: "#FFFFFF", text: "#0F172A", muted: "#64748B", border: "#E2E8F0", input: "#FFFFFF" };

  function statusFor(course: Course): CatalogStatus {
    if (Number(course.price) === 0) return "free";
    if (enrollments.some((enrollment) => enrollment.course_id === course.id)) return "approved";
    const latestRequest = requests.find((request) => request.course_id === course.id);
    if (latestRequest?.status === "approved") return "approved";
    if (latestRequest?.status === "pending") return "pending";
    return "locked";
  }

  function openNotifications() {
    if (!profile) {
      router.push("/auth/login" as never);
      return;
    }
    if (profile.role === "student") router.push("/student/notifications" as never);
    else if (profile.role === "teacher") router.push("/teacher/notifications" as never);
    else router.push("/admin/payments" as never);
  }

  const categoryOptions = ["Баары", "Акысыз", ...categories.filter((item) => item !== "Акысыз")];

  return (
    <AppScreen>
      <View style={[styles.content, { backgroundColor: colors.page }]}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image source={require("@/assets/images/icon.png")} style={styles.logo} contentFit="cover" accessibilityLabel="IT-ADIS логотиби" />
            <View>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>IT-ADIS</Text>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Курстар</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Теманы өзгөртүү" onPress={() => setDark((value) => !value)} style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.icon, { color: colors.text }]}>{dark ? "☼" : "☾"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Эскертмелер" onPress={openNotifications} style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.bellIcon]}>🔔</Text>
              {unreadCount > 0 ? <View style={styles.notificationDot}><Text style={styles.notificationCount}>{unreadCount > 9 ? "9+" : unreadCount}</Text></View> : null}
            </Pressable>
          </View>
        </View>

        <View style={[styles.searchBox, { backgroundColor: colors.input, borderColor: colors.border }]}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Курс же багыт издөө..."
            placeholderTextColor="#94A3B8"
            accessibilityLabel="Курс же багыт издөө"
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search ? <Pressable accessibilityLabel="Издөөнү тазалоо" onPress={() => setSearch("")}><Text style={styles.clearSearch}>×</Text></Pressable> : null}
        </View>

        <FlatList
          horizontal
          data={categoryOptions}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          renderItem={({ item }) => {
            const active = selectedCategory === item;
            return (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => setSelectedCategory(item)} style={[styles.chip, active ? styles.chipActive : { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.chipText, { color: active ? "#FFFFFF" : colors.muted }]}>{item}</Text>
              </Pressable>
            );
          }}
        />

        {loading ? (
          <View style={styles.center}><ActivityIndicator size="large" color="#2563EB" /></View>
        ) : error ? (
          <AppCard style={{ backgroundColor: colors.card, borderColor: colors.border }}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>Кайра жүктөө</Text></Pressable></AppCard>
        ) : visibleCourses.length === 0 ? (
          <AppCard style={{ backgroundColor: colors.card, borderColor: colors.border }}><Text style={[styles.empty, { color: colors.muted }]}>{search || selectedCategory !== "Баары" ? "Бул издөө боюнча курс табылган жок." : "Азырынча активдүү курс жок."}</Text></AppCard>
        ) : (
          <View style={styles.list}>
            {visibleCourses.map((course) => {
              const status = statusFor(course);
              const latestRequest = requests.find((request) => request.course_id === course.id);
              const badge = status === "free" ? { label: "Акысыз", color: "#15803D", background: "#DCFCE7" }
                : status === "pending" ? { label: "Төлөм күтүүдө", color: "#C2410C", background: "#FFEDD5" }
                  : status === "approved" ? { label: "Ырасталды (Төлөндү)", color: "#1D4ED8", background: "#DBEAFE" }
                    : { label: "Кулпуланган", color: "#BE123C", background: "#FFE4E6" };
              const action = status === "free" ? "Көрүү →" : status === "pending" ? "Статус →" : status === "approved" ? "Окуу →" : "Жазылуу →";
              const lessonCount = course.lesson_count ?? course.lessons?.length ?? 0;
              return (
                <AppCard key={course.id} style={{ backgroundColor: colors.card, borderColor: colors.border }}>
                  <View style={styles.imageFrame}>
                    {course.thumbnail_url ? (
                      <Image source={{ uri: course.thumbnail_url }} style={styles.courseImage} contentFit="cover" transition={180} accessibilityLabel={`${course.title} курсу`} />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Image source={require("@/assets/images/icon.png")} style={styles.placeholderLogo} contentFit="contain" />
                        <Text style={styles.placeholderText}>{course.category || "IT-ADIS"}</Text>
                      </View>
                    )}
                    <View style={[styles.badge, { backgroundColor: badge.background }]}><Text style={[styles.badgeText, { color: badge.color }]}>{badge.label}</Text></View>
                    <View style={styles.lessonCount}><Text style={styles.lessonCountText}>{lessonCount > 0 ? `${lessonCount} сабак` : "Сабактар"}</Text></View>
                  </View>
                  <View style={styles.cardHeading}>
                    <Text style={[styles.courseTitle, { color: colors.text }]} numberOfLines={2}>{course.title}</Text>
                    <Text style={[styles.meta, { color: colors.muted }]} numberOfLines={1}>
                      Мугалим: {course.teacher ? `${course.teacher.first_name} ${course.teacher.last_name}` : "Бекитиле элек"} • {course.level}
                    </Text>
                  </View>
                  <View style={styles.cardFooter}>
                    <View style={styles.priceBlock}>
                      {status === "free" ? (
                        <Text style={styles.freeHint}>Дароо ачылат</Text>
                      ) : (
                        <Text style={[styles.price, { color: status === "pending" ? "#C2410C" : colors.text }]}>
                          {Number(course.price).toLocaleString("ru-RU")} сом
                        </Text>
                      )}
                      {status === "pending" && latestRequest?.admin_note ? <Text numberOfLines={1} style={styles.adminNote}>Эскертүү: {latestRequest.admin_note}</Text> : null}
                    </View>
                    {status === "approved" && profile?.role === "student" ? (
                      <Pressable accessibilityRole="button" style={styles.actionButton} onPress={() => router.push({ pathname: "/student/courses/[courseId]", params: { courseId: course.id } } as never)}>
                        <Text style={styles.actionText}>{action}</Text>
                      </Pressable>
                    ) : (
                      <Link href={{ pathname: "/courses/[courseId]", params: { courseId: course.id } } as never} asChild>
                        <Pressable accessibilityRole="button" style={styles.actionButton}><Text style={styles.actionText}>{action}</Text></Pressable>
                      </Link>
                    )}
                  </View>
                </AppCard>
              );
            })}
          </View>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 18, paddingBottom: 28, borderRadius: 18 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { flexDirection: "row", alignItems: "center", gap: 11 },
  logo: { width: 42, height: 42, borderRadius: 13 },
  eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: "800" },
  headerTitle: { marginTop: 1, fontSize: 23, lineHeight: 28, fontWeight: "900" },
  headerActions: { flexDirection: "row", gap: 9 },
  iconButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 23, fontWeight: "800" },
  bellIcon: { fontSize: 18 },
  notificationDot: { position: "absolute", right: -4, top: -4, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: "#EF4444", alignItems: "center", justifyContent: "center" },
  notificationCount: { color: "#FFFFFF", fontSize: 9, fontWeight: "900" },
  searchBox: { minHeight: 50, flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 15, paddingHorizontal: 13 },
  searchIcon: { color: "#64748B", fontSize: 24, marginRight: 8 },
  searchInput: { flex: 1, minHeight: 48, fontSize: 15 },
  clearSearch: { color: "#64748B", fontSize: 25, paddingHorizontal: 5 },
  chips: { gap: 9, paddingVertical: 1 },
  chip: { minHeight: 38, justifyContent: "center", borderWidth: 1, borderRadius: 20, paddingHorizontal: 16 },
  chipActive: { backgroundColor: "#1E40AF", borderColor: "#1E40AF" },
  chipText: { fontSize: 13, fontWeight: "800" },
  center: { height: 220, alignItems: "center", justifyContent: "center" },
  list: { gap: 14 },
  imageFrame: { height: 172, overflow: "hidden", borderRadius: 17, backgroundColor: "#DBEAFE" },
  courseImage: { width: "100%", height: "100%" },
  imagePlaceholder: { flex: 1, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center", gap: 8 },
  placeholderLogo: { width: 58, height: 58, opacity: 0.92 },
  placeholderText: { color: "#1E40AF", fontSize: 13, fontWeight: "900" },
  badge: { position: "absolute", left: 11, top: 11, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16 },
  badgeText: { fontSize: 11, fontWeight: "900" },
  lessonCount: { position: "absolute", right: 11, top: 11, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: "rgba(15,23,42,0.76)" },
  lessonCountText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  cardHeading: { marginTop: 14 },
  courseTitle: { fontSize: 18, lineHeight: 23, fontWeight: "900" },
  meta: { marginTop: 6, fontSize: 12, lineHeight: 17 },
  cardFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 14 },
  priceBlock: { flex: 1 },
  freeHint: { color: "#15803D", fontSize: 13, fontWeight: "800" },
  price: { fontSize: 15, fontWeight: "900" },
  adminNote: { marginTop: 4, color: "#C2410C", fontSize: 11 },
  actionButton: { minHeight: 42, justifyContent: "center", paddingHorizontal: 14, borderRadius: 12, backgroundColor: "#EFF6FF" },
  actionText: { color: "#1D4ED8", fontWeight: "900", fontSize: 13 },
  empty: { paddingVertical: 18, textAlign: "center", lineHeight: 22 },
  error: { color: "#DC2626" },
  link: { color: "#2563EB", marginTop: 10, fontWeight: "800" },
});
