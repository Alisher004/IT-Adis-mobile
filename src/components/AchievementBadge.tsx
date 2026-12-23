import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = { title: string; description: string; earned: boolean };

export function AchievementBadge({ title, description, earned }: Props) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${description}`}
      style={[styles.box, { backgroundColor: earned ? colors.status.accepted.bg : colors.surfaceAlt, borderColor: colors.border, opacity: earned ? 1 : 0.7 }]}
    >
      <Icon name={earned ? 'ribbon' : 'lock'} size={26} color={earned ? colors.trophy : colors.textMuted} />
      <View style={styles.text}>
        <Text variant="label">{title}</Text>
        <Text variant="caption" tone="muted">
          {description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  text: { flex: 1, gap: 2 },
});
