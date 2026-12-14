import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

export function DashboardHeader({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const isDark = useColorScheme() === "dark";

  return (
    <View style={styles.header}>
      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}>
          {title}
        </Text>
        <Text
          style={[styles.subtitle, { color: isDark ? "#94A3B8" : "#64748B" }]}
        >
          {subtitle}
        </Text>
      </View>

      {actionLabel && onAction ? (
        <Pressable
          style={[
            styles.action,
            { borderColor: isDark ? "#334155" : "#CBD5E1" },
          ]}
          onPress={onAction}
        >
          <Text
            style={[
              styles.actionText,
              { color: isDark ? "#F8FAFC" : "#2563EB" },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  textBlock: { flex: 1 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 14, marginTop: 4 },
  action: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { fontSize: 13, fontWeight: "800" },
});
