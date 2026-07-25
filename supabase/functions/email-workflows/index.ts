import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { email, workflow, payload = {} } = await req.json();
  if (!email || !workflow) return Response.json({ error: "email and workflow are required" }, { status: 400 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  await supabase.from("notifications").insert({
    user_id: payload.user_id,
    title: workflow === "password_recovery" ? "Password recovery requested" : "GB FoodHub update",
    body: `Email workflow queued for ${email}`,
    type: "email",
    data: { workflow, payload }
  }).throwOnError();

  return Response.json({ ok: true, queued: workflow });
});

