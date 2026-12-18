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
import { useAuth } from "@/features/authentication/AuthProvider";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { PushNotificationsSetup } from "@/features/notifications/components/PushNotificationsSetup";
import { useNotificationsRealtime } from "@/features/notifications/hooks/useNotificationsRealtime";
import {
  getNotifications,
  markNotificationRead,
} from "@/features/notifications/notification.service";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
}

export default function TeacherNotificationsScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setItems((await getNotifications(profile.id)) as NotificationItem[]);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Билдирүүлөр жүктөлбөй калды.",
      );
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const refreshFromRealtime = useCallback(() => {
    void load();
  }, [load]);

  useNotificationsRealtime(profile?.id, refreshFromRealtime);

  async function readItem(id: string) {
    await markNotificationRead(id);
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, read_at: new Date().toISOString() } : item,
      ),
    );
  }

  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <AppScreen>
        <DashboardHeader
          title="Билдирүүлөр"
          subtitle="Тапшырмалар жана баа кабарлары"
        />
        {profile?.id ? (
          <AppCard>
            <PushNotificationsSetup userId={profile.id} />
          </AppCard>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : items.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Билдирүүлөр жок.
            </Text>
          </AppCard>
        ) : (
          items.map((item) => (
            <Pressable key={item.id} onPress={() => void readItem(item.id)}>
              <AppCard>
                <View style={styles.row}>
                  <View style={styles.textBlock}>
                    <Text
                      style={[
                        styles.title,
                        { color: isDark ? "#F8FAFC" : "#0F172A" },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.body,
                        { color: isDark ? "#94A3B8" : "#64748B" },
                      ]}
                    >
                      {item.body}
                    </Text>
                  </View>
                  {!item.read_at ? <View style={styles.dot} /> : null}
                </View>
              </AppCard>
            </Pressable>
          ))
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", paddingVertical: 24 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  textBlock: { flex: 1 },
  title: { fontSize: 16, fontWeight: "900" },
  body: { marginTop: 6, lineHeight: 20 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#2563EB" },
  error: { color: "#DC2626" },
});
