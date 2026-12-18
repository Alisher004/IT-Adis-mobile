import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/lib/supabase";

type AuditRow = { id: string; actor_id: string | null; action: string; entity: string; entity_id: string | null; before_data: unknown; after_data: unknown; created_at: string };
export default function AdminAuditScreen() {
  const { t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const muted = dark ? "#94A3B8" : "#64748B";
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.from("audit_logs").select("id,actor_id,action,entity,entity_id,before_data,after_data,created_at").order("created_at", { ascending: false }).limit(250);
    if (loadError) setError(loadError.message); else { setRows((data ?? []) as AuditRow[]); setError(""); }
    setLoading(false);
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => !needle || `${row.actor_id} ${row.action} ${row.entity} ${row.entity_id} ${JSON.stringify(row.before_data)} ${JSON.stringify(row.after_data)}`.toLowerCase().includes(needle));
  }, [rows, query]);
  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.auditTitle} subtitle={t.auditSubtitle} />
    <TextInput value={query} onChangeText={setQuery} placeholder={t.auditSearch} placeholderTextColor={muted} style={[styles.search, { color, borderColor: dark ? "#334155" : "#CBD5E1" }]} />
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : visible.map((row) => <AppCard key={row.id}>
      <Text style={[styles.title, { color }]}>{row.action} · {row.entity}{row.entity_id ? ` · ${t.auditEntityId}: ${row.entity_id.slice(0, 8)}` : ""}</Text>
      <Text style={[styles.meta, { color: muted }]}>{new Date(row.created_at).toLocaleString()} · {t.auditActor}: {row.actor_id ?? t.auditUnknownActor}</Text>
      {row.before_data ? <Text numberOfLines={5} style={[styles.data, { color: muted }]}>{t.auditBefore}: {JSON.stringify(row.before_data)}</Text> : null}
      {row.after_data ? <Text numberOfLines={5} style={[styles.data, { color: muted }]}>{t.auditAfter}: {JSON.stringify(row.after_data)}</Text> : null}
    </AppCard>)}
    {!loading && visible.length === 0 ? <AppCard><Text style={{ color: muted }}>{t.auditNoRecords}</Text></AppCard> : null}
  </AppScreen></RoleGuard>;
}
const styles = StyleSheet.create({ search: { minHeight: 46, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 }, title: { fontSize: 15, fontWeight: "900" }, meta: { marginTop: 5, fontSize: 12 }, data: { marginTop: 8, fontSize: 11, lineHeight: 17 }, error: { color: "#DC2626" }, loading: { height: 180, alignItems: "center", justifyContent: "center" } });
