import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as Sentry from "@sentry/react-native";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider } from "@/features/authentication/AuthProvider";
import "@/features/notifications/notification-handler";
import { installGlobalErrorHandlers } from "@/lib/logger";
import { LanguageProvider } from "@/i18n/LanguageContext";

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    enabled: !__DEV__,
    environment:
      process.env.EXPO_PUBLIC_APP_ENV ?? (__DEV__ ? "development" : "production"),
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
}

SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    installGlobalErrorHandlers();
    SplashScreen.hideAsync();
  }, []);

  return (
    <LanguageProvider><AuthProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="explore" />
          <Stack.Screen name="courses" />
          <Stack.Screen name="news" />
          <Stack.Screen name="verify" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="student" />
          <Stack.Screen name="teacher" />
          <Stack.Screen name="parent" />
          <Stack.Screen name="admin" />
        </Stack>
      </ThemeProvider>
    </AuthProvider></LanguageProvider>
  );
}

export default Sentry.wrap(RootLayout);
