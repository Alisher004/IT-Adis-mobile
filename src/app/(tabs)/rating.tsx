import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, EmptyState, Icon, Loader, RankRow, Screen, ScreenHeader, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { leaderboard, myRating } from '../../rating/api';
import { formatPoints } from '../../rating/format';
import type { LeaderRow, MyRating } from '../../rating/types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';

export default function RatingScreen() {
  const { t, gap } = useI18n();
  const { colors } = useTheme();
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [mine, setMine] = useState<MyRating | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [top, me] = await Promise.all([leaderboard(), myRating()]);
      setRows(top);
      setMine(me);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <Screen>
      <ScreenHeader title={t('rating.title')} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : (
        <>
          {mine ? (
            <View style={[styles.summary, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <View style={styles.summaryText}>
                <Text variant="label" style={{ color: colors.primary }}>
                  {t('rating.yourPlace')}
                </Text>
                <Text variant="title">{`#${mine.rank} ${t('rating.place')} • ${formatPoints(mine.points)} ${t('rating.points')}`}</Text>
                {mine.points_to_next != null ? (
                  <Text tone="muted">{gap(mine.rank - 1, formatPoints(mine.points_to_next))}</Text>
                ) : null}
              </View>
              <Icon name="trophy" size={40} color={colors.trophy} />
            </View>
          ) : null}
          {rows.length === 0 ? (
            <EmptyState icon="trophy" title={t('rating.empty')} description={t('rating.emptyText')} />
          ) : (
            <View style={styles.list}>
              {rows.map((row) => (
                <RankRow key={row.rank} row={row} />
              ))}
            </View>
          )}
          <Text variant="caption" tone="muted">
            {t('rating.rules')}
          </Text>
          <Button title={t('settings.feedbackLink')} icon="chat" onPress={() => router.push('/feedback')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  summaryText: { flex: 1, gap: spacing.xs },
  list: { gap: spacing.sm },
});
