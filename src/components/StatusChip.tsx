import { StyleSheet, View } from 'react-native';

import { useI18n } from '../i18n/I18nProvider';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, type StatusKey } from '../theme/tokens';
import { Text } from './Text';

export function StatusChip({ status, label }: { status: StatusKey; label?: string }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { bg, fg } = colors.status[status];
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text variant="label" style={[styles.text, { color: fg }]}>
        {label ?? t(`status.${status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', maxWidth: 160, paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radius.full },
  text: { textAlign: 'center' },
});
