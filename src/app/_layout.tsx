import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as Sentry from "@sentry/react-native";
import { useColorScheme } from "react-native";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider } from "@/features/authentication/AuthProvider";
import "@/features/notifications/notification-handler";
import { installGlobalErrorHandlers } from "@/lib/logger";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ItemsProvider } from "@/data/ItemsProvider";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";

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
  }, []);

  return (
    <I18nProvider>
      <ItemsProvider>
        <LanguageProvider>
          <AuthProvider>
            <ThemeProvider>
              <NavigationThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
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
              </NavigationThemeProvider>
            </ThemeProvider>
          </AuthProvider>
        </LanguageProvider>
      </ItemsProvider>
    </I18nProvider>
  );
}

export default Sentry.wrap(RootLayout);
function Navigation() {
  const { colors, isDark } = useTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="login" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="list" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="homework/[id]" />
        <Stack.Screen name="courses" />
        <Stack.Screen name="news" />
        <Stack.Screen name="verify/[code]" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="student" />
        <Stack.Screen name="teacher" />
        <Stack.Screen name="admin" />
      </Stack>
      <StatusBar style={isDark ? "light" : "dark"} />
    </NavigationThemeProvider>
  );
}
