import { useEffect, useState } from "react";
import { Link } from "expo-router";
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
import { getMyCoursePaymentRequests, getMyEnrollments } from "@/features/courses/services/course.service";
import type { CoursePaymentRequest, Enrollment } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function StudentCoursesScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [requests, setRequests] = useState<CoursePaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    Promise.all([getMyEnrollments(profile.id), getMyCoursePaymentRequests(profile.id)])
      .then(([myEnrollments, myRequests]) => {
        setEnrollments(myEnrollments);
        setRequests(myRequests);
      })
      .catch(() => { setEnrollments([]); setRequests([]); })
      .finally(() => setLoading(false));
  }, [profile?.id]);

  const latestRequests = requests.filter(
    (request, index, allRequests) =>
      allRequests.findIndex((candidate) => candidate.course_id === request.course_id) === index,
  );

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title="Менин курстарым"
          subtitle="Активдүү жана аяктаган курстар"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : enrollments.length === 0 && requests.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Катталган курс жок.
            </Text>
          </AppCard>
        ) : (
          <>
          {enrollments.map((enrollment) => (
            <AppCard key={enrollment.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {enrollment.courses?.title ?? "Курс"}
              </Text>
              {latestRequests.some((request) => request.course_id === enrollment.course_id && request.status === "approved") ? (
                <Text style={styles.paidStatus}>Ырасталды (Төлөндү)</Text>
              ) : null}
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Прогресс: {Number(enrollment.progress_percent).toFixed(1)}% •
                Статус: {enrollment.status}
              </Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.max(0, Math.min(100, Number(enrollment.progress_percent)))}%`,
                    },
                  ]}
                />
              </View>
              <Link
                href={
                  {
                    pathname: "/student/courses/[courseId]",
                    params: { courseId: enrollment.course_id },
                  } as never
                }
                asChild
              >
                <Pressable style={styles.button}>
                  <Text style={styles.buttonText}>Сабактарды ачуу</Text>
                </Pressable>
              </Link>
            </AppCard>
          ))}
          {latestRequests.filter((request) => !enrollments.some((enrollment) => enrollment.course_id === request.course_id)).map((request) => (
            <AppCard key={request.id}>
              <Text style={[styles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>{request.courses?.title ?? "Курс"}</Text>
              <Text style={[styles.detail, { color: isDark ? "#94A3B8" : "#64748B" }]}>
                Өтүнмөнүн абалы: {request.status === "pending" ? "Каралууда" : request.status === "approved" ? "Ырасталды (Төлөндү)" : "Четке кагылды"}
              </Text>
              {request.status === "pending" ? <Text style={styles.requestMessage}>Администратор төлөмдү текшерип жатат. Жооп келгенде билдирүү аласыз.</Text> : null}
              {request.status === "rejected" ? <Text style={styles.requestMessage}>Өтүнмө четке кагылды.{request.admin_note ? ` Себеби: ${request.admin_note}` : " Курс барагынан кайра өтүнмө бере аласыз."}</Text> : null}
              {request.status === "approved" ? <Text style={styles.requestMessage}>Төлөм ырасталды. Сабактар жеткиликтүү.</Text> : null}
              <Link href={{ pathname: "/courses/[courseId]", params: { courseId: request.course_id } } as never} asChild>
                <Pressable style={styles.button}><Text style={styles.buttonText}>{request.status === "rejected" ? "Курс барагы / кайра өтүнмө" : "Курс барагын ачуу"}</Text></Pressable>
              </Link>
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
  detail: { marginTop: 8 },
  track: {
    height: 8,
    marginTop: 12,
    borderRadius: 4,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  fill: { height: 8, backgroundColor: "#2563EB" },
  button: {
    height: 44,
    marginTop: 12,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  requestMessage: { marginTop: 8, color: "#64748B", lineHeight: 20 },
  paidStatus: { marginTop: 6, color: "#16A34A", fontWeight: "800" },
});
