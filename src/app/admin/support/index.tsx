import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/lib/supabase";

type SupportStatus = "open" | "in_progress" | "resolved" | "closed";
type FeedbackStatus = "pending" | "approved" | "rejected";
type Profile = { first_name: string; last_name: string; email: string } | null;
type SupportRow = { id: string; user_id: string; subject: string; message: string; status: SupportStatus; admin_reply: string | null; created_at: string; profiles: Profile };
type FeedbackRow = { id: string; user_id: string; message: string; rating: number | null; status: FeedbackStatus; admin_reply: string | null; created_at: string; profiles: Profile };

export default function AdminSupportScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const [tab, setTab] = useState<"support" | "feedback">("support");
  const [tickets, setTickets] = useState<SupportRow[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [supportResult, feedbackResult] = await Promise.all([
        supabase.from("support_tickets").select("*,profiles!support_tickets_user_id_fkey(first_name,last_name,email)").order("created_at", { ascending: false }),
        supabase.from("feedback").select("*,profiles!feedback_user_id_fkey(first_name,last_name,email)").order("created_at", { ascending: false }),
      ]);
      if (supportResult.error) throw supportResult.error;
      if (feedbackResult.error) throw feedbackResult.error;
      setTickets((supportResult.data ?? []) as SupportRow[]);
      setFeedback((feedbackResult.data ?? []) as FeedbackRow[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.supportLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [t.supportLoadFailed]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function reply(ticket: SupportRow, status: SupportStatus) {
    const adminReply = replies[ticket.id]?.trim() || ticket.admin_reply;
    const { error: updateError } = await supabase.from("support_tickets").update({ admin_reply: adminReply, status, assigned_to: user?.id ?? null }).eq("id", ticket.id);
    if (updateError) { setError(updateError.message); return; }
    const statusText = status === "open" ? t.supportOpen : status === "in_progress" ? t.supportInProgress : status === "resolved" ? t.supportResolved : t.supportClosed;
    const { error: notificationError } = await supabase.from("notifications").insert({ user_id: ticket.user_id, title: t.supportUpdatedNotification, body: adminReply || `${t.supportStatus}: ${statusText}`, type: "general", data: { ticket_id: ticket.id } });
    if (notificationError) setError(`${t.supportUpdateFailed}: ${notificationError.message}`);
    await load();
  }

  async function moderate(item: FeedbackRow, status: FeedbackStatus) {
    const adminReply = replies[item.id]?.trim() || null;
    const { error: updateError } = await supabase.from("feedback").update({ status, admin_reply: adminReply, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() }).eq("id", item.id);
    if (updateError) { setError(updateError.message); return; }
    const statusText = status === "pending" ? t.feedbackPending : status === "approved" ? t.feedbackApproved : t.feedbackRejected;
    const { error: notificationError } = await supabase.from("notifications").insert({ user_id: item.user_id, title: t.feedbackReviewedNotification, body: adminReply || `${t.feedbackStatus}: ${statusText}`, type: "general", data: { feedback_id: item.id } });
    if (notificationError) setError(`${t.supportUpdateFailed}: ${notificationError.message}`);
    await load();
  }

  const profileLabel = (profile: Profile) => profile ? `${profile.first_name} ${profile.last_name} · ${profile.email}` : t.users;
  const textColor = { color };
  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.supportTitle} subtitle={t.supportSubtitle} />
    <View style={styles.tabs}>
      <Pressable onPress={() => setTab("support")} style={[styles.tab, tab === "support" && styles.tabActive]}><Text style={[styles.tabText, tab === "support" && styles.tabTextActive]}>{t.supportTab} ({tickets.filter((item) => item.status === "open" || item.status === "in_progress").length})</Text></Pressable>
      <Pressable onPress={() => setTab("feedback")} style={[styles.tab, tab === "feedback" && styles.tabActive]}><Text style={[styles.tabText, tab === "feedback" && styles.tabTextActive]}>{t.feedbackTab} ({feedback.filter((item) => item.status === "pending").length})</Text></Pressable>
    </View>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : tab === "support" ? tickets.map((ticket) => <AppCard key={ticket.id}>
      <Text style={[styles.title, textColor]}>{ticket.subject}</Text><Text style={styles.meta}>{profileLabel(ticket.profiles)} · {new Date(ticket.created_at).toLocaleString()}</Text><Text style={[styles.message, textColor]}>{ticket.message}</Text>
      {ticket.admin_reply ? <Text style={styles.meta}>{t.previousReply}: {ticket.admin_reply}</Text> : null}
      <TextInput value={replies[ticket.id] ?? ""} onChangeText={(value) => setReplies((current) => ({ ...current, [ticket.id]: value }))} placeholder={t.replyPlaceholder} placeholderTextColor="#94A3B8" multiline style={[styles.input, textColor]} />
      <View style={styles.actions}><Pressable style={styles.button} onPress={() => void reply(ticket, "in_progress")}><Text style={styles.buttonText}>{t.markInProgress}</Text></Pressable><Pressable style={[styles.button, styles.resolve]} onPress={() => void reply(ticket, "resolved")}><Text style={styles.buttonText}>{t.resolveSupport}</Text></Pressable><Pressable style={[styles.button, styles.close]} onPress={() => void reply(ticket, "closed")}><Text style={styles.buttonText}>{t.closeSupport}</Text></Pressable></View>
    </AppCard>) : feedback.map((item) => <AppCard key={item.id}>
      <Text style={[styles.title, textColor]}>{t.feedbackLabel}{item.rating ? ` · ${item.rating}/5` : ""}</Text><Text style={styles.meta}>{profileLabel(item.profiles)} · {new Date(item.created_at).toLocaleString()}</Text><Text style={[styles.message, textColor]}>{item.message}</Text>
      <Text style={styles.meta}>{t.feedbackStatus}: {item.status === "pending" ? t.feedbackPending : item.status === "approved" ? t.feedbackApproved : t.feedbackRejected}</Text>
      <TextInput value={replies[item.id] ?? ""} onChangeText={(value) => setReplies((current) => ({ ...current, [item.id]: value }))} placeholder={t.adminReplyPlaceholder} placeholderTextColor="#94A3B8" multiline style={[styles.input, textColor]} />
      {item.status === "pending" ? <View style={styles.actions}><Pressable style={[styles.button, styles.resolve]} onPress={() => void moderate(item, "approved")}><Text style={styles.buttonText}>{t.approveFeedback}</Text></Pressable><Pressable style={[styles.button, styles.close]} onPress={() => void moderate(item, "rejected")}><Text style={styles.buttonText}>{t.rejectFeedback}</Text></Pressable></View> : null}
    </AppCard>)}
    {!loading && (tab === "support" ? tickets.length === 0 : feedback.length === 0) ? <AppCard><Text style={textColor}>{t.noSupportItems}</Text></AppCard> : null}
  </AppScreen></RoleGuard>;
}

const styles = StyleSheet.create({ tabs: { flexDirection: "row", gap: 8 }, tab: { borderRadius: 20, backgroundColor: "#E2E8F0", paddingHorizontal: 14, paddingVertical: 10 }, tabActive: { backgroundColor: "#2563EB" }, tabText: { color: "#475569", fontWeight: "800" }, tabTextActive: { color: "#FFF" }, title: { fontSize: 17, fontWeight: "900" }, meta: { color: "#64748B", marginTop: 6, fontSize: 12 }, message: { marginTop: 10, lineHeight: 22 }, input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 10, marginTop: 10 }, actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }, button: { minHeight: 40, flexGrow: 1, borderRadius: 9, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", paddingHorizontal: 10 }, resolve: { backgroundColor: "#15803D" }, close: { backgroundColor: "#475569" }, buttonText: { color: "#FFF", fontWeight: "800" }, error: { color: "#DC2626" }, loading: { minHeight: 180, alignItems: "center", justifyContent: "center" } });
