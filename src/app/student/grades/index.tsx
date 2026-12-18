import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface GradeRow {
  id: string;
  score: number;
  max_score: number;
  comment: string | null;
  graded_at: string;
}

export default function StudentGradesScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    const profileId = profile.id;

    async function loadGrades() {
      const { data } = await supabase
        .from("grades")
        .select("id,score,max_score,comment,graded_at")
        .eq("student_id", profileId)
        .order("graded_at", { ascending: false });
      setGrades((data ?? []) as GradeRow[]);
      setLoading(false);
    }

    void loadGrades();
  }, [profile?.id]);

  const average = grades.length
    ? grades.reduce((sum, grade) => sum + Number(grade.score), 0) /
      grades.length
    : 0;

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title="Баалар"
          subtitle="Курс баалары жана комментарийлер"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          <>
            <AppCard>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Орточо баа
              </Text>
              <Text
                style={[
                  styles.average,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {average.toFixed(1)}
              </Text>
            </AppCard>
            {grades.length === 0 ? (
              <AppCard>
                <Text
                  style={[
                    styles.empty,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Баалар коюлган жок.
                </Text>
              </AppCard>
            ) : (
              grades.map((grade) => (
                <AppCard key={grade.id}>
                  <Text
                    style={[
                      styles.score,
                      { color: isDark ? "#F8FAFC" : "#0F172A" },
                    ]}
                  >
                    {Number(grade.score)} / {Number(grade.max_score)}
                  </Text>
                  {grade.comment ? (
                    <Text
                      style={[
                        styles.comment,
                        { color: isDark ? "#94A3B8" : "#64748B" },
                      ]}
                    >
                      {grade.comment}
                    </Text>
                  ) : null}
                </AppCard>
              ))
            )}
          </>
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700" },
  average: { marginTop: 6, fontSize: 32, fontWeight: "900" },
  empty: { textAlign: "center", paddingVertical: 24 },
  score: { fontSize: 20, fontWeight: "900" },
  comment: { marginTop: 8, lineHeight: 20 },
});
