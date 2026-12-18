import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

type Ticket = { id: string; subject: string; message: string; status: string; admin_reply: string | null; created_at: string };
type Feedback = { id: string; message: string; rating: number | null; status: string; admin_reply: string | null; created_at: string };

export default function SupportScreen() {
  const { user } = useAuth();
  const userId = user?.id;
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const [tab, setTab] = useState<"support" | "feedback">("support");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const [ticketResult, feedbackResult] = await Promise.all([
      supabase.from("support_tickets").select("id,subject,message,status,admin_reply,created_at").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("feedback").select("id,message,rating,status,admin_reply,created_at").eq("user_id", userId).order("created_at", { ascending: false }),
    ]);
    if (ticketResult.error) setError(ticketResult.error.message);
    else setTickets((ticketResult.data ?? []) as Ticket[]);
    if (feedbackResult.error) setError(feedbackResult.error.message);
    else setFeedback((feedbackResult.data ?? []) as Feedback[]);
    setLoading(false);
  }, [userId]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function submit() {
    if (!userId || !message.trim() || (tab === "support" && !subject.trim())) {
      setError(tab === "support" ? "Тема менен билдирүүнү толтуруңуз." : "Пикир билдирүүсүн толтуруңуз.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    const result = tab === "support"
      ? await supabase.from("support_tickets").insert({ user_id: userId, subject: subject.trim(), message: message.trim() })
      : await supabase.from("feedback").insert({ user_id: userId, message: message.trim(), rating });
    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    setSubject(""); setMessage(""); setNotice(tab === "support" ? "Кайрылуу жөнөтүлдү." : "Пикириңиз жөнөтүлдү.");
    await load();
  }

  const rows = tab === "support" ? tickets : feedback;
  return <RoleGuard allowedRoles={["student", "parent", "teacher", "admin"]}><AppScreen>
    <DashboardHeader title="Колдоо жана пикир" subtitle="Кайрылуу жөнөтүп, жооптун абалын көрүңүз" />
    <View style={styles.tabs}>{(["support", "feedback"] as const).map((key) => <Pressable key={key} onPress={() => { setTab(key); setError(""); setNotice(""); }} style={[styles.tab, tab === key && styles.active]}><Text style={{ color: tab === key ? "#FFF" : color, fontWeight: "800" }}>{key === "support" ? "Колдоо" : "Пикир"}</Text></Pressable>)}</View>
    <AppCard>
      <Text style={[styles.heading, { color }]}>{tab === "support" ? "Жаңы колдоо кайрылуусу" : "Пикир калтыруу"}</Text>
      {tab === "support" ? <TextInput value={subject} onChangeText={setSubject} placeholder="Тема" style={styles.input} /> : <View style={styles.rating}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} onPress={() => setRating(n)}><Text style={[styles.star, { color: n <= rating ? "#F59E0B" : "#CBD5E1" }]}>★</Text></Pressable>)}</View>}
      <TextInput value={message} onChangeText={setMessage} placeholder={tab === "support" ? "Көйгөйдү түшүндүрүңүз" : "Пикириңиз"} multiline style={[styles.input, styles.textarea]} />
      {error ? <Text style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable disabled={saving} style={[styles.button, saving && { opacity: 0.6 }]} onPress={() => void submit()}><Text style={styles.buttonText}>{saving ? "Жөнөтүлүүдө…" : "Жөнөтүү"}</Text></Pressable>
    </AppCard>
    <Text style={[styles.heading, { color }]}>{tab === "support" ? "Менин кайрылууларым" : "Менин пикирлерим"}</Text>
    {loading ? <ActivityIndicator color="#2563EB" /> : rows.length === 0 ? <Text style={styles.muted}>Азырынча билдирүү жок.</Text> : rows.map((row) => <AppCard key={row.id}>
      <Text style={[styles.rowTitle, { color }]}>{"subject" in row ? row.subject : `Баасы: ${row.rating ?? "—"}/5`}</Text>
      <Text style={[styles.message, { color }]}>{row.message}</Text>
      <Text style={styles.muted}>Статус: {row.status} · {new Date(row.created_at).toLocaleDateString()}</Text>
      {row.admin_reply ? <Text style={styles.reply}>Админдин жообу: {row.admin_reply}</Text> : null}
    </AppCard>)}
  </AppScreen></RoleGuard>;
}

const styles = StyleSheet.create({ tabs: { flexDirection: "row", gap: 8 }, tab: { paddingHorizontal: 16, minHeight: 40, borderRadius: 20, justifyContent: "center", backgroundColor: "#E2E8F0" }, active: { backgroundColor: "#2563EB" }, heading: { fontSize: 18, fontWeight: "900" }, input: { minHeight: 44, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 9, paddingHorizontal: 11, marginTop: 10, color: "#0F172A" }, textarea: { minHeight: 100, textAlignVertical: "top", paddingTop: 10 }, button: { minHeight: 44, marginTop: 12, alignItems: "center", justifyContent: "center", borderRadius: 9, backgroundColor: "#2563EB" }, buttonText: { color: "#FFF", fontWeight: "800" }, error: { color: "#DC2626", marginTop: 8 }, notice: { color: "#15803D", marginTop: 8 }, muted: { color: "#64748B", marginTop: 6 }, rowTitle: { fontSize: 16, fontWeight: "800" }, message: { lineHeight: 21, marginVertical: 7 }, reply: { color: "#1D4ED8", marginTop: 8, lineHeight: 20 }, rating: { flexDirection: "row", gap: 8, marginTop: 8 }, star: { fontSize: 28 } });
