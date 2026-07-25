import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const payload = await req.json();
  const { order_id, provider_reference, status, method = "cod", amount } = payload;
  if (!order_id || !status) return Response.json({ error: "order_id and status are required" }, { status: 400 });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await supabase.from("payments").upsert({
    order_id,
    provider_reference,
    status,
    method,
    amount: amount ?? 0,
    metadata: payload
  }, { onConflict: "provider_reference" });

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
});

