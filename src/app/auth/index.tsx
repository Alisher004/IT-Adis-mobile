import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { UserRole } from "@/types/auth.types";

const roles: { value: UserRole; label: string; detail: string }[] = [
  { value: "student", label: "Студент", detail: "Курстарды окуу" },
  { value: "parent", label: "Ата-эне", detail: "Балаңыздын окуусун көзөмөлдөө" },
  { value: "teacher", label: "Мугалим", detail: "Курстарды башкаруу" },
  { value: "admin", label: "Админ", detail: "Платформаны башкаруу" },
];

export default function RoleSelectionScreen() {
  const [selectedRole, setSelectedRole] = useState<UserRole>("student");

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>IT-ADIS</Text>
        <Text style={styles.title}>Кирүү</Text>
        <Text style={styles.subtitle}>Улантуу үчүн ролуңузду тандаңыз.</Text>
        <View style={styles.roles}>
          {roles.map((role) => {
            const selected = selectedRole === role.value;
            return (
              <Pressable
                key={role.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setSelectedRole(role.value)}
                style={[styles.role, selected && styles.roleSelected]}
              >
                <Text style={[styles.roleTitle, selected && styles.selectedText]}>{role.label}</Text>
                <Text style={[styles.roleDetail, selected && styles.selectedDetail]}>{role.detail}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => router.push({ pathname: "/auth/login", params: { role: selectedRole } })}
        >
          <Text style={styles.buttonText}>Кирүү</Text>
        </Pressable>
        {selectedRole === "student" || selectedRole === "parent" ? (
          <Pressable
            accessibilityRole="button"
            style={styles.secondaryButton}
            onPress={() => router.push({ pathname: "/auth/register", params: { role: selectedRole } })}
          >
            <Text style={styles.secondaryText}>
              {selectedRole === "student" ? "Студент болуп катталуу" : "Ата-эне болуп катталуу"}
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.staffHint}>Мугалим жана админ аккаунтун админ түзөт.</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", backgroundColor: "#F8FAFC", padding: 20 },
  card: { width: "100%", maxWidth: 460, alignSelf: "center", gap: 12, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 24 },
  brand: { color: "#2563EB", textAlign: "center", fontSize: 13, fontWeight: "900", letterSpacing: 1.4 },
  title: { color: "#0F172A", textAlign: "center", fontSize: 28, fontWeight: "900" },
  subtitle: { color: "#64748B", textAlign: "center", marginBottom: 8 },
  roles: { gap: 8 },
  role: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 12, padding: 13 },
  roleSelected: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  roleTitle: { color: "#0F172A", fontWeight: "800" },
  selectedText: { color: "#1D4ED8" },
  roleDetail: { color: "#64748B", fontSize: 12, marginTop: 3 },
  selectedDetail: { color: "#1D4ED8" },
  button: { minHeight: 48, borderRadius: 11, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center", marginTop: 6 },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
  secondaryButton: { minHeight: 46, borderRadius: 11, borderWidth: 1, borderColor: "#CBD5E1", alignItems: "center", justifyContent: "center" },
  secondaryText: { color: "#2563EB", fontWeight: "800" },
  staffHint: { color: "#64748B", textAlign: "center", fontSize: 13 },
});
