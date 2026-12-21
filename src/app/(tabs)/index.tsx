import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandHeader, EmptyState, GradientCard, ListRow, Loader, QuickAction, Screen, Text } from '../../components';
import { AddItemModal } from '../../data/AddItemModal';
import { useItems } from '../../data/ItemsProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export default function HomeScreen() {
  const { t, records } = useI18n();
  const { colors } = useTheme();
  const { items } = useItems();
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const onGradient = { color: colors.onGradient };

  // Loader'ди көрсөтүү үчүн жасалма жүктөө.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <Screen>
      <BrandHeader />
      <Text variant="title" accessibilityRole="header">
        {t('home.title')}
      </Text>

      <GradientCard>
        <Text variant="label" style={onGradient}>
          {t('home.total')}
        </Text>
        <Text variant="title" style={onGradient}>
          {records(items.length)}
        </Text>
        <Text variant="caption" style={onGradient}>
          {t('home.subtitle')}
        </Text>
      </GradientCard>

      <View style={styles.actions}>
        <QuickAction icon="add" label={t('common.add')} onPress={() => setFormOpen(true)} />
        <QuickAction icon="list" label={t('tabs.list')} onPress={() => router.push('/list')} />
        <QuickAction icon="refresh" label={t('home.refresh')} onPress={() => setLoading(true)} />
        <QuickAction icon="settings" label={t('tabs.settings')} onPress={() => router.push('/settings')} />
      </View>

      <Text variant="heading">{t('home.recent')}</Text>
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : items.length === 0 ? (
        <EmptyState title={t('list.emptyTitle')} description={t('list.emptyText')} />
      ) : (
        <View style={styles.rows}>
          {items.slice(0, 3).map((item) => (
            <ListRow key={item.id} title={'titleKey' in item ? t(item.titleKey) : item.title} />
          ))}
        </View>
      )}

      <AddItemModal visible={formOpen} onClose={() => setFormOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  rows: { gap: spacing.sm },
});
