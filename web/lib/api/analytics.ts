import { createClient } from "@/lib/supabase";
import type { AnalyticsRow } from "@/lib/types";

export async function fetchRestaurantAnalytics(restaurantId: string, days = 7) {
  const supabase = createClient();
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from("analytics")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .gte("metric_date", since.toISOString().slice(0, 10))
    .order("metric_date");
  if (error) throw error;
  return data as AnalyticsRow[];
}

export async function fetchPlatformAnalytics(days = 30) {
  const supabase = createClient();
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data, error } = await supabase
    .from("analytics")
    .select("*")
    .gte("metric_date", since.toISOString().slice(0, 10))
    .order("metric_date");
  if (error) throw error;
  return data as AnalyticsRow[];
}

export async function buildWeeklyChart(restaurantId: string) {
  const rows = await fetchRestaurantAnalytics(restaurantId, 7);
  if (rows.length > 0) {
    return rows.map((row) => ({
      name: new Date(row.metric_date).toLocaleDateString("en-PK", { weekday: "short" }),
      revenue: row.gross_revenue,
      orders: row.total_orders,
    }));
  }

  const supabase = createClient();
  const since = new Date();
  since.setDate(since.getDate() - 7);

  const { data, error } = await supabase
    .from("orders")
    .select("placed_at, total_amount, status")
    .eq("restaurant_id", restaurantId)
    .gte("placed_at", since.toISOString());
  if (error) throw error;

  const buckets = new Map<string, number>();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    buckets.set(dayNames[d.getDay()], 0);
  }

  for (const order of data ?? []) {
    if (order.status === "cancelled" || order.status === "refunded") continue;
    const day = dayNames[new Date(order.placed_at).getDay()];
    buckets.set(day, (buckets.get(day) ?? 0) + order.total_amount);
  }

  return [...buckets.entries()].map(([name, revenue]) => ({ name, revenue, orders: 0 }));
}

export async function getRevenueBreakdown(restaurantId: string) {
  const supabase = createClient();

  const [orders, pos] = await Promise.all([
    supabase
      .from("orders")
      .select("total_amount, status")
      .eq("restaurant_id", restaurantId),
    supabase
      .from("pos_invoices")
      .select("total_amount, payment_method")
      .eq("restaurant_id", restaurantId),
  ]);

  if (orders.error) throw orders.error;
  if (pos.error) throw pos.error;

  const deliveryRevenue = (orders.data ?? [])
    .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
    .reduce((sum, o) => sum + o.total_amount, 0);

  const posRevenue = (pos.data ?? []).reduce((sum, p) => sum + p.total_amount, 0);

  const paymentMethods = new Map<string, number>();
  for (const invoice of pos.data ?? []) {
    paymentMethods.set(
      invoice.payment_method,
      (paymentMethods.get(invoice.payment_method) ?? 0) + invoice.total_amount
    );
  }

  return {
    deliveryRevenue,
    posRevenue,
    totalRevenue: deliveryRevenue + posRevenue,
    paymentMethods: [...paymentMethods.entries()].map(([method, amount]) => ({ method, amount })),
    posCount: pos.data?.length ?? 0,
    orderCount: orders.data?.length ?? 0,
  };
}
