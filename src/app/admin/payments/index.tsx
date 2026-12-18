import { useCallback, useEffect, useState } from "react";
import * as Linking from "expo-linking";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { getAdminCoursePaymentRequests, reviewCoursePaymentRequest } from "@/features/courses/services/course.service";
import type { CoursePaymentRequest } from "@/features/courses/types/course.types";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/lib/supabase";

interface PaymentRow { id: string; amount: number; currency: string; status: string; paid_at: string | null; created_at: string }
export default function AdminPaymentsScreen() {
  const { t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [requests, setRequests] = useState<CoursePaymentRequest[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [paymentResult, requestResult] = await Promise.all([
        supabase.from("payments").select("id,amount,currency,status,paid_at,created_at").order("created_at", { ascending: false }),
        getAdminCoursePaymentRequests(),
      ]);
      if (paymentResult.error) setError(paymentResult.error.message); else setPayments((paymentResult.data ?? []) as PaymentRow[]);
      setRequests(requestResult);
    } catch (cause) { setError(cause instanceof Error ? cause.message : t.paymentLoadFailed); }
    finally { setLoading(false); }
  }, [t.paymentLoadFailed]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  async function decide(request: CoursePaymentRequest, decision: "approved" | "rejected") {
    setBusyId(request.id); setError(null);
    try { await reviewCoursePaymentRequest(request.id, decision, notes[request.id] ?? ""); await load(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : t.paymentUpdateFailed); }
    finally { setBusyId(null); }
  }
  const total = payments.filter((payment) => payment.status === "completed").reduce((sum, payment) => sum + Number(payment.amount), 0);
  const textColor = dark ? "#F8FAFC" : "#0F172A";
  const mutedColor = dark ? "#94A3B8" : "#64748B";
  const requestStatus = (status: CoursePaymentRequest["status"]) => status === "pending" ? t.pendingStatus : status === "approved" ? t.approvedPaidStatus : t.rejectedStatus;
  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.paymentScreenTitle} subtitle={t.paymentScreenSubtitle} />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : <>
      <AppCard><Text style={[styles.label, { color: mutedColor }]}>{t.totalRevenue}</Text><Text style={[styles.total, { color: textColor }]}>{total.toLocaleString()} сом</Text></AppCard>
      <Text style={[styles.sectionTitle, { color: textColor }]}>{t.paymentRequests} ({requests.length})</Text>
      {requests.length === 0 ? <AppCard><Text style={[styles.empty, { color: mutedColor }]}>{t.noRequests}</Text></AppCard> : requests.map((request) => <AppCard key={request.id}>
        <Text style={[styles.amount, { color: textColor }]}>{request.courses?.title ?? t.courseLabel}</Text>
        <Text style={[styles.detail, { color: mutedColor }]}>{request.profiles ? `${request.profiles.first_name} ${request.profiles.last_name} · ${request.profiles.email}` : request.student_id}</Text>
        <Text style={[styles.detail, { color: mutedColor }]}>{Number(request.amount).toLocaleString()} {request.currency} · {new Date(request.created_at).toLocaleString()}</Text>
        <Text style={[styles.status, { color: request.status === "pending" ? "#D97706" : request.status === "approved" ? "#16A34A" : "#DC2626" }]}>{requestStatus(request.status)}</Text>
        {request.receipt_url ? <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(request.receipt_url!).catch(() => setError(t.receiptOpenFailed))}><Text style={styles.receiptLink}>{t.openReceipt}</Text></Pressable> : <Text style={[styles.detail, { color: mutedColor }]}>{t.receiptUnavailable}</Text>}
        {request.admin_note ? <Text style={[styles.detail, { color: mutedColor }]}>{t.adminNote}: {request.admin_note}</Text> : null}
        {request.status === "pending" ? <>
          <TextInput accessibilityLabel={t.rejectionReasonLabel} placeholder={t.rejectionReasonPlaceholder} placeholderTextColor="#94A3B8" value={notes[request.id] ?? ""} onChangeText={(value) => setNotes((current) => ({ ...current, [request.id]: value }))} multiline style={[styles.input, { color: textColor }]} />
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" disabled={busyId === request.id} style={[styles.button, styles.approve, busyId === request.id && styles.disabled]} onPress={() => void decide(request, "approved")}><Text style={styles.buttonText}>{busyId === request.id ? t.saving : t.approvePayment}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={busyId === request.id} style={[styles.button, styles.reject, busyId === request.id && styles.disabled]} onPress={() => void decide(request, "rejected")}><Text style={styles.buttonText}>{t.rejectRequest}</Text></Pressable>
          </View>
        </> : null}
      </AppCard>)}
      <Text style={[styles.sectionTitle, { color: textColor }]}>{t.transactions}</Text>
      {payments.length === 0 ? <AppCard><Text style={[styles.empty, { color: mutedColor }]}>{t.noTransactions}</Text></AppCard> : payments.map((payment) => <AppCard key={payment.id}><Text style={[styles.amount, { color: textColor }]}>{Number(payment.amount).toLocaleString()} {payment.currency}</Text><Text style={[styles.detail, { color: mutedColor }]}>{payment.status === "completed" ? t.approvedPaidStatus : payment.status}</Text></AppCard>)}
    </>}
  </AppScreen></RoleGuard>;
}
const styles = StyleSheet.create({ loading: { height: 220, alignItems: "center", justifyContent: "center" }, label: { fontSize: 13, fontWeight: "700" }, total: { marginTop: 6, fontSize: 30, fontWeight: "900" }, empty: { textAlign: "center", paddingVertical: 24 }, amount: { fontSize: 18, fontWeight: "900" }, detail: { marginTop: 7, lineHeight: 20 }, status: { marginTop: 8, fontWeight: "800" }, sectionTitle: { marginTop: 22, marginBottom: 10, fontSize: 19, fontWeight: "900" }, receiptLink: { color: "#2563EB", marginTop: 10, fontWeight: "800" }, input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 12, marginTop: 14 }, actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 }, button: { minHeight: 44, paddingHorizontal: 14, borderRadius: 10, alignItems: "center", justifyContent: "center" }, approve: { backgroundColor: "#16A34A" }, reject: { backgroundColor: "#DC2626" }, disabled: { opacity: 0.55 }, buttonText: { color: "#FFFFFF", fontWeight: "800" }, error: { color: "#DC2626", marginBottom: 10 } });
