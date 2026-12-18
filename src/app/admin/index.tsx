import { useCallback, useEffect, useState } from "react";
import { Appearance, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { useLanguage } from "@/i18n/LanguageContext";
import { getAdminAnalytics, getAdminOverviewStats } from "@/features/analytics/services/analytics.service";
import type { AdminAnalytics } from "@/features/analytics/types/analytics.types";
import type { AdminOverviewStats } from "@/features/analytics/services/analytics.service";
import { supabase } from "@/lib/supabase";

type RecentStudent = { id: string; first_name: string; last_name: string; created_at: string; is_active: boolean };
type AuditEntry = { id: string; action: string; entity: string; created_at: string };

export default function AdminDashboard() {
  const { profile } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [students, setStudents] = useState<RecentStudent[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [monthlyAmount, setMonthlyAmount] = useState(0);
  const load = useCallback(async () => {
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const results = await Promise.all([
      getAdminOverviewStats(), getAdminAnalytics({ monthCount: 6, courseId: null }),
      supabase.from("profiles").select("id,first_name,last_name,created_at,is_active").eq("role", "student").order("created_at", { ascending: false }).limit(4),
      supabase.from("audit_logs").select("id,action,entity,created_at").order("created_at", { ascending: false }).limit(3),
      supabase.from("course_payment_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("payments").select("amount").eq("status", "completed").gte("paid_at", monthStart.toISOString()),
    ]);
    setOverview(results[0]); setAnalytics(results[1]); setStudents((results[2].data ?? []) as RecentStudent[]); setAudit((results[3].data ?? []) as AuditEntry[]);
    setPendingPayments(results[4].count ?? 0); setMonthlyAmount((results[5].data ?? []).reduce((sum, row) => sum + Number(row.amount || 0), 0));
  }, []);
  useEffect(() => { void Promise.resolve().then(() => load().catch(() => undefined)); }, [load]);

  const c = { bg: dark ? "#0F172A" : "#F5F7FA", card: dark ? "#1E293B" : "#FFFFFF", text: dark ? "#F8FAFC" : "#111827", muted: dark ? "#94A3B8" : "#6B7280", border: dark ? "#334155" : "#E5E7EB" };
  const displayName = `${profile?.first_name ?? ""} ${profile?.last_name ?? ""}`.trim() || t.admin;
  const cards = [
    ["🎓", t.students, overview?.students ?? 0, `${t.thisMonth}: ${analytics?.summary.active_students ?? 0}`],
    ["👤", t.teachers, overview?.teachers ?? 0, `${analytics?.summary.total_teachers ?? 0} ${t.active}`],
    ["📚", t.totalCourses, overview?.activeCourses ?? 0, `${t.active}: ${overview?.activeCourses ?? 0}`],
    ["📨", t.newRequests, overview?.newApplications ?? 0, `${t.pendingPayments}: ${overview?.newApplications ?? 0}`],
  ] as const;
  const quick = [["＋", t.newCourse, "/admin/courses"], ["₸", `${t.payments} (${pendingPayments})`, "/admin/payments"], ["✎", t.addNews, "/admin/news"], ["✉", t.support, "/admin/support"]] as const;
  const barValues = (analytics?.monthly_revenue_chart ?? []).slice(-6);
  const maxRevenue = Math.max(1, ...barValues.map((item) => Number(item.revenue)));

  return <RoleGuard allowedRoles={["admin"]}><SafeAreaView style={[s.safe, { backgroundColor: c.bg }]}><ScrollView contentContainerStyle={s.page}>
    <View style={s.header}><View style={s.brand}><Text style={s.logo}>IT-ADIS</Text><Text style={[s.caption, { color: c.muted }]}>{t.admin}</Text><Text style={[s.name, { color: c.text }]}>{displayName}</Text></View><View style={s.headerActions}>
      <Pressable onPress={() => setLanguage(language === "ky" ? "ru" : "ky")} style={[s.pill, { borderColor: c.border }]}><Text style={{ color: c.text }}>{language === "ky" ? "КЫР" : "РУС"}</Text></Pressable>
      <Pressable onPress={() => Appearance.setColorScheme(dark ? "light" : "dark")} style={[s.pill, { borderColor: c.border }]}><Text style={{ color: c.text }}>{dark ? "☀" : "☾"}</Text></Pressable>
      <Pressable onPress={() => router.push("/admin/audit" as never)} style={[s.pill, { borderColor: c.border }]}><Text style={{ color: c.text }}>☰</Text></Pressable>
    </View></View>
    <View style={s.grid}>{cards.map(([icon, label, value, detail]) => <View key={label} style={[s.stat, { backgroundColor: c.card, borderColor: c.border }]}><Text style={s.icon}>{icon}</Text><Text style={[s.statLabel, { color: c.muted }]}>{label}</Text><Text style={[s.value, { color: c.text }]}>{value}</Text><Text style={s.green}>{detail}</Text></View>)}</View>
    <View style={s.banner}><View style={{ flex: 1 }}><Text style={s.bannerTitle}>{t.monthlyPayments}</Text><Text style={s.amount}>{monthlyAmount.toLocaleString()} сом</Text><Text style={s.bannerSub}>{t.awaiting}: {pendingPayments} {t.paymentUnit}</Text></View><Pressable style={s.check} onPress={() => router.push("/admin/payments" as never)}><Text style={s.checkText}>{t.check}</Text></Pressable></View>
    <View style={[s.panel, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.sectionHead}><View><Text style={[s.sectionTitle, { color: c.text }]}>{t.dynamics}</Text><Text style={{ color: c.muted }}>{t.period}</Text></View><Pressable onPress={() => router.push("/admin/payments" as never)}><Text style={s.link}>{t.full}</Text></Pressable></View><View style={s.chart}>{barValues.map((item, i) => <View key={`${item.month}-${i}`} style={s.barCol}><Text style={{ color: c.muted, fontSize: 10 }}>{item.revenue ? Math.round(item.revenue / 1000) : ""}</Text><View style={[s.bar, { height: Math.max(8, Number(item.revenue) / maxRevenue * 112), backgroundColor: i === barValues.length - 1 ? "#10B981" : ["#93C5FD", "#60A5FA", "#3B82F6", "#2563EB", "#1D4ED8"][i % 5] }]} /><Text numberOfLines={1} style={{ color: c.muted, fontSize: 10 }}>{item.month.slice(-2)}</Text></View>)}</View></View>
    <Text style={[s.sectionTitle, { color: c.text }]}>{t.quick}</Text><View style={s.grid}>{quick.map(([icon, label, path]) => <Pressable key={path} onPress={() => router.push(path as never)} style={[s.quick, { backgroundColor: c.card, borderColor: c.border }]}><Text style={s.quickIcon}>{icon}</Text><Text style={[s.quickText, { color: c.text }]}>{label}</Text></Pressable>)}</View>
    <View style={[s.panel, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.sectionHead}><Text style={[s.sectionTitle, { color: c.text }]}>{t.latestStudents}</Text><Pressable onPress={() => router.push("/admin/users" as never)}><Text style={s.link}>{t.all}</Text></Pressable></View>{students.map((student) => <View key={student.id} style={[s.listRow, { borderColor: c.border }]}><View style={s.avatar}><Text style={s.avatarText}>{`${student.first_name?.[0] ?? "?"}${student.last_name?.[0] ?? ""}`}</Text></View><View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: "700" }}>{student.first_name} {student.last_name}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{new Date(student.created_at).toLocaleDateString()}</Text></View><Text style={[s.badge, { color: student.is_active ? "#059669" : "#D97706", backgroundColor: student.is_active ? "#D1FAE5" : "#FEF3C7" }]}>{student.is_active ? t.active : t.awaiting}</Text></View>)}</View>
    <View style={[s.panel, { backgroundColor: c.card, borderColor: c.border }]}><View style={s.sectionHead}><Text style={[s.sectionTitle, { color: c.text }]}>{t.latestActions}</Text><Pressable onPress={() => router.push("/admin/audit" as never)}><Text style={s.link}>{t.audit}</Text></Pressable></View>{audit.map((row) => <View key={row.id} style={[s.auditRow, { borderColor: c.border }]}><Text style={s.auditIcon}>◷</Text><View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: "700" }}>{row.action}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{row.entity}</Text></View><Text style={{ color: c.muted, fontSize: 11 }}>{new Date(row.created_at).toLocaleDateString()}</Text></View>)}</View>
  </ScrollView></SafeAreaView></RoleGuard>;
}

const s = StyleSheet.create({ safe: { flex: 1 }, page: { width: "100%", maxWidth: 1050, alignSelf: "center", padding: 18, paddingBottom: 40, gap: 16 }, header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }, brand: { flex: 1 }, logo: { color: "#0B4F9F", fontWeight: "900", fontSize: 19 }, caption: { fontSize: 12 }, name: { fontWeight: "800", fontSize: 16 }, headerActions: { flexDirection: "row", gap: 6 }, pill: { borderWidth: 1, borderRadius: 20, minWidth: 40, height: 38, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, stat: { width: "48%", flexGrow: 1, minWidth: 145, borderWidth: 1, borderRadius: 16, padding: 14, gap: 5 }, icon: { fontSize: 21 }, statLabel: { fontSize: 12 }, value: { fontSize: 25, fontWeight: "900" }, green: { color: "#059669", fontSize: 11, fontWeight: "700" }, banner: { backgroundColor: "#0B4F9F", borderRadius: 16, padding: 18, flexDirection: "row", alignItems: "center", gap: 10 }, bannerTitle: { color: "#DBEAFE", fontWeight: "700" }, amount: { color: "#FFF", fontSize: 27, fontWeight: "900", marginVertical: 5 }, bannerSub: { color: "#DBEAFE", fontSize: 12 }, check: { backgroundColor: "#10B981", paddingHorizontal: 15, height: 42, borderRadius: 12, justifyContent: "center" }, checkText: { color: "#FFF", fontWeight: "800" }, panel: { borderWidth: 1, borderRadius: 16, padding: 15, gap: 12 }, sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }, sectionTitle: { fontSize: 17, fontWeight: "900" }, link: { color: "#0B4F9F", fontWeight: "800" }, chart: { height: 160, flexDirection: "row", justifyContent: "space-around", alignItems: "flex-end", gap: 8 }, barCol: { alignItems: "center", justifyContent: "flex-end", gap: 5, flex: 1, height: "100%" }, bar: { width: "65%", maxWidth: 34, borderRadius: 9 }, quick: { width: "48%", flexGrow: 1, minWidth: 145, minHeight: 76, borderWidth: 1, borderRadius: 16, padding: 12, flexDirection: "row", alignItems: "center", gap: 9 }, quickIcon: { color: "#0B4F9F", fontSize: 22 }, quickText: { fontWeight: "800", flexShrink: 1 }, listRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth }, avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#DBEAFE", alignItems: "center", justifyContent: "center" }, avatarText: { color: "#0B4F9F", fontWeight: "900" }, badge: { overflow: "hidden", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: "800" }, auditRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth }, auditIcon: { color: "#0B4F9F", fontSize: 20 } });
