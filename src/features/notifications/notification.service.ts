import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { supabase } from "@/lib/supabase";

export async function registerPushToken(
  userId: string,
): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return null;

  const projectId = process.env.EXPO_PUBLIC_PROJECT_ID;
  const tokenResult = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId } : undefined,
  );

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
