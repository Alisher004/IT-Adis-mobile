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

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerProfile, error: callerProfileError } = await admin
    .from("profiles")
    .select("role,is_active")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (callerProfileError) return jsonResponse({ error: "Unable to verify administrator" }, 500);
  if (callerProfile?.role !== "admin" || !callerProfile.is_active) return jsonResponse({ error: "Administrator access required" }, 403);

  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = typeof payload.password === "string" ? payload.password : "";
  const firstName = typeof payload.first_name === "string" ? payload.first_name.trim() : "";
  const lastName = typeof payload.last_name === "string" ? payload.last_name.trim() : "";
  const role = payload.role;
  if (!email || !email.includes("@") || password.length < 8 || !firstName || !lastName || (role !== "teacher" && role !== "admin")) {
    return jsonResponse({ error: "Provide a valid email, full name, password (8+ characters), and teacher/admin role" }, 400);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: firstName, last_name: lastName, role },
  });
  if (createError || !created.user) return jsonResponse({ error: createError?.message ?? "Unable to create user" }, 400);

  // The auth trigger intentionally downgrades all self-service metadata to
  // student/parent. Assign staff privileges only after this admin check.
  const { error: roleError } = await admin
    .from("profiles")
    .update({ role })
    .eq("id", created.user.id);
  if (roleError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return jsonResponse({ error: "Account created but staff role assignment failed; account was removed" }, 500);
  }

  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: authData.user.id,
    action: "INSERT",
    entity: "profiles",
    entity_id: created.user.id,
    after_data: { id: created.user.id, email, first_name: firstName, last_name: lastName, role },
  });
  if (auditError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return jsonResponse({ error: "Account audit failed; the new account was removed" }, 500);
  }

  return jsonResponse({ id: created.user.id, email, role });
});
