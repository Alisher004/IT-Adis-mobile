import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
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
  enrollInCourse,
  getCourseById,
  getCourseLessonTitles,
  getEnrollmentForCourse,
  getMyCoursePaymentRequest,
  submitCoursePaymentRequest,
} from "@/features/courses/services/course.service";
import type { Course, CoursePaymentRequest, LessonOutline } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function CourseDetailScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const { session, profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [course, setCourse] = useState<Course | null>(null);
  const [lessonTitles, setLessonTitles] = useState<LessonOutline[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [receiptUrl, setReceiptUrl] = useState("");
  const [paymentRequest, setPaymentRequest] = useState<CoursePaymentRequest | null>(null);
  const [enrolled, setEnrolled] = useState(false);

  const load = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    setError(null);
    try {
      const [courseData, lessonRows] = await Promise.all([
        getCourseById(courseId),
        getCourseLessonTitles(courseId),
      ]);
      setCourse(courseData);
      setLessonTitles(lessonRows);
      if (profile?.role === "student" && courseData) {
        const [requestData, enrollmentData] = await Promise.all([
          getMyCoursePaymentRequest(profile.id, courseId),
          getEnrollmentForCourse(profile.id, courseId),
        ]);
        setPaymentRequest(requestData);
        setEnrolled(Boolean(enrollmentData));
      } else {
        setPaymentRequest(null);
        setEnrolled(false);
      }
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Курс жүктөлбөй калды",
      );
    } finally {
      setLoading(false);
    }
  }, [courseId, profile]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function handleCourseAction() {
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
      if (Number(course?.price) > 0) {
        await submitCoursePaymentRequest(courseId, receiptUrl);
        await load();
        setSuccess("Өтүнмөңүз жөнөтүлдү. Администратор чечим чыгарганда билдирүү аласыз.");
      } else {
        await enrollInCourse(courseId, profile.id);
        setEnrolled(true);
        setSuccess("Курска ийгиликтүү катталдыңыз.");
      }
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

            <Text style={[styles.lessonsTitle, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>Сабактар ({lessonTitles.length})</Text>
            {lessonTitles.length ? lessonTitles.map((lesson, index) => {
              const canOpenLesson = profile?.role === "admin"
                || (profile?.role === "teacher" && profile.id === course.teacher_id)
                || (profile?.role === "student" && enrolled);
              return <Pressable key={lesson.id} accessibilityRole="button" disabled={!canOpenLesson} onPress={() => router.push({ pathname: "/lesson/[id]", params: { id: lesson.id } } as never)} style={[styles.lessonRow, !canOpenLesson && styles.lockedLesson]}>
              <Text style={[styles.lessonIndex, { color: isDark ? "#94A3B8" : "#64748B" }]}>{index + 1}.</Text>
              <View style={styles.lessonCopy}><Text style={[styles.lessonTitle, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>{lesson.title}</Text></View>
              <Text style={styles.lessonDuration}>{canOpenLesson ? "Ачуу" : "Кулпуланган"}</Text>
            </Pressable>;
            }) : <Text style={styles.lessonDescription}>Сабактар азырынча кошула элек.</Text>}

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {success ? <Text style={styles.success}>{success}</Text> : null}

            {profile?.role === "student" && enrolled ? (
              <View style={styles.statusBox}>
                <Text style={styles.success}>{paymentRequest?.status === "approved" ? "Ырасталды (Төлөндү)" : "Курска катталгансыз."}</Text>
                <Pressable style={styles.button} onPress={() => router.push({ pathname: "/student/courses/[courseId]", params: { courseId } } as never)}>
                  <Text style={styles.buttonText}>Сабактарды ачуу</Text>
                </Pressable>
              </View>
            ) : paymentRequest?.status === "pending" ? (
              <View style={styles.statusBox}>
                <Text style={styles.statusTitle}>Өтүнмө каралууда</Text>
                <Text style={styles.statusText}>Төлөм ырасталгандан кийин сабактар ачылат. Чечим тууралуу билдирүү аласыз.</Text>
              </View>
            ) : paymentRequest?.status === "approved" ? (
              <View style={styles.statusBox}>
                <Text style={styles.success}>Ырасталды (Төлөндү)</Text>
                <Pressable style={styles.button} onPress={() => router.push({ pathname: "/student/courses/[courseId]", params: { courseId } } as never)}>
                  <Text style={styles.buttonText}>Сабактарды ачуу</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {Number(course.price) > 0 && profile?.role === "student" ? (
                  <>
                    <Text style={styles.formLabel}>Төлөм чегинин шилтемеси (кааласаңыз)</Text>
                    <TextInput
                      accessibilityLabel="Төлөм чегинин шилтемеси"
                      autoCapitalize="none"
                      keyboardType="url"
                      placeholder="https://..."
                      placeholderTextColor="#94A3B8"
                      value={receiptUrl}
                      onChangeText={setReceiptUrl}
                      style={[styles.input, { color: isDark ? "#F8FAFC" : "#0F172A" }]}
                    />
                  </>
                ) : null}
                {paymentRequest?.status === "rejected" ? (
                  <View style={styles.statusBox}>
                    <Text style={styles.error}>Өтүнмө четке кагылды.</Text>
                    {paymentRequest.admin_note ? <Text style={styles.statusText}>Себеби: {paymentRequest.admin_note}</Text> : null}
                    <Text style={styles.statusText}>Кайра өтүнмө бере аласыз.</Text>
                  </View>
                ) : null}
                <Pressable
                  style={[styles.button, submitting && styles.buttonDisabled]}
                  onPress={() => void handleCourseAction()}
                  disabled={submitting || (!!profile && profile.role !== "student")}
                >
                  <Text style={styles.buttonText}>
                    {submitting ? "Жөнөтүлүүдө..." : Number(course.price) > 0 ? "Төлөм өтүнмөсүн берүү" : "Акысыз катталуу"}
                  </Text>
                </Pressable>
                {!profile ? <Text style={styles.statusText}>Өтүнмө берүү үчүн аккаунтка кириңиз.</Text> : null}
              </>
            )}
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
  statusBox: { marginTop: 18, padding: 14, borderRadius: 12, backgroundColor: "rgba(37,99,235,0.08)" },
  statusTitle: { color: "#2563EB", fontWeight: "800" },
  statusText: { color: "#64748B", marginTop: 6, lineHeight: 20 },
  formLabel: { color: "#64748B", marginTop: 20, marginBottom: 6, fontWeight: "700" },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12 },
  teacherBox: { marginBottom: 16 },
  lessonsTitle: { marginTop: 24, marginBottom: 8, fontSize: 18, fontWeight: "900" },
  lessonRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#CBD5E1" },
  lessonIndex: { fontWeight: "800" }, lessonCopy: { flex: 1 }, lessonTitle: { fontWeight: "700" }, lessonDescription: { color: "#64748B", marginTop: 3, lineHeight: 19 }, lessonDuration: { color: "#64748B", fontSize: 12 },
  lockedLesson: { opacity: 0.72 },
  empty: { textAlign: "center", paddingVertical: 24 },
});
