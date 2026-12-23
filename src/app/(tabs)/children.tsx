import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Button, Card, EmptyState, Icon, Loader, ProgressBar, Screen, ScreenHeader, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { myChildren } from '../../parent/api';
import type { Child } from '../../parent/types';
import { formatPoints } from '../../rating/format';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export default function ChildrenScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [kids, setKids] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setKids(await myChildren());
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
      <ScreenHeader title={t('children.title')} align="start" />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : (
        <>
          {kids.length === 0 ? (
            <EmptyState icon="people" title={t('children.empty')} description={t('children.emptyText')} />
          ) : (
            <View style={styles.list}>
              {kids.map((k) => (
                <Pressable key={k.student_id} accessibilityRole="button" accessibilityLabel={k.full_name} onPress={() => router.push(`/child/${k.student_id}`)}>
                  <Card style={styles.card}>
                    <Avatar name={k.full_name} size={56} />
                    <View style={styles.flex}>
                      <Text variant="heading" numberOfLines={1}>
                        {k.full_name}
                      </Text>
                      <Text tone="muted" numberOfLines={1}>
                        {`${formatPoints(k.points)} ${t('child.score')}${k.rank ? ` • #${k.rank} ${t('children.place')}` : ''}`}
                      </Text>
                      <ProgressBar value={k.progress} label={t('child.progress')} />
                    </View>
                    <Icon name="chevron" color={colors.textMuted} />
                  </Card>
                </Pressable>
              ))}
            </View>
          )}
          <Button title={t('children.add')} icon="add" onPress={() => router.push('/link-child')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: spacing.xs },
});
