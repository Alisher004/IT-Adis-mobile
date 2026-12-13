import Constants from "expo-constants";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { registerPushToken } from "@/features/notifications/notification.service";

const expoProjectId =
  Constants.expoConfig?.extra?.eas?.projectId ??
  Constants.easConfig?.projectId ??
  process.env.EXPO_PUBLIC_PROJECT_ID?.trim();

export function PushNotificationsSetup({ userId }: { userId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function enableNotifications() {
    setBusy(true);
    setMessage(null);
    try {
      const token = await registerPushToken(userId);
      setMessage(
        token
          ? "Push билдирүүлөр күйгүзүлдү."
          : "Түзмөктүн жөндөөлөрүнөн билдирүүлөргө уруксат бериңиз.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Push билдирүүлөрдү күйгүзүү мүмкүн болгон жок.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (Platform.OS === "web") return null;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        disabled={busy || !expoProjectId}
        onPress={() => void enableNotifications()}
        style={[styles.button, (busy || !expoProjectId) && styles.disabled]}
      >
        <Text style={styles.buttonText}>
          {busy ? "Жөндөлүүдө..." : "Push билдирүүлөрдү күйгүзүү"}
        </Text>
      </Pressable>
      {!expoProjectId ? (
        <Text style={styles.hint}>
          Адегенде Expo/EAS долбоорунун ID’син EXPO_PUBLIC_PROJECT_ID кылып
          орнотуп, колдонмону кайра түзүү керек.
        </Text>
      ) : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  button: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  disabled: { opacity: 0.5 },
  buttonText: { color: "#FFFFFF", fontWeight: "800", textAlign: "center" },
  hint: { color: "#B45309", lineHeight: 19 },
  message: { color: "#475569", lineHeight: 19 },
});
