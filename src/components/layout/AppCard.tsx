import type { ReactNode } from "react";
import {
  StyleSheet,
  useColorScheme,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

export function AppCard({
  children,
  compact = false,
  style,
}: {
  children: ReactNode;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isDark = useColorScheme() === "dark";

  return (
    <View
      style={[
        styles.card,
        compact && styles.compact,
        {
          backgroundColor: isDark ? "#1E293B" : "#FFFFFF",
          borderColor: isDark ? "#334155" : "#E2E8F0",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: 180,
    flexGrow: 1,
    maxWidth: 320,
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
  },
  compact: { padding: 14 },
});
