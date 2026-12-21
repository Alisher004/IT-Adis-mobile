import { Slot, router, usePathname } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, useColorScheme, useWindowDimensions, View } from "react-native";

import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import { useLanguage } from "@/i18n/LanguageContext";

const items = [
  { path: "/admin", key: "dashboard", icon: "⌂" },
  { path: "/admin/users", key: "users", icon: "◉" },
  { path: "/admin/courses", key: "courses", icon: "▤" },
  { path: "/admin/content", key: "content", icon: "▶" },
  { path: "/admin/assignments", key: "assignments", icon: "✓" },
  { path: "/admin/payments", key: "applications", icon: "₸" },
  { path: "/admin/news", key: "news", icon: "▣" },
  { path: "/admin/support", key: "support", icon: "?" },
  { path: "/admin/settings", key: "settings", icon: "⚙" },
  { path: "/admin/audit", key: "audit", icon: "◷" },
];

export default function AdminLayout() {
  const pathname = usePathname();
  const dark = useColorScheme() === "dark";
  const { width } = useWindowDimensions();
  const { signOut } = useAuth();
  const { t } = useLanguage();
  const compact = width < 900;
  const colors = {
    panel: dark ? "#111C31" : "#FFFFFF",
    text: dark ? "#E2E8F0" : "#334155",
    activeText: "#FFFFFF",
    border: dark ? "#243247" : "#E2E8F0",
  };

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <View style={[styles.shell, { flexDirection: compact ? "column" : "row" }]}>
        <View style={[styles.sidebar, compact ? styles.compactSidebar : styles.wideSidebar, { backgroundColor: colors.panel, borderColor: colors.border }]}>
          {!compact ? (
            <View style={styles.brandBlock}>
              <Text style={styles.brand}>IT-ADIS</Text>
              <Text style={[styles.brandCaption, { color: colors.text }]}>Админ панели</Text>
            </View>
          ) : null}
          <ScrollView horizontal={compact} showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.nav, compact && styles.compactNav]}>
            {items.map((item) => {
              const active = pathname === item.path || (item.path !== "/admin" && pathname.startsWith(`${item.path}/`));
              return (
                <Pressable
                  key={item.path}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => router.replace(item.path as never)}
                  style={[styles.navItem, active && styles.navItemActive]}
                >
                  <Text style={[styles.icon, { color: active ? colors.activeText : colors.text }]}>{item.icon}</Text>
                  <Text numberOfLines={1} style={[styles.navLabel, { color: active ? colors.activeText : colors.text }]}>{t[item.key as keyof typeof t]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {compact ? (
            <Pressable style={styles.compactSignOut} onPress={() => void signOut().then(() => router.replace("/auth" as never))}>
              <Text style={styles.compactSignOutText}>Чыгуу</Text>
            </Pressable>
          ) : null}
          {!compact ? (
            <Pressable style={styles.signOut} onPress={() => void signOut().then(() => router.replace("/auth" as never))}>
              <Text style={[styles.signOutText, { color: colors.text }]}>Чыгуу</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.content}><Slot /></View>
      </View>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: "#F8FAFC" },
  sidebar: { borderColor: "#E2E8F0" },
  wideSidebar: { width: 252, borderRightWidth: 1, paddingHorizontal: 14, paddingVertical: 20 },
  compactSidebar: { borderBottomWidth: 1, paddingVertical: 8 },
  brandBlock: { paddingHorizontal: 12, marginBottom: 24 },
  brand: { color: "#2563EB", fontSize: 16, fontWeight: "900", letterSpacing: 1.1 },
  brandCaption: { marginTop: 4, fontSize: 13, fontWeight: "700" },
  nav: { gap: 6, flexGrow: 1 },
  compactNav: { paddingHorizontal: 10 },
  navItem: { minHeight: 44, borderRadius: 10, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 10 },
  navItemActive: { backgroundColor: "#2563EB" },
  icon: { width: 18, textAlign: "center", fontSize: 16, fontWeight: "800" },
  navLabel: { fontSize: 12, fontWeight: "700" },
  signOut: { marginTop: 12, borderTopWidth: 1, borderColor: "#E2E8F0", padding: 14 },
  signOutText: { fontWeight: "800" },
  compactSignOut: { alignSelf: "flex-end", minHeight: 40, justifyContent: "center", paddingHorizontal: 16 },
  compactSignOutText: { color: "#DC2626", fontWeight: "800" },
  content: { flex: 1, minWidth: 0 },
});
