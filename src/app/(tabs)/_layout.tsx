import { Tabs } from 'expo-router';
import { canManageTests, useAuth } from '../../src/auth/AuthContext';
import { colors } from '../../src/theme';

/** Табдар. "Башкаруу" табы мугалим/админ үчүн гана көрүнөт. */
export default function TabsLayout() {
  const { user } = useAuth();
  const manage = user ? canManageTests(user.role) : false;

  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTintColor: colors.text }}>
      <Tabs.Screen name="index" options={{ title: 'Тесттер' }} />
      <Tabs.Screen name="history" options={{ title: 'Тарых' }} />
      <Tabs.Protected guard={manage}>
        <Tabs.Screen name="admin" options={{ title: 'Башкаруу' }} />
      </Tabs.Protected>
    </Tabs>
  );
}
