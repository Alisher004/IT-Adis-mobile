import { createClient } from "npm:@supabase/supabase-js@2";

interface NotificationRecord {
  user_id: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

interface DatabaseWebhookPayload {
  type: string;
  table: string;
  schema: string;
  record: NotificationRecord;
}

const expoPushUrl = "https://exp.host/--/api/v2/push/send";

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json(
      { error: "Supabase function secrets are not configured" },
      { status: 500 },
    );
  }

  if (request.headers.get("authorization") !== `Bearer ${serviceRoleKey}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: DatabaseWebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    payload.type !== "INSERT" ||
    payload.schema !== "public" ||
    payload.table !== "notifications" ||
    !payload.record?.user_id ||
    !payload.record.title ||
    !payload.record.body
  ) {
    return Response.json({ error: "Invalid notification webhook payload" }, {
      status: 400,
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: tokens, error: tokenError } = await supabase
    .from("push_tokens")
    .select("expo_push_token")
    .eq("user_id", payload.record.user_id)
    .eq("is_active", true);

  if (tokenError) {
    return Response.json({ error: "Unable to load push tokens" }, {
      status: 500,
    });
  }

  if (!tokens?.length) {
    return Response.json({ sent: 0 });
  }

  const expoAccessToken = Deno.env.get("EXPO_ACCESS_TOKEN");
  const messages = tokens.map(({ expo_push_token }) => ({
    to: expo_push_token,
    sound: "default",
    title: payload.record.title,
    body: payload.record.body,
    data: payload.record.data ?? {},
  }));

  try {
    for (let start = 0; start < messages.length; start += 100) {
      const headers: Record<string, string> = {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      };
      if (expoAccessToken) {
        headers.Authorization = `Bearer ${expoAccessToken}`;
      }

      const response = await fetch(expoPushUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(messages.slice(start, start + 100)),
      });

      if (!response.ok) {
        return Response.json({ error: "Expo Push Service rejected the request" }, {
          status: 502,
        });
      }
    }
  } catch {
    return Response.json({ error: "Unable to reach Expo Push Service" }, {
      status: 502,
    });
  }

  return Response.json({ sent: messages.length });
});
