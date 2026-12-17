import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Linking from "expo-linking";

import { useAuth } from "@/features/authentication/AuthProvider";
import { supabase } from "@/lib/supabase";

export function AccountDeletionCard() {
  const { isConfigured } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const isDark = useColorScheme() === "dark";
  const colors = {
    surface: isDark ? "#1E293B" : "#FFFFFF",
    text: isDark ? "#F8FAFC" : "#0F172A",
    muted: isDark ? "#94A3B8" : "#64748B",
    border: isDark ? "#334155" : "#E2E8F0",
  };
  const privacyPolicyUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim();
  const accountDeletionUrl = process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL?.trim();

  async function openExternalUrl(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Шилтемени ачуу мүмкүн болгон жок", "Кийинчерээк кайра аракет кылыңыз.");
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      const { error } = await supabase.functions.invoke("delete-account", {
        method: "POST",
      });
      if (error) throw error;

      await supabase.auth.signOut({ scope: "local" });
      router.replace("/auth/login");
    } catch {
      setDeleting(false);
      Alert.alert(
        "Өчүрүү ишке ашкан жок",
        "Аккаунт өчүрүлгөн жок. Интернетти текшерип, кайра аракет кылыңыз же колдоо кызматына кайрылыңыз.",
      );
    }
  }

  function confirmDeletion() {
    Alert.alert(
      "Аккаунтту өчүрөсүзбү?",
      "Профиль, окуу прогресси жана тапшырмалар аккаунт менен кошо өчөт. Бул аракетти артка кайтаруу мүмкүн эмес.",
      [
        { text: "Жокко чыгаруу", style: "cancel" },
        {
          text: "Аккаунтту өчүрүү",
          style: "destructive",
          onPress: () => void deleteAccount(),
        },
      ],
      { cancelable: true },
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <Text style={[styles.title, { color: colors.text }]}>Аккаунт</Text>
      <Text style={[styles.description, { color: colors.muted }]}>
        Аккаунт жана ага байланышкан маалыматтар биротоло өчүрүлөт.
      </Text>
      {privacyPolicyUrl ? (
        <Pressable accessibilityRole="link" onPress={() => void openExternalUrl(privacyPolicyUrl)}>
          <Text style={styles.link}>Купуялык саясаты</Text>
        </Pressable>
      ) : null}
      {accountDeletionUrl ? (
        <Pressable accessibilityRole="link" onPress={() => void openExternalUrl(accountDeletionUrl)}>
          <Text style={styles.link}>Аккаунтту өчүрүүнү сырттан өтүнүү</Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Аккаунтту өчүрүү"
        accessibilityState={{ disabled: deleting || !isConfigured }}
        disabled={deleting || !isConfigured}
        onPress={confirmDeletion}
        style={({ pressed }) => [
          styles.button,
          (pressed || deleting || !isConfigured) && styles.buttonDimmed,
        ]}
      >
        {deleting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Аккаунтту өчүрүү</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 10,
    marginTop: 8,
  },
  title: { fontSize: 17, fontWeight: "800" },
  description: { fontSize: 14, lineHeight: 20 },
  button: {
    minHeight: 48,
    borderRadius: 10,
    backgroundColor: "#B91C1C",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    marginTop: 4,
  },
  buttonDimmed: { opacity: 0.65 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
  link: { color: "#2563EB", fontSize: 14, fontWeight: "700", paddingVertical: 6 },
});
