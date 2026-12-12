import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Polyline,
  Text as SvgText,
} from "react-native-svg";

import type { MonthlyRevenue } from "@/features/analytics/types/analytics.types";

export function RevenueLineChart({ data }: { data: MonthlyRevenue[] }) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(280, Math.min(width - 64, 760));
  const chartHeight = 220;
  const padding = 32;
  const revenues = data.map((item) => Number(item.revenue));
  const maxRevenue = Math.max(...revenues, 1);

  const points = data
    .map((item, index) => {
      const x =
        padding +
        (data.length <= 1
          ? 0
          : (index * (chartWidth - padding * 2)) / (data.length - 1));
      const y =
        chartHeight -
        padding -
        (Number(item.revenue) / maxRevenue) * (chartHeight - padding * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <View>
      {data.length === 0 ? (
        <Text style={styles.empty}>Маалымат жок</Text>
      ) : (
        <Svg width={chartWidth} height={chartHeight}>
          {[0, 1, 2, 3].map((grid) => {
            const y = padding + grid * ((chartHeight - padding * 2) / 3);
            return (
              <Line
                key={grid}
                x1={padding}
                x2={chartWidth - padding}
                y1={y}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
            );
          })}
          {points ? (
            <Polyline
              points={points}
              fill="none"
              stroke="#2563EB"
              strokeWidth={3}
            />
          ) : null}
          {data.map((item, index) => {
            const x =
              padding +
              (data.length <= 1
                ? 0
                : (index * (chartWidth - padding * 2)) / (data.length - 1));
            const y =
              chartHeight -
              padding -
              (Number(item.revenue) / maxRevenue) * (chartHeight - padding * 2);
            return (
              <G key={item.month}>
                <Circle cx={x} cy={y} r={4} fill="#2563EB" />
                <SvgText
                  x={x}
                  y={chartHeight - 8}
                  fill="#64748B"
                  fontSize={10}
                  textAnchor="middle"
                >
                  {item.month.slice(5)}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    height: 220,
    textAlign: "center",
    textAlignVertical: "center",
    color: "#64748B",
  },
});
