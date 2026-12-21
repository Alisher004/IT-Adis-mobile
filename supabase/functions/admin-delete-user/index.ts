import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return jsonResponse({ error: "Unauthorized" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) return jsonResponse({ error: "Function secrets are not configured" }, 500);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await caller.auth.getUser();
  if (authError || !authData.user) return jsonResponse({ error: "Invalid or expired session" }, 401);
  const admin = createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: callerProfile, error: callerError } = await admin.from("profiles").select("role,is_active").eq("id", authData.user.id).maybeSingle();
  if (callerError) return jsonResponse({ error: "Unable to verify administrator" }, 500);
  if (callerProfile?.role !== "admin" || !callerProfile.is_active) return jsonResponse({ error: "Administrator access required" }, 403);

  let payload: { user_id?: unknown };
  try { payload = await request.json(); } catch { return jsonResponse({ error: "Invalid JSON body" }, 400); }
  const userId = typeof payload.user_id === "string" ? payload.user_id : "";
  if (!userId || userId === authData.user.id) return jsonResponse({ error: "Choose another valid account" }, 400);
  const { data: target, error: targetError } = await admin.from("profiles").select("id,email,first_name,last_name,role").eq("id", userId).maybeSingle();
  if (targetError) return jsonResponse({ error: "Unable to load target account" }, 500);
  if (!target) return jsonResponse({ error: "Account not found" }, 404);
  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: authData.user.id,
    action: "DELETE",
    entity: "profiles",
    entity_id: target.id,
    before_data: target,
  });
  if (auditError) return jsonResponse({ error: "Account deletion was not performed because audit logging failed" }, 500);
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) return jsonResponse({ error: deleteError.message }, 400);
  return jsonResponse({ deleted: true, user_id: userId });
});
