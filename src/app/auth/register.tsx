import { Link, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { isUserRole, roleHome } from "@/features/authentication/roles";
import { supabase } from "@/lib/supabase";

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const requestedRole = isUserRole(params.role) ? params.role : "student";
  const role = requestedRole === "parent" ? "parent" : "student";
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    setError(null);
    setMessage(null);
    if (!firstName.trim() || !lastName.trim() || !email.trim() || password.length < 8) {
      setError("Аты-жөнүңүздү жана email дарегиңизди жазыңыз. Сырсөз кеминде 8 белгиден турушу керек.");
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim() || null,
          role,
        },
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    if (data.session) {
      router.replace(roleHome(role) as never);
    } else {
      setMessage("Катталуу ийгиликтүү. Email дарегиңизди ырастап, андан кийин кириңиз.");
    }
  }

  const roleLabel = role === "parent" ? "Ата-эне" : "Студент";

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{roleLabel} болуп катталуу</Text>
        <TextInput value={firstName} onChangeText={setFirstName} placeholder="Аты" autoComplete="given-name" style={styles.input} />
        <TextInput value={lastName} onChangeText={setLastName} placeholder="Фамилиясы" autoComplete="family-name" style={styles.input} />
        <TextInput value={phone} onChangeText={setPhone} placeholder="Телефон (милдеттүү эмес)" keyboardType="phone-pad" style={styles.input} />
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" style={styles.input} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Сырсөз (кеминде 8 белги)" autoComplete="new-password" secureTextEntry style={styles.input} />
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Pressable style={[styles.button, loading && styles.disabled]} onPress={() => void handleRegister()} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Катталууда..." : "Катталуу"}</Text>
        </Pressable>
        <Link href={{ pathname: "/auth/login", params: { role } }} style={styles.link}>Бүртгэлтэй юу? Нэвтрэх</Link>
        <Pressable onPress={() => router.replace("/auth" as never)}><Text style={styles.back}>Башка ролду тандоо</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFC", padding: 20 },
  card: { width: "100%", maxWidth: 420, gap: 12, backgroundColor: "#FFFFFF", borderRadius: 16, padding: 24 },
  title: { fontSize: 24, fontWeight: "800", color: "#0F172A", textAlign: "center", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, paddingHorizontal: 14, height: 48, color: "#0F172A" },
  button: { height: 48, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
  link: { color: "#2563EB", textAlign: "center", paddingVertical: 4 },
  back: { color: "#64748B", textAlign: "center", paddingVertical: 4 },
  error: { color: "#DC2626", textAlign: "center" },
  message: { color: "#16A34A", textAlign: "center" },
});
