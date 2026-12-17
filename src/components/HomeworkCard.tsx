import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, type StatusKey } from '../theme/tokens';
import { StatusChip } from './StatusChip';
import { Text } from './Text';

type Props = { title: string; subtitle: string; status?: StatusKey; onPress: () => void };

export function HomeworkCard({ title, subtitle, status, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, pressed && styles.pressed]}
    >
      <View style={styles.texts}>
        <Text variant="heading">{title}</Text>
        <Text variant="body" tone="muted">
          {subtitle}
        </Text>
      </View>
      {status ? <StatusChip status={status} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  texts: { flex: 1, gap: spacing.xs },
  pressed: { opacity: 0.8 },
});
