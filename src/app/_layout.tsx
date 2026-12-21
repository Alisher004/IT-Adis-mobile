import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppDataProvider } from '../data/AppDataProvider';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <AppDataProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Курстар' }} />
        <Stack.Screen name="courses/[id]" options={{ title: 'Курс' }} />
        <Stack.Screen name="certificates/index" options={{ title: 'Сертификаттар' }} />
        <Stack.Screen name="certificates/[id]" options={{ title: 'Сертификат' }} />
      </Stack>
    </AppDataProvider>
  );
}
