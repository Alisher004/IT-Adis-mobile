import type { ReactNode } from "react";
import {
  ScrollView,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function AppScreen({
  children,
  scroll = true,
}: {
  children: ReactNode;
  scroll?: boolean;
}) {
  const scheme = useColorScheme();
  const { width } = useWindowDimensions();
  const isDark = scheme === "dark";
  const compact = width < 720;

  const content = (
    <View style={[styles.content, compact && styles.contentCompact]}>
      {children}
    </View>
  );

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? "#0F172A" : "#F8FAFC" },
      ]}
    >
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll}>{content}</ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flexGrow: 1 },
  content: {
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    gap: 18,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  contentCompact: { paddingHorizontal: 16 },
});
