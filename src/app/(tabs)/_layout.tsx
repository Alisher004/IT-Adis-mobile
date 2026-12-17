import { Redirect, Tabs } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';
import { Icon } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { useResponsive } from '../../layout/useResponsive';
import { useTheme } from '../../theme/ThemeProvider';

export default function TabsLayout() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const { isExpanded } = useResponsive();
  const { session, loading } = useAuth();

  if (loading) return null;
  if (!session) return <Redirect href="/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: isExpanded ? 'left' : 'bottom',
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderColor: colors.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: ({ color }) => <Icon name="home" color={String(color)} /> }} />
      <Tabs.Screen name="homework" options={{ title: t('tabs.homework'), tabBarIcon: ({ color }) => <Icon name="homework" color={String(color)} /> }} />
      <Tabs.Screen name="list" options={{ title: t('tabs.list'), tabBarIcon: ({ color }) => <Icon name="list" color={String(color)} /> }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings'), tabBarIcon: ({ color }) => <Icon name="settings" color={String(color)} /> }} />
    </Tabs>
  );
}
