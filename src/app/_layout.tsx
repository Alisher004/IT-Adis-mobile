import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider } from "@/features/authentication/AuthProvider";
import "@/features/notifications/notification-handler";
import { installGlobalErrorHandlers } from "@/lib/logger";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    installGlobalErrorHandlers();
    SplashScreen.hideAsync();
  }, []);

  return (
    <AuthProvider>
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
          <Stack.Screen name="admin" />
        </Stack>
      </ThemeProvider>
    </AuthProvider>
  );
}
