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
import {
  getAdminCoursePaymentRequests,
  reviewCoursePaymentRequest,
} from "@/features/courses/services/course.service";
import type { CoursePaymentRequest } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export default function AdminPaymentsScreen() {
  const isDark = useColorScheme() === "dark";
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [requests, setRequests] = useState<CoursePaymentRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [paymentResult, requestResult] = await Promise.all([
        supabase.from("payments").select("id,amount,currency,status,paid_at,created_at").order("created_at", { ascending: false }),
        getAdminCoursePaymentRequests(),
      ]);
      if (paymentResult.error) setError(paymentResult.error.message);
      else setPayments((paymentResult.data ?? []) as PaymentRow[]);
      setRequests(requestResult);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Өтүнмөлөр жүктөлгөн жок.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function decide(request: CoursePaymentRequest, decision: "approved" | "rejected") {
    setBusyId(request.id);
    setError(null);
    try {
      await reviewCoursePaymentRequest(request.id, decision, notes[request.id] ?? "");
      await load();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : "Өтүнмөнү жаңыртуу мүмкүн болгон жок.");
    } finally {
      setBusyId(null);
    }
  }

  const total = payments
    .filter((payment) => payment.status === "completed")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);
  const textColor = isDark ? "#F8FAFC" : "#0F172A";
  const mutedColor = isDark ? "#94A3B8" : "#64748B";

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader title="Төлөмдөр" subtitle="Төлөм өтүнмөлөрү жана транзакциялар" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View>
        ) : (
          <>
            <AppCard>
              <Text style={[styles.label, { color: mutedColor }]}>Жалпы киреше</Text>
              <Text style={[styles.total, { color: textColor }]}>{total.toLocaleString()} сом</Text>
            </AppCard>

            <Text style={[styles.sectionTitle, { color: textColor }]}>Төлөм өтүнмөлөрү ({requests.length})</Text>
            {requests.length === 0 ? (
              <AppCard><Text style={[styles.empty, { color: mutedColor }]}>Өтүнмөлөр жок.</Text></AppCard>
            ) : requests.map((request) => (
              <AppCard key={request.id}>
                <Text style={[styles.amount, { color: textColor }]}>{request.courses?.title ?? "Курс"}</Text>
                <Text style={[styles.detail, { color: mutedColor }]}>
                  {request.profiles ? `${request.profiles.first_name} ${request.profiles.last_name} · ${request.profiles.email}` : request.student_id}
                </Text>
                <Text style={[styles.detail, { color: mutedColor }]}>
                  {Number(request.amount).toLocaleString()} {request.currency} · {new Date(request.created_at).toLocaleString()}
                </Text>
                <Text style={[styles.status, { color: request.status === "pending" ? "#D97706" : request.status === "approved" ? "#16A34A" : "#DC2626" }]}>
                  {request.status === "pending" ? "Каралууда" : request.status === "approved" ? "Ырасталды (Төлөндү)" : "Четке кагылды"}
                </Text>
                {request.receipt_url ? (
                  <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(request.receipt_url!).catch(() => setError("Төлөм далилинин шилтемесин ачуу мүмкүн болгон жок."))}>
                    <Text style={styles.receiptLink}>Төлөм далилин ачуу</Text>
                  </Pressable>
                ) : <Text style={[styles.detail, { color: mutedColor }]}>Төлөм далили тиркелген эмес.</Text>}
                {request.admin_note ? <Text style={[styles.detail, { color: mutedColor }]}>Эскертүү: {request.admin_note}</Text> : null}
                {request.status === "pending" ? (
                  <>
                    <TextInput
                      accessibilityLabel="Четке кагуу себеби же админ эскертүүсү"
                      placeholder="Четке кагуу себеби (милдеттүү эмес)"
                      placeholderTextColor="#94A3B8"
                      value={notes[request.id] ?? ""}
                      onChangeText={(value) => setNotes((current) => ({ ...current, [request.id]: value }))}
                      multiline
                      style={[styles.input, { color: textColor }]}
                    />
                    <View style={styles.actions}>
                      <Pressable accessibilityRole="button" disabled={busyId === request.id} style={[styles.button, styles.approve, busyId === request.id && styles.disabled]} onPress={() => void decide(request, "approved")}>
                        <Text style={styles.buttonText}>{busyId === request.id ? "Сакталууда..." : "Ырасталды / Төлөндү"}</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" disabled={busyId === request.id} style={[styles.button, styles.reject, busyId === request.id && styles.disabled]} onPress={() => void decide(request, "rejected")}>
                        <Text style={styles.buttonText}>Четке кагуу</Text>
                      </Pressable>
                    </View>
                  </>
                ) : null}
              </AppCard>
            ))}

            <Text style={[styles.sectionTitle, { color: textColor }]}>Транзакциялар</Text>
            {payments.length === 0 ? (
              <AppCard><Text style={[styles.empty, { color: mutedColor }]}>Транзакциялар жок.</Text></AppCard>
            ) : payments.map((payment) => (
              <AppCard key={payment.id}>
                <Text style={[styles.amount, { color: textColor }]}>{Number(payment.amount).toLocaleString()} {payment.currency}</Text>
                <Text style={[styles.detail, { color: mutedColor }]}>{payment.status === "completed" ? "Ырасталды (Төлөндү)" : payment.status}</Text>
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
  label: { fontSize: 13, fontWeight: "700" },
  total: { marginTop: 6, fontSize: 30, fontWeight: "900" },
  empty: { textAlign: "center", paddingVertical: 24 },
  amount: { fontSize: 18, fontWeight: "900" },
  detail: { marginTop: 7, lineHeight: 20 },
  status: { marginTop: 8, fontWeight: "800" },
  sectionTitle: { marginTop: 22, marginBottom: 10, fontSize: 19, fontWeight: "900" },
  receiptLink: { color: "#2563EB", marginTop: 10, fontWeight: "800" },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 12, marginTop: 14 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 },
  button: { minHeight: 44, paddingHorizontal: 14, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  approve: { backgroundColor: "#16A34A" },
  reject: { backgroundColor: "#DC2626" },
  disabled: { opacity: 0.55 },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  error: { color: "#DC2626", marginBottom: 10 },
});
