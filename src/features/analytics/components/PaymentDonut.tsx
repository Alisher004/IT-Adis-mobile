import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import type { PaymentStat } from "@/features/analytics/types/analytics.types";

const COLORS: Record<PaymentStat["status"], string> = {
  completed: "#16A34A",
  pending: "#F59E0B",
  failed: "#DC2626",
  refunded: "#64748B",
};

export function PaymentDonut({ data }: { data: PaymentStat[] }) {
  const total = data.reduce((sum, item) => sum + Number(item.payment_count), 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return <Text style={styles.empty}>Төлөм маалыматтары жок</Text>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.chartWrap}>
        <Svg width={150} height={150}>
          <Circle
            cx={75}
            cy={75}
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={18}
          />
          {data.map((item, index) => {
            const segment =
              (Number(item.payment_count) / total) * circumference;
            const currentOffset = data
              .slice(0, index)
              .reduce(
                (sum, previous) =>
                  sum +
                  (Number(previous.payment_count) / total) * circumference,
                0,
              );
            return (
              <Circle
                key={item.status}
                cx={75}
                cy={75}
                r={radius}
                fill="none"
                stroke={COLORS[item.status]}
                strokeWidth={18}
                strokeLinecap="butt"
                strokeDasharray={`${segment} ${circumference - segment}`}
                strokeDashoffset={-currentOffset}
                rotation="-90"
                origin="75,75"
              />
            );
          })}
        </Svg>
        <View style={styles.center}>
          <Text style={styles.total}>{total}</Text>
          <Text style={styles.centerLabel}>төлөм</Text>
        </View>
      </View>

      <View style={styles.legend}>
        {data.map((item) => (
          <View key={item.status} style={styles.legendRow}>
            <View
              style={[styles.dot, { backgroundColor: COLORS[item.status] }]}
            />
            <Text style={styles.legendLabel}>{item.status}</Text>
            <Text style={styles.legendValue}>{item.payment_count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: 18 },
  chartWrap: {
    width: 150,
    height: 150,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { position: "absolute", alignItems: "center" },
  total: { color: "#0F172A", fontSize: 24, fontWeight: "800" },
  centerLabel: { color: "#64748B", fontSize: 12 },
  legend: { width: "100%", maxWidth: 280, gap: 8 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendLabel: { flex: 1, color: "#475569", textTransform: "capitalize" },
  legendValue: { color: "#0F172A", fontWeight: "800" },
  empty: {
    height: 150,
    textAlign: "center",
    textAlignVertical: "center",
    color: "#64748B",
  },
});
