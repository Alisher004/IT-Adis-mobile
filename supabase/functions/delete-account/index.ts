import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

async function listFilesRecursively(
  client: ReturnType<typeof createClient>,
  bucket: string,
  folder: string,
): Promise<string[]> {
  const paths: string[] = [];
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.storage.from(bucket).list(folder, {
      limit: pageSize,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    if (!data?.length) break;

    for (const entry of data) {
      const path = `${folder}/${entry.name}`;
      if (entry.id === null) {
        const nestedPaths = await listFilesRecursively(client, bucket, path);
        for (const nestedPath of nestedPaths) paths.push(nestedPath);
      } else {
        paths.push(path);
      }
    }

    if (data.length < pageSize) break;
  }

  return paths;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return jsonResponse({ error: "Unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: "Function secrets are not configured" }, 500);
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) {
    return jsonResponse({ error: "Invalid or expired session" }, 401);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    // App uploads are stored under the owner's UUID in these private/user buckets.
    for (const bucket of ["avatars", "assignment-submissions", "certificates"]) {
      const paths = await listFilesRecursively(admin, bucket, authData.user.id);
      for (let offset = 0; offset < paths.length; offset += 100) {
        const { error } = await admin.storage
          .from(bucket)
          .remove(paths.slice(offset, offset + 100));
        if (error) throw error;
      }
    }

    // profiles.id references auth.users(id) ON DELETE CASCADE; dependent records
    // are cascaded and audit-only creator references are set NULL by migration.
    const { error: deleteError } = await admin.auth.admin.deleteUser(
      authData.user.id,
    );
    if (deleteError) throw deleteError;

    return jsonResponse({ deleted: true });
  } catch (error) {
    console.error("Account deletion failed", error);
    return jsonResponse({ error: "Unable to delete account data" }, 500);
  }
});
