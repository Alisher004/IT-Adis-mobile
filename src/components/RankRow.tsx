import { StyleSheet, View } from 'react-native';

import { useI18n } from '../i18n/I18nProvider';
import { formatPoints, initials } from '../rating/format';
import type { LeaderRow } from '../rating/types';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { Text } from './Text';

const mono = { fontVariant: ['tabular-nums' as const] };

export function RankRow({ row }: { row: LeaderRow }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const me = row.is_me;
  const fg = me ? colors.onPrimary : colors.text;
  const muted = me ? colors.onPrimary : colors.textMuted;
  const gold = row.rank === 1;
  return (
    <View
      accessible
      accessibilityLabel={`${row.rank}. ${row.full_name}${me ? `, ${t('rating.you')}` : ''}. ${formatPoints(row.points)} ${t('rating.points')}, ${row.progress}% ${t('rating.progress')}`}
      style={[styles.row, { backgroundColor: me ? colors.primary : colors.surface, borderColor: me ? colors.primary : colors.border }]}
    >
      <View style={[styles.rank, gold && { backgroundColor: colors.gold.bg }]}>
        <Text variant="heading" style={{ color: gold ? colors.gold.fg : me ? colors.onPrimary : colors.primary }}>
          {row.rank}
        </Text>
      </View>
      <View style={[styles.avatar, { backgroundColor: me ? colors.onPrimary : colors.surfaceAlt }]}>
        <Text variant="label" style={{ color: me ? colors.primary : colors.text }}>
          {initials(row.full_name)}
        </Text>
      </View>
      <View style={styles.names}>
        <Text variant={me ? 'heading' : 'body'} numberOfLines={2} style={{ color: fg }}>
          {me ? `${row.full_name} (${t('rating.you')})` : row.full_name}
        </Text>
        <Text variant="caption" style={{ color: muted }}>{`${row.progress}% ${t('rating.progress')}`}</Text>
      </View>
      <Text variant="heading" style={[mono, { color: me ? colors.onPrimary : colors.status.accepted.fg }]}>
        {formatPoints(row.points)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  rank: { width: 36, height: 36, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 48, height: 48, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  names: { flex: 1 },
});
