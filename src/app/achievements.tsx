import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AchievementBadge, EmptyState, Loader, Screen, ScreenHeader, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import type { Achievement } from '../parent/types';
import { myAchievements } from '../student/api';
import { spacing } from '../theme/tokens';

const ORDER = ['first_lesson', 'course_done', 'first_accepted', 'five_accepted', 'perfect_score', 'top3', 'all_done'];

export default function AchievementsScreen() {
  const { t } = useI18n();
  const [rows, setRows] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const data = await myAchievements();
      setRows([...data].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)));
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

  const earned = rows.filter((r) => r.earned).length;
  return (
    <Screen>
      <ScreenHeader title={t('achievements.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : (
        <>
          <Text variant="heading">{`${earned} / ${rows.length} ${t('achievements.count')}`}</Text>
          <View style={styles.list}>
            {rows.map((a) => (
              <AchievementBadge key={a.key} earned={a.earned} title={t(`ach.${a.key}` as 'ach.top3')} description={t(`ach.${a.key}.d` as 'ach.top3.d')} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.sm } });
