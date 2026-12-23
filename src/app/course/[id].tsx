import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card, EmptyState, Icon, Loader, Screen, ScreenHeader, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { courseLessons } from '../../student/api';
import type { LessonRow } from '../../student/types';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { colors } = useTheme();
  const [rows, setRows] = useState<LessonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setRows(await courseLessons(id));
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

  return (
    <Screen>
      <ScreenHeader title={t('courses.lessons')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/courses'))} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : rows.length === 0 ? (
        <EmptyState icon="school" title={t('courses.noLessons')} />
      ) : (
        <View style={styles.list}>
          {rows.map((l) => (
            <Pressable key={l.lesson_id} accessibilityRole="button" accessibilityLabel={l.title} onPress={() => router.push(`/lesson/${l.lesson_id}`)}>
              <Card style={styles.row}>
                <Icon name={l.done ? 'check' : 'play'} size={l.done ? 26 : 22} color={l.done ? colors.status.accepted.fg : colors.textMuted} />
                <Text style={styles.flex}>{`${l.lesson_no}. ${l.title}`}</Text>
                <Icon name="chevron" color={colors.textMuted} />
              </Card>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.sm }, row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md }, flex: { flex: 1 } });
