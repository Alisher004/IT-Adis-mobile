import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

type ChangePayload = RealtimePostgresChangesPayload<Record<string, unknown>>;

export function subscribeToTableChanges({
  channelName,
  table,
  schema = "public",
  event = "*",
  filter,
  onChange,
}: {
  channelName: string;
  table: string;
  schema?: string;
  event?: "*" | "INSERT" | "UPDATE" | "DELETE";
  filter?: string;
  onChange: (payload: ChangePayload) => void;
}) {
  return supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      { event, schema, table, ...(filter ? { filter } : {}) },
      onChange,
    )
    .subscribe();
}

export function removeRealtimeChannel(channelName: string) {
  const channel = supabase
    .getChannels()
    .find((item) => item.topic === `realtime:${channelName}`);
  return channel
    ? supabase.removeChannel(channel)
    : Promise.resolve("ok" as const);
}
