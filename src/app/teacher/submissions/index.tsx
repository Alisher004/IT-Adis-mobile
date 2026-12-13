import { useCallback, useEffect, useState } from "react";
import * as Linking from "expo-linking";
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
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import {
  getAssignmentAttachmentUrl,
  getTeacherSubmissions,
  reviewSubmission,
} from "@/features/courses/services/course.service";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

interface SubmissionRow {
  id: string;
  answer_text: string | null;
  file_url: string | null;
  status: string;
  submitted_at: string;
  assignments?: { title?: string; courses?: { title?: string } };
}

export default function TeacherSubmissionsScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeValues, setGradeValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setSubmissions(
        (await getTeacherSubmissions(profile.id)) as SubmissionRow[],
      );
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function review(id: string) {
    try {
      const grade = gradeValues[id] ? Number(gradeValues[id]) : undefined;
      await reviewSubmission(id, "reviewed", grade);
      setErrors((current) => ({ ...current, [id]: "" }));
      await load();
    } catch (error) {
      setErrors((current) => ({
        ...current,
        [id]: error instanceof Error ? error.message : "Баа коюлбады",
      }));
    }
  }

  async function openAttachment(id: string, path: string) {
    try {
      const url = await getAssignmentAttachmentUrl(path);
      await Linking.openURL(url);
    } catch (error) {
      setErrors((current) => ({
        ...current,
        [id]: error instanceof Error ? error.message : "Файл ачылбай калды",
      }));
    }
  }

  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <AppScreen>
        <DashboardHeader
          title="Тапшырмалар"
          subtitle="Студент жоопторун текшерүү"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : submissions.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Жооптор жок.
            </Text>
          </AppCard>
        ) : (
          submissions.map((submission) => (
            <AppCard key={submission.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {submission.assignments?.title ?? "Тапшырма"}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {submission.answer_text || "Текст жооп жок"}
              </Text>
              {submission.file_url ? (
                <Pressable
                  style={styles.attachmentButton}
                  onPress={() =>
                    void openAttachment(submission.id, submission.file_url!)
                  }
                >
                  <Text style={styles.buttonText}>Тиркелген файлды ачуу</Text>
                </Pressable>
              ) : null}
              <Text
                style={[
                  styles.status,
                  { color: isDark ? "#CBD5E1" : "#475569" },
                ]}
              >
                Статус: {submission.status}
              </Text>
              <TextInput
                value={gradeValues[submission.id] ?? ""}
                onChangeText={(value) =>
                  setGradeValues((current) => ({
                    ...current,
                    [submission.id]: value,
                  }))
                }
                placeholder="Баа"
                keyboardType="numeric"
                style={[
                  styles.input,
                  {
                    color: isDark ? "#F8FAFC" : "#0F172A",
                    borderColor: isDark ? "#334155" : "#CBD5E1",
                  },
                ]}
              />
              {errors[submission.id] ? (
                <Text style={styles.error}>{errors[submission.id]}</Text>
              ) : null}
              <Pressable
                style={styles.button}
                onPress={() => void review(submission.id)}
              >
                <Text style={styles.buttonText}>Текшерилди деп сактоо</Text>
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
  detail: { marginTop: 8, lineHeight: 21 },
  status: { marginTop: 8, fontWeight: "700" },
  input: {
    height: 46,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  button: {
    height: 46,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  attachmentButton: {
    height: 42,
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: "#475569",
    alignItems: "center",
    justifyContent: "center",
  },
  error: { color: "#DC2626", marginTop: 8 },
});
