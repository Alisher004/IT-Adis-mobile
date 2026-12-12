import { StyleSheet, Text, View } from "react-native";

import type { CourseStat } from "@/features/analytics/types/analytics.types";

export function CourseBarChart({ data }: { data: CourseStat[] }) {
  const maxValue = Math.max(...data.map((item) => item.enrolled_students), 1);

  if (data.length === 0) {
    return <Text style={styles.empty}>Курстар боюнча маалымат жок</Text>;
  }

  return (
    <View style={styles.container}>
      {data.map((item) => (
        <View key={item.id} style={styles.row}>
          <View style={styles.labelRow}>
            <Text numberOfLines={1} style={styles.label}>
              {item.title}
            </Text>
            <Text style={styles.value}>{item.enrolled_students}</Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.max((item.enrolled_students / maxValue) * 100, item.enrolled_students ? 3 : 0)}%`,
                },
              ]}
            />
          </View>
          <Text style={styles.completed}>
            {item.completed_students} курсту аяктаган
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 18 },
  row: { gap: 7 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  label: { flex: 1, color: "#0F172A", fontSize: 13, fontWeight: "700" },
  value: { color: "#2563EB", fontSize: 13, fontWeight: "800" },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  fill: { height: 10, borderRadius: 5, backgroundColor: "#2563EB" },
  completed: { color: "#64748B", fontSize: 12 },
  empty: {
    height: 140,
    textAlign: "center",
    textAlignVertical: "center",
    color: "#64748B",
  },
});
