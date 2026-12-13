import { useEffect, useState } from "react";
import * as DocumentPicker from "expo-document-picker";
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
  type AssignmentAttachment,
  getStudentAssignments,
  submitAssignment,
} from "@/features/courses/services/course.service";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

interface AssignmentRow {
  id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  courses?: { title: string };
}

export default function StudentAssignmentsScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<
    Record<string, AssignmentAttachment>
  >({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    getStudentAssignments(profile.id)
      .then((rows) => setAssignments(rows as AssignmentRow[]))
      .catch((loadError) =>
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Тапшырмалар жүктөлбөй калды",
        ),
      )
      .finally(() => setLoading(false));
  }, [profile?.id]);

  async function submit(id: string) {
    if (!profile?.id) return;
    setError(null);
    setSubmittingId(id);
    try {
      await submitAssignment(
        id,
        profile.id,
        answers[id] ?? "",
        attachments[id],
      );
      setAssignments((current) =>
        current.filter((assignment) => assignment.id !== id),
      );
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Жооп жиберилбей калды",
      );
    } finally {
      setSubmittingId(null);
    }
  }

  async function chooseAttachment(assignmentId: string) {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;

      const file = result.assets[0];
      if (file.size && file.size > 25 * 1024 * 1024) {
        setError("Файл 25 МБдан кичине болушу керек.");
        return;
      }
      setAttachments((current) => ({
        ...current,
        [assignmentId]: {
          uri: file.uri,
          name: file.name,
          mimeType: file.mimeType,
          size: file.size,
        },
      }));
    } catch (pickerError) {
      setError(
        pickerError instanceof Error
          ? pickerError.message
          : "Файл тандалбай калды.",
      );
    }
  }

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title="Үй тапшырмалары"
          subtitle="Тапшырмаларды жиберүү жана статус текшерүү"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : error ? (
          <AppCard>
            <Text style={styles.error}>{error}</Text>
          </AppCard>
        ) : assignments.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Активдүү тапшырма жок.
            </Text>
          </AppCard>
        ) : (
          assignments.map((assignment) => (
            <AppCard key={assignment.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {assignment.title}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                {assignment.description ?? "Сүрөттөлүш жок."}
              </Text>
              <TextInput
                value={answers[assignment.id] ?? ""}
                onChangeText={(value) =>
                  setAnswers((current) => ({
                    ...current,
                    [assignment.id]: value,
                  }))
                }
                placeholder="Жоопту жазыңыз"
                multiline
                style={[
                  styles.input,
                  {
                    color: isDark ? "#F8FAFC" : "#0F172A",
                    borderColor: isDark ? "#334155" : "#CBD5E1",
                  },
                ]}
              />
              <Pressable
                style={styles.attachmentButton}
                onPress={() => void chooseAttachment(assignment.id)}
                disabled={submittingId === assignment.id}
              >
                <Text style={styles.attachmentText}>
                  {attachments[assignment.id]?.name ??
                    "Файл тиркөө (PDF же сүрөт)"}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.button,
                  submittingId === assignment.id && styles.disabled,
                ]}
                onPress={() => void submit(assignment.id)}
                disabled={submittingId === assignment.id}
              >
                <Text style={styles.buttonText}>
                  {submittingId === assignment.id
                    ? "Жөнөтүлүүдө..."
                    : "Жоопту жиберүү"}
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
  input: {
    minHeight: 100,
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    textAlignVertical: "top",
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
    minHeight: 44,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#2563EB",
    borderRadius: 10,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  attachmentText: { color: "#2563EB", fontWeight: "700" },
  disabled: { opacity: 0.6 },
  error: { color: "#DC2626" },
});
