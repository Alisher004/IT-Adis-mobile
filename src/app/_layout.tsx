import { Stack } from 'expo-router';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { bootstrapApp } from '@/db/seed';
import { t } from '@/i18n/ky';

export default function RootLayout() {
  // Инициализация базы идемпотентна: миграции и демо-данные выполнятся один раз.
  bootstrapApp();
  return (
    <AuthProvider>
      <RootStack />
    </AuthProvider>
  );
}

function RootStack() {
  const { user } = useAuth();
  return (
    <Stack>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ title: t.login.title }} />
      </Stack.Protected>
    </Stack>
  );
}
