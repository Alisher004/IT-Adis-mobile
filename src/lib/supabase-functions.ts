import type { FunctionInvokeOptions } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

export function invokeEdgeFunction<TResponse = unknown>(
  name: string,
  options?: FunctionInvokeOptions,
) {
  return supabase.functions.invoke<TResponse>(name, options);
}
