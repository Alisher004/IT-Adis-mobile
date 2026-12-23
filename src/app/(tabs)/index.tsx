import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '../../auth/AuthProvider';
import { Button, EmptyState, GradientCard, Loader, ProgressBar, QuickAction, Screen, ScreenHeader, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { myRating } from '../../rating/api';
import { formatPoints } from '../../rating/format';
import type { MyRating } from '../../rating/types';
import { myCourses } from '../../student/api';
import { continueTarget, overallProgress } from '../../student/logic';
import type { MyCourse } from '../../student/types';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

/** Студенттин башкы экраны: жалпы прогресс, улантуу, тез өтүүлөр. Бардык сандар серверден. */
export default function HomeScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { profile } = useAuth();
  const [courses, setCourses] = useState<MyCourse[]>([]);
  const [rating, setRating] = useState<MyRating | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [list, mine] = await Promise.all([myCourses(), myRating()]);
      setCourses(list);
      setRating(mine);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (profile?.role === 'student') void load();
    }, [load, profile?.role]),
  );

  if (profile?.role === 'parent') return <Redirect href="/children" />;
  if (profile && profile.role !== 'student') return <Screen>{null}</Screen>;

  const first = (profile?.full_name ?? '').trim().split(/\s+/)[0];
  const overall = overallProgress(courses);
  const next = continueTarget(courses);
  const on = colors.onGradient;

  return (
    <Screen>
      <ScreenHeader title={first ? `${t('home.hello')}, ${first}!` : t('home.hello')} align="start" />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : courses.length === 0 ? (
        <EmptyState icon="school" title={t('home.noCourses')} description={t('home.noCoursesText')} />
      ) : (
        <>
          <GradientCard>
            <Text variant="label" style={{ color: on }}>
              {t('home.overall')}
            </Text>
            <Text variant="title" style={{ color: on, fontVariant: ['tabular-nums'] }}>{`${overall.percent}%`}</Text>
            <Text style={{ color: on }}>{`${overall.done} / ${overall.total} ${t('home.lessonsDone')}`}</Text>
            <ProgressBar value={overall.percent} label={t('home.overall')} />
            <View style={styles.stats}>
              <Text variant="label" style={{ color: on }}>{`${t('home.points')}: ${formatPoints(rating?.points ?? 0)}`}</Text>
              <Text variant="label" style={{ color: on }}>{`${t('home.place')}: ${rating ? `#${rating.rank}` : '—'}`}</Text>
            </View>
          </GradientCard>
          {next ? (
            <Button title={`${t('home.continue')}: ${next.title}`} icon="play" onPress={() => router.push(`/lesson/${next.next_lesson}`)} />
          ) : null}
        </>
      )}
      <View style={styles.actions}>
        <QuickAction icon="quiz" label={t('home.tests')} onPress={() => router.push('/tests')} />
        <QuickAction icon="ribbon" label={t('home.achievements')} onPress={() => router.push('/achievements')} />
        <QuickAction icon="homework" label={t('home.homework')} onPress={() => router.push('/homework')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: spacing.md },
});
