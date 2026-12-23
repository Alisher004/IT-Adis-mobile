import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { seedIfEmpty } from '../src/data/seed';
import { colors, spacing } from '../src/theme';

/** Корневой layout: базаны даярдайт, андан кийин аутентификация жана стек. */
export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    seedIfEmpty()
      .then(() => setReady(true))
      .catch((e: unknown) => setError(String(e)));
  }, []);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Базаны ачуу катасы: {error}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

/** Stack.Protected: кирбеген колдонуучуга login гана, кирген колдонуучуга калган экрандар. */
function RootStack() {
  const { user } = useAuth();

  return (
    <Stack>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="test/[id]" options={{ title: 'Тест' }} />
        <Stack.Screen name="take/[attemptId]" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="result/[attemptId]" options={{ title: 'Натыйжа' }} />
        <Stack.Screen name="editor" options={{ title: 'Тест редактору' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.bg },
  error: { color: colors.danger, textAlign: 'center' },
});
