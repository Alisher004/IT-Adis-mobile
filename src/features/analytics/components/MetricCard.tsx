import { StyleSheet, Text, View } from "react-native";

export function MetricCard({
  label,
  value,
  accent = "#2563EB",
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <View style={styles.card}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 112,
    flexBasis: 180,
    flexGrow: 1,
    maxWidth: 260,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 18,
  },
  accent: { width: 36, height: 4, borderRadius: 2, marginBottom: 18 },
  label: { color: "#64748B", fontSize: 13, fontWeight: "600" },
  value: { color: "#0F172A", fontSize: 28, fontWeight: "800", marginTop: 6 },
});
