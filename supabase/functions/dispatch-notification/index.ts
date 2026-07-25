import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { user_id, title, body, type = "system", data = {} } = await req.json();
  if (!user_id || !title || !body) return Response.json({ error: "user_id, title and body are required" }, { status: 400 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await supabase.from("notifications").insert({ user_id, title, body, type, data });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ ok: true });
});

