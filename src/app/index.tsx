import { Link } from "expo-router";
import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";

export default function HomeScreen() {
  const isDark = useColorScheme() === "dark";
  const { width } = useWindowDimensions();
  const compact = width < 720;

  return (
    <AppScreen>
      <View style={[styles.hero, compact && styles.heroCompact]}>
        <View style={styles.heroCopy}>
          <Text style={[styles.eyebrow, { color: "#2563EB" }]}>
            IT-ADIS LEARNING CENTER
          </Text>
          <Text
            style={[
              styles.heroTitle,
              { color: isDark ? "#F8FAFC" : "#0F172A" },
            ]}
          >
            Аймактык IT билим, реалдуу өнүгүү.
          </Text>
          <Text
            style={[styles.heroText, { color: isDark ? "#94A3B8" : "#64748B" }]}
          >
            Курстар, мугалимдер, тапшырмалар жана окуу прогресси — бир мобилдик
            жана веб платформада.
          </Text>

          <View style={styles.actions}>
            <Link href={"/courses" as never} asChild>
              <Pressable style={styles.primaryButton}>
                <Text style={styles.primaryText}>Курстарды көрүү</Text>
              </Pressable>
            </Link>
            <Link href={"/auth" as never} asChild>
              <Pressable style={styles.primaryButton}>
                <Text style={styles.primaryText}>Катталуу</Text>
              </Pressable>
            </Link>
            <Link href={"/auth" as never} asChild>
              <Pressable
                style={StyleSheet.flatten([
                  styles.secondaryButton,
                  { borderColor: isDark ? "#334155" : "#CBD5E1" },
                ])}
              >
                <Text
                  style={[
                    styles.secondaryText,
                    { color: isDark ? "#F8FAFC" : "#2563EB" },
                  ]}
                >
                  Кирүү
                </Text>
              </Pressable>
            </Link>
            <Link href={"/news" as never} asChild>
              <Pressable style={styles.secondaryButton}>
                <Text
                  style={[
                    styles.secondaryText,
                    { color: isDark ? "#F8FAFC" : "#2563EB" },
                  ]}
                >
                  Жаңылыктар
                </Text>
              </Pressable>
            </Link>
            <Link href={"/support" as never} asChild>
              <Pressable style={styles.secondaryButton}>
                <Text style={[styles.secondaryText, { color: isDark ? "#F8FAFC" : "#2563EB" }]}>Колдоо жана пикир</Text>
              </Pressable>
            </Link>
          </View>
        </View>

        <View
          style={[
            styles.heroPanel,
            { backgroundColor: isDark ? "#1E293B" : "#DBEAFE" },
          ]}
        >
          <Text
            style={[
              styles.panelLabel,
              { color: isDark ? "#93C5FD" : "#1D4ED8" },
            ]}
          >
            Бүгүнкү окуу
          </Text>
          <Text
            style={[
              styles.panelTitle,
              { color: isDark ? "#F8FAFC" : "#1E3A8A" },
            ]}
          >
            Курс программасы жана прогресс
          </Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text
          style={[
            styles.sectionTitle,
            { color: isDark ? "#F8FAFC" : "#0F172A" },
          ]}
        >
          IT-Adis платформасы
        </Text>
        <Text
          style={[
            styles.sectionSubtitle,
            { color: isDark ? "#94A3B8" : "#64748B" },
          ]}
        >
          Ар бир рол үчүн атайын кабинет
        </Text>
      </View>

      <View style={styles.featureGrid}>
        <AppCard>
          <Text
            style={[
              styles.featureTitle,
              { color: isDark ? "#F8FAFC" : "#0F172A" },
            ]}
          >
            Студент
          </Text>
          <Text
            style={[
              styles.featureText,
              { color: isDark ? "#94A3B8" : "#64748B" },
            ]}
          >
            Курстар, сабактар, тапшырмалар жана баалар.
          </Text>
        </AppCard>
        <AppCard>
          <Text
            style={[
              styles.featureTitle,
              { color: isDark ? "#F8FAFC" : "#0F172A" },
            ]}
          >
            Мугалим
          </Text>
          <Text
            style={[
              styles.featureText,
              { color: isDark ? "#94A3B8" : "#64748B" },
            ]}
          >
            Студенттер, сабактар, текшерүү жана баа.
          </Text>
        </AppCard>
        <AppCard>
          <Text
            style={[
              styles.featureTitle,
              { color: isDark ? "#F8FAFC" : "#0F172A" },
            ]}
          >
            Админ
          </Text>
          <Text
            style={[
              styles.featureText,
              { color: isDark ? "#94A3B8" : "#64748B" },
            ]}
          >
            Колдонуучулар, курстар, төлөмдөр жана аналитика.
          </Text>
        </AppCard>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 16,
    minHeight: 280,
  },
  heroCompact: { flexDirection: "column" },
  heroCopy: { flex: 1.25, justifyContent: "center", gap: 12 },
  eyebrow: { fontSize: 12, fontWeight: "900", letterSpacing: 1.2 },
  heroTitle: { maxWidth: 620, fontSize: 42, lineHeight: 48, fontWeight: "900" },
  heroText: { maxWidth: 600, fontSize: 16, lineHeight: 24 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  primaryButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
  secondaryButton: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { fontWeight: "800" },
  heroPanel: {
    flex: 0.75,
    minHeight: 220,
    borderRadius: 20,
    padding: 24,
    justifyContent: "flex-end",
    gap: 8,
  },
  panelLabel: { fontSize: 12, fontWeight: "800" },
  panelTitle: { fontSize: 22, lineHeight: 28, fontWeight: "900" },
  sectionHeader: { gap: 4, marginTop: 8 },
  sectionTitle: { fontSize: 22, fontWeight: "900" },
  sectionSubtitle: { fontSize: 14 },
  featureGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  featureTitle: { fontSize: 17, fontWeight: "900" },
  featureText: { marginTop: 8, color: "#64748B", lineHeight: 21 },
});
