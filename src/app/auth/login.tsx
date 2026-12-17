import { Link, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/features/authentication/AuthProvider";
import { isUserRole, roleHome, roleLabel } from "@/features/authentication/roles";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const selectedRole = isUserRole(params.role) ? params.role : null;
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedRole) router.replace("/auth" as never);
  }, [selectedRole]);

  async function handleLogin() {
    if (!selectedRole) {
      router.replace("/auth" as never);
      return;
    }
    setError(null);
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role,is_active")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile?.is_active) {
      setError(profileError?.message ?? "Аккаунт иштетилген эмес.");
      await supabase.auth.signOut();
      setLoading(false);
      return;
    }

    if (profile.role !== selectedRole) {
      await supabase.auth.signOut();
      setError(`Бул email ${roleLabel(profile.role)} аккаунтуна катталган. Туура ролду тандаңыз.`);
      setLoading(false);
      return;
    }

    await refreshProfile();
    setLoading(false);
    router.replace(roleHome(selectedRole) as never);
  }

  if (!selectedRole) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>IT-ADIS</Text>
        <Text style={styles.title}>{roleLabel(selectedRole)} болуп кирүү</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Сырсөз"
          autoComplete="password"
          textContentType="password"
          secureTextEntry
          style={styles.input}
        />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable style={[styles.button, loading && styles.disabled]} onPress={() => void handleLogin()} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Кирүүдө..." : "Кирүү"}</Text>
        </Pressable>
        <Link href="/auth/forgot-password" style={styles.link}>Сырсөз мартсан уу?</Link>
        {selectedRole === "student" || selectedRole === "parent" ? (
          <Pressable onPress={() => router.push({ pathname: "/auth/register", params: { role: selectedRole } })}>
            <Text style={styles.link}>Шинээр бүртгүүлэх</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={() => router.replace("/auth" as never)}><Text style={styles.back}>Башка ролду тандоо</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFC", padding: 20 },
  card: { width: "100%", maxWidth: 420, gap: 12, backgroundColor: "#FFFFFF", borderRadius: 16, padding: 24 },
  brand: { color: "#2563EB", fontSize: 13, fontWeight: "900", letterSpacing: 1.3, textAlign: "center" },
  title: { fontSize: 23, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 14, height: 48, color: "#0F172A" },
  button: { height: 48, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", marginTop: 4 },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
  link: { color: "#2563EB", textAlign: "center", paddingVertical: 4 },
  back: { color: "#64748B", textAlign: "center", paddingVertical: 4 },
  error: { color: "#DC2626", textAlign: "center" },
});
