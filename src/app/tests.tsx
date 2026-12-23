import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Loader, Screen, ScreenHeader, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { myTests } from '../student/api';
import { safeUrl } from '../student/logic';
import type { CourseTest } from '../student/types';
import { spacing } from '../theme/tokens';

export default function TestsScreen() {
  const { t } = useI18n();
  const [rows, setRows] = useState<CourseTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setRows(await myTests());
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
      <ScreenHeader title={t('tests.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : rows.length === 0 ? (
        <EmptyState icon="quiz" title={t('tests.empty')} description={t('tests.emptyText')} />
      ) : (
        <View style={styles.list}>
          {rows.map((r) => {
            const url = safeUrl(r.url);
            return (
              <Card key={r.test_id} style={styles.card}>
                <Text variant="heading">{r.title}</Text>
                <Text tone="muted">{r.course_title}</Text>
                {url ? <Button title={t('tests.start')} icon="open" onPress={() => void Linking.openURL(url)} /> : <Text tone="danger">{t('tests.badLink')}</Text>}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: spacing.md }, card: { gap: spacing.sm } });
