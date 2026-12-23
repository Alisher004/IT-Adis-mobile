import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, CourseCard, EmptyState, Loader, Screen, ScreenHeader, SegmentedControl } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { myCourses } from '../../student/api';
import { countByStatus } from '../../student/logic';
import type { CourseStatus, MyCourse } from '../../student/types';
import { spacing } from '../../theme/tokens';

export default function CoursesScreen() {
  const { t } = useI18n();
  const [courses, setCourses] = useState<MyCourse[]>([]);
  const [tab, setTab] = useState<CourseStatus>('active');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setCourses(await myCourses());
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

  const counts = countByStatus(courses);
  const shown = courses.filter((c) => c.status === tab);
  const tabs: CourseStatus[] = ['active', 'finished', 'locked'];

  return (
    <Screen>
      <ScreenHeader title={t('courses.title')} align="start" />
      <SegmentedControl
        label={t('courses.title')}
        value={tab}
        onChange={setTab}
        options={tabs.map((value) => ({ value, label: `${t(`courses.${value}` as 'courses.active')} (${counts[value]})` }))}
      />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : shown.length === 0 ? (
        <EmptyState icon="school" title={t(`courses.empty${tab[0].toUpperCase()}${tab.slice(1)}` as 'courses.emptyActive')} />
      ) : (
        <View style={styles.list}>
          {shown.map((c) => (
            <CourseCard
              key={c.course_id}
              course={c}
              onContinue={() => router.push(`/lesson/${c.next_lesson}`)}
              onOpen={() => router.push(`/course/${c.course_id}`)}
              onAssignments={() => router.push('/homework')}
            />
          ))}
        </View>
      )}
      <View style={styles.links}>
        <View style={styles.flex}>
          <Button title={t('home.tests')} icon="quiz" variant="secondary" onPress={() => router.push('/tests')} />
        </View>
        <View style={styles.flex}>
          <Button title={t('cert.title')} icon="ribbon" variant="secondary" onPress={() => router.push('/certificates')} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.lg }, links: { flexDirection: 'row', gap: spacing.sm }, flex: { flex: 1 } });
