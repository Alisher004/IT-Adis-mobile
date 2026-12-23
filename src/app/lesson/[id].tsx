import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Loader, ProgressBar, Screen, ScreenHeader, StatusChip, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { lessonDetail, setLessonDone } from '../../student/api';
import { safeUrl } from '../../student/logic';
import type { LessonDetail } from '../../student/types';
import { spacing } from '../../theme/tokens';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setLesson(await lessonDetail(id));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const toggle = async () => {
    if (!lesson) return;
    setBusy(true);
    setSaveError(false);
    try {
      // Жаңы санды сервер кайтарат: клиент өзү эсептебейт.
      const p = await setLessonDone(lesson.lesson_id, !lesson.done);
      setLesson({ ...lesson, done: !lesson.done, done_lessons: p.done_lessons, total_lessons: p.total_lessons });
    } catch {
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  const video = safeUrl(lesson?.video_url);
  const percent = lesson && lesson.total_lessons ? Math.round((100 * lesson.done_lessons) / lesson.total_lessons) : 0;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/courses'));

  return (
    <Screen>
      <ScreenHeader title={lesson?.course_title ?? t('courses.lessons')} onBack={back} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : !lesson ? (
        <EmptyState icon="lock" title={t('lesson.notFound')} actionTitle={t('hw.back')} onAction={back} />
      ) : (
        <>
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text variant="label" tone="muted">{`${lesson.lesson_no} / ${lesson.total_lessons}`}</Text>
              {lesson.done ? <StatusChip status="accepted" label={t('lesson.done')} /> : null}
            </View>
            <Text variant="heading">{lesson.title}</Text>
            {lesson.content ? <Text tone="muted">{lesson.content}</Text> : null}
          </Card>
          {video ? (
            <Button title={lesson.done ? t('lesson.rewatch') : t('lesson.watch')} icon="video" onPress={() => void Linking.openURL(video)} />
          ) : (
            <Text tone="muted">{t('lesson.noVideo')}</Text>
          )}
          <Button
            title={lesson.done ? t('lesson.markUndone') : t('lesson.markDone')}
            icon={lesson.done ? undefined : 'check'}
            variant={lesson.done ? 'secondary' : 'primary'}
            onPress={toggle}
            loading={busy}
          />
          {saveError ? <Text tone="danger" accessibilityLiveRegion="polite">{t('lesson.saveError')}</Text> : null}
          <Text variant="caption" tone="muted">{`${lesson.done_lessons} / ${lesson.total_lessons} ${t('courses.done')} • ${percent}%`}</Text>
          <ProgressBar value={percent} label={t('home.overall')} />
          <Button title={t('courses.lessons')} variant="ghost" onPress={() => router.push(`/course/${lesson.course_id}`)} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { gap: spacing.sm }, row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } });
