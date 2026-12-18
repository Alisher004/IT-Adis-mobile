import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

export async function registerPushToken(
  userId: string,
): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    process.env.EXPO_PUBLIC_PROJECT_ID?.trim();

  if (!projectId) {
    throw new Error(
      "Push notification setup is incomplete. Set EXPO_PUBLIC_PROJECT_ID and rebuild the app.",
    );
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("it-adis", {
      name: "IT-Adis",
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563EB",
    });
  }

  const existingPermission = await Notifications.getPermissionsAsync();
  const permission = existingPermission.granted
    ? existingPermission
    : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return null;

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });

  const token = tokenResult.data;
  const platform = Platform.OS === "ios" ? "ios" : "android";

  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: userId,
      expo_push_token: token,
      platform,
      is_active: true,
    },
    { onConflict: "user_id,expo_push_token" },
  );

  if (error) throw error;
  return token;
}

export async function getNotifications(userId: string) {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);

  if (error) throw error;
}
