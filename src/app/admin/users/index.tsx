import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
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
  role: "student" | "teacher" | "admin";
  is_active: boolean;
}

export default function AdminUsersScreen() {
  const isDark = useColorScheme() === "dark";
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  async function toggleActive(user: AdminProfile) {
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ is_active: !user.is_active })
      .eq("id", user.id);

    if (updateError) setError(updateError.message);
    else await load();
  }

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader
          title="Колдонуучулар"
          subtitle="Student, Teacher жана Admin аккаунттары"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : error ? (
          <AppCard>
            <Text style={styles.error}>{error}</Text>
          </AppCard>
        ) : (
          users.map((user) => (
            <AppCard key={user.id}>
              <View style={styles.row}>
                <View style={styles.textBlock}>
                  <Text
                    style={[
                      styles.name,
                      { color: isDark ? "#F8FAFC" : "#0F172A" },
                    ]}
                  >
                    {`${user.first_name} ${user.last_name}`.trim()}
                  </Text>
                  <Text
                    style={[
                      styles.detail,
                      { color: isDark ? "#94A3B8" : "#64748B" },
                    ]}
                  >
                    {user.email} • {user.role}
                  </Text>
                </View>
                <Pressable
                  style={[
                    styles.statusButton,
                    user.is_active ? styles.activeButton : styles.blockedButton,
                  ]}
                  onPress={() => void toggleActive(user)}
                >
                  <Text style={styles.statusText}>
                    {user.is_active ? "Блоктоо" : "Активдештирүү"}
                  </Text>
                </Pressable>
              </View>
            </AppCard>
          ))
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  textBlock: { flex: 1 },
  name: { fontSize: 16, fontWeight: "900" },
  detail: { marginTop: 4 },
  statusButton: {
    height: 40,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activeButton: { backgroundColor: "#DC2626" },
  blockedButton: { backgroundColor: "#16A34A" },
  statusText: { color: "#FFFFFF", fontWeight: "800", fontSize: 12 },
  error: { color: "#DC2626" },
});
