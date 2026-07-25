import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

Deno.serve(async () => {
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const today = new Date().toISOString().slice(0, 10);
  const { data: restaurants, error: restaurantError } = await supabase.from("restaurants").select("id");
  if (restaurantError) return Response.json({ error: restaurantError.message }, { status: 500 });

  for (const restaurant of restaurants ?? []) {
    const { data: orders } = await supabase
      .from("orders")
      .select("status,total_amount")
      .eq("restaurant_id", restaurant.id)
      .gte("placed_at", `${today}T00:00:00Z`);

    const total_orders = orders?.length ?? 0;
    const gross_revenue = orders?.reduce((sum, order) => sum + Number(order.total_amount ?? 0), 0) ?? 0;
    const cancelled_orders = orders?.filter((order) => order.status === "cancelled").length ?? 0;

    await supabase.from("analytics").upsert({
      restaurant_id: restaurant.id,
      metric_date: today,
      total_orders,
      gross_revenue,
      cancelled_orders
    }, { onConflict: "restaurant_id,metric_date" });
  }

  return Response.json({ ok: true, date: today });
});

