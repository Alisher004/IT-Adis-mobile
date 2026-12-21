import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Appearance, Pressable, StyleSheet, Text, useColorScheme, View } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { useLanguage } from "@/i18n/LanguageContext";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

type SettingRow = { key: string; value: string; updated_at: string };
type Theme = "system" | "light" | "dark";

export default function AdminSettingsScreen() {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const color = dark ? "#F8FAFC" : "#0F172A";
  const [theme, setTheme] = useState<Theme>("system");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from("platform_settings").select("key,value").in("key", ["language", "theme"]);
    if (loadError) setError(loadError.message);
    else for (const row of (data ?? []) as SettingRow[]) {
      const value = String(row.value).replace(/^"|"$/g, "");
      if (row.key === "language" && (value === "ky" || value === "ru")) setLanguage(value);
      if (row.key === "theme" && (value === "system" || value === "light" || value === "dark")) {
        setTheme(value);
        Appearance.setColorScheme(value === "system" ? "auto" : value);
      }
    }
    setLoading(false);
  }, [setLanguage]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function save() {
    setSaving(true); setError(""); setNotice("");
    const now = new Date().toISOString();
    const rows = [
      { key: "language", value: JSON.stringify(language), updated_by: user?.id ?? null, updated_at: now },
      { key: "theme", value: JSON.stringify(theme), updated_by: user?.id ?? null, updated_at: now },
    ];
    const { error: saveError } = await supabase.from("platform_settings").upsert(rows, { onConflict: "key" });
    if (saveError) setError(`${t.error}: ${saveError.message}`); else setNotice(t.saved);
    if (!saveError) Appearance.setColorScheme(theme === "system" ? "auto" : theme);
    setSaving(false);
  }

  function choices<T extends string>(options: { value: T; label: string }[], selected: T, choose: (value: T) => void) {
    return <View style={styles.choices}>{options.map((option) => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected: selected === option.value }} onPress={() => choose(option.value)} style={[styles.choice, selected === option.value && styles.selected]}><Text style={{ color: selected === option.value ? "#FFF" : color }}>{option.label}</Text></Pressable>)}</View>;
  }

  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.settings} subtitle={t.settingsDescription} />
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : <>
      <AppCard><Text style={[styles.heading, { color }]}>{t.language}</Text>{choices([{ value: "ky" as const, label: t.kyrgyz }, { value: "ru" as const, label: t.russian }], language, setLanguage)}</AppCard>
      <AppCard><Text style={[styles.heading, { color }]}>{t.theme}</Text>{choices([{ value: "system" as const, label: t.systemTheme }, { value: "light" as const, label: t.lightTheme }, { value: "dark" as const, label: t.darkTheme }], theme, setTheme)}</AppCard>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable disabled={saving} style={[styles.save, saving && styles.disabled]} onPress={() => void save()}><Text style={styles.saveText}>{saving ? t.saving : t.saveSettings}</Text></Pressable>
    </>}
  </AppScreen></RoleGuard>;
}

const styles = StyleSheet.create({
  heading: { fontSize: 17, fontWeight: "900" }, choices: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }, choice: { minHeight: 42, justifyContent: "center", paddingHorizontal: 14, borderRadius: 21, backgroundColor: "#E2E8F0" }, selected: { backgroundColor: "#2563EB" }, save: { minHeight: 46, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#2563EB" }, saveText: { color: "#FFF", fontWeight: "800" }, disabled: { opacity: 0.6 }, error: { color: "#DC2626" }, notice: { color: "#15803D" }, loading: { height: 200, alignItems: "center", justifyContent: "center" },
});
