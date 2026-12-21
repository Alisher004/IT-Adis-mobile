import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/lib/supabase";

interface NewsItem { id: string; title: string; slug: string; content: string; is_published: boolean }
export default function AdminNewsScreen() {
  const { t } = useLanguage(); const dark = useColorScheme() === "dark"; const color = dark ? "#F8FAFC" : "#0F172A";
  const [items, setItems] = useState<NewsItem[]>([]); const [loading, setLoading] = useState(true); const [title, setTitle] = useState(""); const [content, setContent] = useState(""); const [editing, setEditing] = useState<string | null>(null);
  const [messageTitle, setMessageTitle] = useState(""); const [messageBody, setMessageBody] = useState(""); const [sending, setSending] = useState(false); const [notice, setNotice] = useState<string | null>(null); const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => { setLoading(true); const { data, error: e } = await supabase.from("news").select("id,title,slug,content,is_published").order("created_at", { ascending: false }); if (e) setError(e.message); else setItems((data ?? []) as NewsItem[]); setLoading(false); }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  function startEdit(item: NewsItem) { setEditing(item.id); setTitle(item.title); setContent(item.content); setError(null); }
  function clearForm() { setEditing(null); setTitle(""); setContent(""); }
  async function saveNews() {
    setError(null); setNotice(null); if (!title.trim() || !content.trim()) { setError(t.newsValidation); return; }
    const values = { title: title.trim(), slug: title.trim().toLowerCase().normalize("NFKD").replace(/[^a-zа-яё0-9]+/gi, "-").replace(/^-|-$/g, ""), content: content.trim() };
    const result = editing ? await supabase.from("news").update(values).eq("id", editing) : await supabase.from("news").insert({ ...values, is_published: true });
    if (result.error) setError(result.error.message); else { setNotice(editing ? t.newsSaved : t.newsPublished); clearForm(); await load(); }
  }
  async function togglePublished(item: NewsItem) { const { error: e } = await supabase.from("news").update({ is_published: !item.is_published }).eq("id", item.id); if (e) setError(e.message); else await load(); }
  function deleteNews(item: NewsItem) { Alert.alert(t.deleteNews, t.deleteNewsConfirm.replace("{title}", item.title), [{ text: t.cancel, style: "cancel" }, { text: t.delete, style: "destructive", onPress: () => { void (async () => { const { error: e } = await supabase.from("news").delete().eq("id", item.id); if (e) setError(e.message); else { setNotice(t.newsDeleted); await load(); } })(); } }]); }
  async function sendSystemMessage() {
    setSending(true); setError(null); setNotice(null);
    try {
      if (!messageTitle.trim() || !messageBody.trim()) throw new Error(t.notificationValidation);
      const { data: recipients, error: recipientError } = await supabase.from("profiles").select("id").eq("is_active", true); if (recipientError) throw recipientError;
      const rows = (recipients ?? []).map((recipient) => ({ user_id: recipient.id, title: messageTitle.trim(), body: messageBody.trim(), type: "general" as const }));
      for (let start = 0; start < rows.length; start += 500) { const { error: e } = await supabase.from("notifications").insert(rows.slice(start, start + 500)); if (e) throw e; }
      setNotice(t.notificationSent); setMessageTitle(""); setMessageBody("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : t.notificationFailed); }
    finally { setSending(false); }
  }
  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.newsTitle} subtitle={t.newsSubtitle} />
    <AppCard><Text style={[styles.heading, { color }]}>{editing ? t.editNews : t.createNews}</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder={t.newsHeadline} placeholderTextColor="#94A3B8" style={[styles.input, { color }]} />
      <TextInput value={content} onChangeText={setContent} placeholder={t.newsContent} placeholderTextColor="#94A3B8" multiline style={[styles.input, styles.textarea, { color }]} />
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <View style={styles.row}><Pressable style={styles.button} onPress={() => void saveNews()}><Text style={styles.buttonText}>{editing ? t.saveChanges : t.publishNews}</Text></Pressable>{editing ? <Pressable style={styles.secondary} onPress={clearForm}><Text style={{ color }}>{t.cancel}</Text></Pressable> : null}</View>
    </AppCard>
    <AppCard><Text style={[styles.heading, { color }]}>{t.systemNotification}</Text>
      <TextInput value={messageTitle} onChangeText={setMessageTitle} placeholder={t.notificationTitle} placeholderTextColor="#94A3B8" style={[styles.input, { color }]} />
      <TextInput value={messageBody} onChangeText={setMessageBody} placeholder={t.notificationBody} placeholderTextColor="#94A3B8" multiline style={[styles.input, styles.textarea, { color }]} />
      <Pressable disabled={sending} style={[styles.button, sending && styles.disabled]} onPress={() => void sendSystemMessage()}><Text style={styles.buttonText}>{sending ? t.sendingNotification : t.sendToAll}</Text></Pressable>
    </AppCard>
    <Text style={[styles.heading, { color }]}>{t.publishedNews}</Text>
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : items.length === 0 ? <AppCard><Text style={{ color }}>{t.noNews}</Text></AppCard> : items.map((item) => <AppCard key={item.id}>
      <Text style={[styles.title, { color }]}>{item.title}</Text><Text numberOfLines={3} style={styles.detail}>{item.content}</Text><Text style={styles.status}>{item.is_published ? t.newsPublished : t.newsDraft}</Text>
      <View style={styles.row}><Pressable style={styles.smallButton} onPress={() => startEdit(item)}><Text style={styles.buttonText}>{t.editNews}</Text></Pressable><Pressable style={[styles.smallButton, styles.secondaryButton]} onPress={() => void togglePublished(item)}><Text style={styles.buttonText}>{item.is_published ? t.unpublishNews : t.publishNews}</Text></Pressable><Pressable style={[styles.smallButton, styles.danger]} onPress={() => deleteNews(item)}><Text style={styles.buttonText}>{t.delete}</Text></Pressable></View>
    </AppCard>)}
  </AppScreen></RoleGuard>;
}
const styles = StyleSheet.create({ heading: { fontSize: 18, fontWeight: "900", marginBottom: 5 }, input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, marginTop: 8 }, textarea: { minHeight: 100, textAlignVertical: "top", paddingTop: 12 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }, button: { minHeight: 44, flex: 1, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 }, secondary: { minHeight: 44, flex: 1, borderRadius: 10, borderWidth: 1, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center" }, buttonText: { color: "#FFF", fontWeight: "800" }, smallButton: { minHeight: 38, flex: 1, borderRadius: 8, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", paddingHorizontal: 7 }, secondaryButton: { backgroundColor: "#475569" }, danger: { backgroundColor: "#DC2626" }, disabled: { opacity: 0.6 }, title: { fontSize: 17, fontWeight: "900" }, detail: { color: "#64748B", marginTop: 6, lineHeight: 20 }, status: { marginTop: 6, color: "#64748B", fontWeight: "700" }, error: { color: "#DC2626", marginTop: 8 }, notice: { color: "#15803D", marginTop: 8 }, loading: { height: 180, alignItems: "center", justifyContent: "center" } });
