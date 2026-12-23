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
  const { session, loading, profile } = useAuth();

  if (loading) return null;
  if (!session) return <Redirect href="/login" />;
  // Роль жүктөлгүчө тактарды көрсөтпөйбүз (ата-эне студенттин вкладкасын көрүп калбасын).
  if (!profile) return null;
  const parent = profile.role === 'parent';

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
      <Tabs.Screen name="index" options={{ href: parent ? null : undefined, title: t('tabs.home'), tabBarIcon: ({ color }) => <Icon name="home" color={String(color)} /> }} />
      <Tabs.Screen name="courses" options={{ href: parent ? null : undefined, title: t('tabs.courses'), tabBarIcon: ({ color }) => <Icon name="courses" color={String(color)} /> }} />
      <Tabs.Screen name="homework" options={{ href: parent ? null : undefined, title: t('tabs.homework'), tabBarIcon: ({ color }) => <Icon name="homework" color={String(color)} /> }} />
      <Tabs.Screen name="rating" options={{ href: parent ? null : undefined, title: t('tabs.rating'), tabBarIcon: ({ color }) => <Icon name="trophy" color={String(color)} /> }} />
      <Tabs.Screen name="children" options={{ href: parent ? undefined : null, title: t('tabs.children'), tabBarIcon: ({ color }) => <Icon name="people" color={String(color)} /> }} />
      <Tabs.Screen name="academy" options={{ href: parent ? undefined : null, title: t('tabs.academy'), tabBarIcon: ({ color }) => <Icon name="school" color={String(color)} /> }} />
      <Tabs.Screen name="list" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings'), tabBarIcon: ({ color }) => <Icon name="person" color={String(color)} /> }} />
    </Tabs>
  );
}
