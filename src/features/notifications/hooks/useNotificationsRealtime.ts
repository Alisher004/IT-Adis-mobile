import { useEffect } from "react";

import { subscribeToTableChanges } from "@/lib/supabase-realtime";
import { supabase } from "@/lib/supabase";

export function useNotificationsRealtime(
  userId: string | undefined,
  onChange: () => void,
) {
  useEffect(() => {
    if (!userId) return;

    const channel = subscribeToTableChanges({
      channelName: `notifications-${userId}`,
      table: "notifications",
      filter: `user_id=eq.${userId}`,
      onChange,
    });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [onChange, userId]);
}
