import { Link, router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/features/authentication/AuthProvider";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setError(null);
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword(
      {
        email: email.trim(),
        password,
      },
    );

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

    await refreshProfile();
    setLoading(false);

    if (profileError || !profile?.is_active) {
      setError(profileError?.message ?? "Account is inactive");
      await supabase.auth.signOut();
      return;
    }

    const roleRoute =
      profile.role === "admin"
        ? "/admin"
        : profile.role === "teacher"
          ? "/teacher"
          : "/student";

    router.replace(roleRoute as never);
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>IT-Adis</Text>
        <Text style={styles.subtitle}>Аккаунтка кирүү</Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Пароль"
          secureTextEntry
          style={styles.input}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Кирүүдө..." : "Кирүү"}
          </Text>
        </Pressable>

        <Link href="/auth/forgot-password" style={styles.link}>
          Паролду унуттуңузбу?
        </Link>
        <Link href="/auth/register" style={styles.link}>
          Аккаунт түзүү
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 14,
    height: 48,
    color: "#0F172A",
  },
  button: {
    height: 48,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
  link: { color: "#2563EB", textAlign: "center", paddingVertical: 4 },
  error: { color: "#DC2626", textAlign: "center" },
});
