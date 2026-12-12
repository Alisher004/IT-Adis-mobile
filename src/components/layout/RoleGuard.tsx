import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/features/authentication/AuthProvider";
import type { UserRole } from "@/types/auth.types";

export function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const { session, profile, loading, isConfigured } = useAuth();

  if (!isConfigured) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Supabase is not configured</Text>
        <Text style={styles.message}>
          Copy `.env.example` to `.env.local` and add the project URL and
          publishable key.
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/auth/login" />;
  }

  if (!profile || !profile.is_active) {
    return (
      <View style={styles.centered}>
        <Text style={styles.title}>Account unavailable</Text>
        <Text style={styles.message}>
          Your profile is missing or your account is inactive.
        </Text>
      </View>
    );
  }

  if (!allowedRoles.includes(profile.role)) {
    return (
      <Redirect
        href={
          (profile.role === "admin"
            ? "/admin"
            : profile.role === "teacher"
              ? "/teacher"
              : "/student") as never
        }
      />
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  message: { maxWidth: 420, textAlign: "center", color: "#64748B" },
});
