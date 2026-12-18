import { router } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

export default function ParentHomeScreen() {
  const { signOut } = useAuth();

  return (
    <RoleGuard allowedRoles={["parent"]}>
      <AppScreen>
        <DashboardHeader title="Ата-эне кабинети" subtitle="IT-ADIS окуу платформасы" />
        <AppCard>
          <Text style={styles.title}>Кош келиңиз!</Text>
          <Text style={styles.copy}>
            Бул аккаунт ата-энелер үчүн. Окуучунун аккаунту менен кирүү үчүн кайра чыгып, “Студент” ролун тандаңыз.
          </Text>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={() => void signOut().then(() => router.replace("/auth" as never))}
          >
            <Text style={styles.buttonText}>Чыгуу</Text>
          </Pressable>
        </AppCard>
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  title: { color: "#0F172A", fontSize: 20, fontWeight: "900" },
  copy: { color: "#64748B", marginTop: 8, lineHeight: 22 },
  button: { minHeight: 44, marginTop: 18, borderRadius: 10, backgroundColor: "#2563EB", alignItems: "center", justifyContent: "center" },
  buttonText: { color: "#FFFFFF", fontWeight: "800" },
});
