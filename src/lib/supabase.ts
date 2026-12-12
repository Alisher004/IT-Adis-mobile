import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import "react-native-url-polyfill/auto";

import {
  isSupabaseConfigured,
  supabaseEnvironment,
} from "@/config/environment";
import { logger } from "@/lib/logger";
import { supabaseSessionStorage } from "@/lib/supabase-storage";

export { isSupabaseConfigured };

function createUnavailableClient(): SupabaseClient {
  const unavailable = new Proxy(function unavailableOperation() {}, {
    get: () => unavailable,
    apply: () => {
      throw new Error(
        "Supabase is not configured. Set the public environment variables.",
      );
    },
  });

  return unavailable as unknown as SupabaseClient;
}

export const supabase: SupabaseClient = isSupabaseConfigured
  ? createClient(
      supabaseEnvironment.url!,
      supabaseEnvironment.publishableKey!,
      {
        auth: {
          storage: supabaseSessionStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      },
    )
  : createUnavailableClient();

if (!isSupabaseConfigured) {
  logger.warn(
    "Supabase is disabled until valid public environment values are set",
  );
}

if (isSupabaseConfigured) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
