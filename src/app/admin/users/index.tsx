import { useCallback, useEffect, useState } from "react";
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
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface AdminProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: "student" | "parent" | "teacher" | "admin";
  is_active: boolean;
}

export default function AdminUsersScreen() {
  const isDark = useColorScheme() === "dark";
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<"teacher" | "admin">("teacher");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: loadError } = await supabase
      .from("profiles")
      .select("id,first_name,last_name,email,role,is_active")
      .order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    else setUsers((data ?? []) as AdminProfile[]);
    setLoading(false);
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function toggleActive(user: AdminProfile) {
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ is_active: !user.is_active })
      .eq("id", user.id);
    if (updateError) setError(updateError.message);
    else await load();
  }

  async function createStaffAccount() {
    setError(null);
    setCreatedMessage(null);
    setCreating(true);
    const { data, error: createError } = await supabase.functions.invoke("admin-create-user", {
      body: {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password,
        role: newRole,
      },
    });
    setCreating(false);
    if (createError || data?.error) {
      setError(data?.error ?? createError?.message ?? "Аккаунт үүсгэж чадсангүй.");
      return;
    }
    setCreatedMessage(`${email.trim()} — ${newRole === "teacher" ? "мугалим" : "админ"} аккаунт үүслээ.`);
    setFirstName("");
    setLastName("");
    setEmail("");
    setPassword("");
    await load();
  }

  const textColor = isDark ? "#F8FAFC" : "#0F172A";

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader title="Колдонуучулар" subtitle="Студент, ата-эне, мугалим жана админ аккаунттары" />
        <AppCard>
          <Text style={[styles.heading, { color: textColor }]}>Кызматкердин аккаунтун түзүү</Text>
          <View style={styles.roleChoices}>
            {(["teacher", "admin"] as const).map((role) => (
              <Pressable
                key={role}
                accessibilityRole="radio"
                accessibilityState={{ selected: newRole === role }}
                style={[styles.roleButton, newRole === role && styles.roleButtonSelected]}
                onPress={() => setNewRole(role)}
              >
                <Text style={[styles.roleText, newRole === role && styles.roleTextSelected]}>
                  {role === "teacher" ? "Мугалим" : "Админ"}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={firstName} onChangeText={setFirstName} placeholder="Аты" autoComplete="given-name" style={styles.input} />
          <TextInput value={lastName} onChangeText={setLastName} placeholder="Фамилиясы" autoComplete="family-name" style={styles.input} />
          <TextInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" keyboardType="email-address" style={styles.input} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Сырсөз (кеминде 8 белги)" secureTextEntry style={styles.input} />
          {createdMessage ? <Text style={styles.success}>{createdMessage}</Text> : null}
          <Pressable disabled={creating} style={[styles.createButton, creating && styles.disabled]} onPress={() => void createStaffAccount()}>
            <Text style={styles.createButtonText}>{creating ? "Түзүлүүдө..." : "Аккаунт түзүү"}</Text>
          </Pressable>
        </AppCard>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loading}><ActivityIndicator size="large" color="#2563EB" /></View>
        ) : users.map((user) => (
          <AppCard key={user.id}>
            <View style={styles.row}>
              <View style={styles.textBlock}>
                <Text style={[styles.name, { color: textColor }]}>{`${user.first_name} ${user.last_name}`.trim()}</Text>
                <Text style={[styles.detail, { color: isDark ? "#94A3B8" : "#64748B" }]}>
                  {user.email} · {user.role}
                </Text>
              </View>
              <Pressable
                style={[styles.statusButton, user.is_active ? styles.activeButton : styles.blockedButton]}
                onPress={() => void toggleActive(user)}
              >
                <Text style={styles.statusText}>{user.is_active ? "Блоктоо" : "Иштетүү"}</Text>
              </Pressable>
            </View>
          </AppCard>
        ))}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  heading: { fontSize: 17, fontWeight: "900" },
  roleChoices: { flexDirection: "row", gap: 8, marginTop: 12 },
  roleButton: { minHeight: 40, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 14, alignItems: "center", justifyContent: "center" },
  roleButtonSelected: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  roleText: { color: "#64748B", fontWeight: "700" },
  roleTextSelected: { color: "#1D4ED8" },
  input: { minHeight: 46, borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 12, marginTop: 10, color: "#0F172A" },
  createButton: { minHeight: 44, marginTop: 12, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  createButtonText: { color: "#FFFFFF", fontWeight: "800" },
  disabled: { opacity: 0.6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  textBlock: { flex: 1 },
  name: { fontSize: 16, fontWeight: "900" },
  detail: { marginTop: 4 },
  statusButton: { height: 40, borderRadius: 8, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  activeButton: { backgroundColor: "#DC2626" },
  blockedButton: { backgroundColor: "#16A34A" },
  statusText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  error: { color: "#DC2626", marginTop: 8 },
  success: { color: "#15803D", marginTop: 8 },
});
