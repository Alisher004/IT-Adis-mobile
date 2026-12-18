import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from "react-native";
import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { useLanguage } from "@/i18n/LanguageContext";
import { supabase } from "@/lib/supabase";

type UserRole = "student" | "parent" | "teacher" | "admin";
type RoleFilter = "all" | UserRole;
interface AdminProfile { id: string; first_name: string; last_name: string; phone: string | null; email: string; role: UserRole; is_active: boolean }
const roles: RoleFilter[] = ["all", "student", "parent", "teacher", "admin"];
const roleKeys: Record<RoleFilter, "allRoles" | "studentRole" | "parentRole" | "teacherRole" | "adminRole"> = { all: "allRoles", student: "studentRole", parent: "parentRole", teacher: "teacherRole", admin: "adminRole" };

export default function AdminUsersScreen() {
  const { t } = useLanguage();
  const dark = useColorScheme() === "dark";
  const text = dark ? "#F8FAFC" : "#0F172A";
  const muted = dark ? "#94A3B8" : "#64748B";
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [newRole, setNewRole] = useState<"teacher" | "admin">("teacher");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [editing, setEditing] = useState<AdminProfile | null>(null);
  const [editFirst, setEditFirst] = useState("");
  const [editLast, setEditLast] = useState("");
  const [editPhone, setEditPhone] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: loadError } = await supabase.from("profiles").select("id,first_name,last_name,phone,email,role,is_active").order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else { setUsers((data ?? []) as AdminProfile[]); setError(null); }
    setLoading(false);
  }, []);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const visibleUsers = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return users.filter((item) => (roleFilter === "all" || item.role === roleFilter) && (!search || `${item.first_name} ${item.last_name} ${item.email}`.toLocaleLowerCase().includes(search)));
  }, [users, query, roleFilter]);

  function startEdit(item: AdminProfile) { setEditing(item); setEditFirst(item.first_name); setEditLast(item.last_name); setEditPhone(item.phone ?? ""); setError(null); }
  async function saveProfile() {
    if (!editing || !editFirst.trim() || !editLast.trim()) { setError(t.nameRequired); return; }
    setError(null);
    const { error: updateError } = await supabase.from("profiles").update({ first_name: editFirst.trim(), last_name: editLast.trim(), phone: editPhone.trim() || null }).eq("id", editing.id);
    if (updateError) setError(updateError.message); else { setEditing(null); setNotice(t.profileUpdated); await load(); }
  }
  async function toggleActive(item: AdminProfile) {
    const { error: updateError } = await supabase.from("profiles").update({ is_active: !item.is_active }).eq("id", item.id);
    if (updateError) setError(updateError.message); else await load();
  }
  function deleteUser(item: AdminProfile) {
    Alert.alert(t.deleteAccount, t.deleteAccountConfirm.replace("{email}", item.email), [
      { text: t.cancel, style: "cancel" },
      { text: t.delete, style: "destructive", onPress: () => { void (async () => {
        const { data, error: deleteError } = await supabase.functions.invoke("admin-delete-user", { body: { user_id: item.id } });
        if (deleteError || data?.error) setError(data?.error ?? deleteError?.message ?? t.deleteFailed);
        else { setNotice(t.accountDeleted); await load(); }
      })(); } },
    ]);
  }
  async function createStaffAccount() {
    setError(null); setNotice(null); setCreating(true);
    try {
      const { data, error: createError } = await supabase.functions.invoke("admin-create-user", { body: { first_name: firstName.trim(), last_name: lastName.trim(), email: email.trim(), password, role: newRole } });
      if (createError || data?.error) { setError(data?.error ?? createError?.message ?? t.createAccountFailed); return; }
      setNotice(t.accountCreated.replace("{email}", email.trim()).replace("{role}", t[newRole === "teacher" ? "teacherRole" : "adminRole"]));
      setFirstName(""); setLastName(""); setEmail(""); setPassword(""); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : t.createAccountFailed); }
    finally { setCreating(false); }
  }

  return <RoleGuard allowedRoles={["admin"]}><AppScreen>
    <DashboardHeader title={t.usersTitle} subtitle={t.usersSubtitle} />
    <AppCard>
      <Text style={[styles.heading, { color: text }]}>{t.createStaffTitle}</Text>
      <View style={styles.row}>{(["teacher", "admin"] as const).map((role) => <Pressable key={role} accessibilityRole="radio" accessibilityState={{ selected: newRole === role }} onPress={() => setNewRole(role)} style={[styles.chip, newRole === role && styles.selected]}><Text style={{ color: newRole === role ? "#FFF" : text }}>{t[roleKeys[role]]}</Text></Pressable>)}</View>
      <TextInput value={firstName} onChangeText={setFirstName} placeholder={t.firstName} placeholderTextColor={muted} style={[styles.input, { color: text }]} />
      <TextInput value={lastName} onChangeText={setLastName} placeholder={t.lastName} placeholderTextColor={muted} style={[styles.input, { color: text }]} />
      <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={muted} autoCapitalize="none" keyboardType="email-address" style={[styles.input, { color: text }]} />
      <TextInput value={password} onChangeText={setPassword} placeholder={t.password} placeholderTextColor={muted} secureTextEntry style={[styles.input, { color: text }]} />
      <Pressable disabled={creating} style={[styles.primary, creating && styles.disabled]} onPress={() => void createStaffAccount()}><Text style={styles.buttonText}>{creating ? t.creatingAccount : t.createAccount}</Text></Pressable>
    </AppCard>
    {editing ? <AppCard><Text style={[styles.heading, { color: text }]}>{t.editProfile}</Text>
      <TextInput value={editFirst} onChangeText={setEditFirst} placeholder={t.firstName} placeholderTextColor={muted} style={[styles.input, { color: text }]} />
      <TextInput value={editLast} onChangeText={setEditLast} placeholder={t.lastName} placeholderTextColor={muted} style={[styles.input, { color: text }]} />
      <TextInput value={editPhone} onChangeText={setEditPhone} placeholder={t.phone} placeholderTextColor={muted} keyboardType="phone-pad" style={[styles.input, { color: text }]} />
      <View style={styles.row}><Pressable style={styles.primary} onPress={() => void saveProfile()}><Text style={styles.buttonText}>{t.saveProfile}</Text></Pressable><Pressable style={styles.secondary} onPress={() => setEditing(null)}><Text style={{ color: text }}>{t.cancel}</Text></Pressable></View>
    </AppCard> : null}
    {notice ? <Text style={styles.notice}>{notice}</Text> : null}
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    <TextInput value={query} onChangeText={setQuery} placeholder={t.searchUsers} placeholderTextColor={muted} style={[styles.input, { color: text }]} />
    <View style={styles.row}>{roles.map((role) => <Pressable key={role} accessibilityRole="button" accessibilityState={{ selected: roleFilter === role }} onPress={() => setRoleFilter(role)} style={[styles.chip, roleFilter === role && styles.selected]}><Text style={{ color: roleFilter === role ? "#FFF" : text }}>{t[roleKeys[role]]}</Text></Pressable>)}</View>
    {loading ? <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View> : visibleUsers.map((item) => <AppCard key={item.id}>
      <Text style={[styles.name, { color: text }]}>{`${item.first_name} ${item.last_name}`.trim()}</Text>
      <Text style={[styles.detail, { color: muted }]}>{item.email} · {t[roleKeys[item.role]]}{item.phone ? ` · ${item.phone}` : ""}</Text>
      <Text style={[styles.status, { color: item.is_active ? "#15803D" : "#DC2626" }]}>{item.is_active ? t.activeStatus : t.blockedStatus}</Text>
      <View style={styles.row}><Pressable style={styles.smallButton} onPress={() => startEdit(item)}><Text style={styles.buttonText}>{t.edit}</Text></Pressable>
        <Pressable style={[styles.smallButton, item.is_active ? styles.danger : styles.success]} onPress={() => void toggleActive(item)}><Text style={styles.buttonText}>{item.is_active ? t.block : t.activate}</Text></Pressable>
        <Pressable style={[styles.smallButton, styles.danger]} onPress={() => deleteUser(item)}><Text style={styles.buttonText}>{t.delete}</Text></Pressable></View>
    </AppCard>)}
    {!loading && visibleUsers.length === 0 ? <AppCard><Text style={{ color: muted }}>{t.noUsers}</Text></AppCard> : null}
  </AppScreen></RoleGuard>;
}

const styles = StyleSheet.create({ heading: { fontSize: 17, fontWeight: "900", marginBottom: 6 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }, chip: { minHeight: 38, borderRadius: 18, paddingHorizontal: 13, justifyContent: "center", backgroundColor: "#E2E8F0" }, selected: { backgroundColor: "#2563EB" }, input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, marginTop: 10 }, primary: { minHeight: 42, flex: 1, marginTop: 10, borderRadius: 9, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 }, secondary: { minHeight: 42, flex: 1, marginTop: 10, borderRadius: 9, borderWidth: 1, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center" }, buttonText: { color: "#FFF", fontWeight: "800", fontSize: 12 }, disabled: { opacity: 0.6 }, name: { fontSize: 16, fontWeight: "900" }, detail: { marginTop: 4 }, status: { marginTop: 7, fontWeight: "800" }, smallButton: { minHeight: 38, flex: 1, borderRadius: 8, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", paddingHorizontal: 8 }, danger: { backgroundColor: "#DC2626" }, success: { backgroundColor: "#15803D" }, loading: { height: 160, alignItems: "center", justifyContent: "center" }, error: { color: "#DC2626", marginTop: 6 }, notice: { color: "#15803D", marginTop: 6 } });
