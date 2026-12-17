import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider } from "@/features/authentication/AuthProvider";
import "@/features/notifications/notification-handler";
import { installGlobalErrorHandlers } from "@/lib/logger";
import { ItemsProvider } from "@/data/ItemsProvider";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    installGlobalErrorHandlers();
  }, []);

  return (
    <AuthProvider>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <ItemsProvider>
              <Navigation />
            </ItemsProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AuthProvider>
  );
}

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
