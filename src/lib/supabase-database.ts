import { supabase } from "@/lib/supabase";

export const databaseService = {
  from(table: string) {
    return supabase.from(table);
  },
  rpc(functionName: string, args?: Record<string, unknown>) {
    return supabase.rpc(functionName, args);
  },
};
