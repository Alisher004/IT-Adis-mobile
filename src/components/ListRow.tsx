import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = { title: string; deleteLabel?: string; onDelete?: () => void };

export function ListRow({ title, deleteLabel, onDelete }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.bubble, { backgroundColor: colors.surfaceAlt }]}>
        <Icon name="item" size={20} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={deleteLabel} onPress={onDelete} style={styles.action}>
          <Icon name="trash" size={20} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  bubble: { width: 40, height: 40, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
  action: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
});
