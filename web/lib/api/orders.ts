import { createClient } from "@/lib/supabase";
import type { Order, OrderStatus } from "@/lib/types";

const orderSelect = `
  id,
  user_id,
  restaurant_id,
  order_number,
  status,
  subtotal,
  delivery_fee,
  tax_amount,
  discount_amount,
  total_amount,
  placed_at,
  profiles:user_id (full_name, email),
  order_items (id, name_snapshot, unit_price, quantity, instructions),
  payments (id, method, status, provider_reference, metadata)
`;

export async function fetchRestaurantOrders(restaurantId: string, limit = 50) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(orderSelect)
    .eq("restaurant_id", restaurantId)
    .order("placed_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as Order[];
}

export async function fetchPlatformOrders(limit = 20) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(`${orderSelect}, restaurants (name)`)
    .order("placed_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as (Order & { restaurants?: { name: string } | null })[];
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId)
    .select(orderSelect)
    .single();
  if (error) throw error;
  return data as unknown as Order;
}

export async function getOrderStats(restaurantId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("status, total_amount")
    .eq("restaurant_id", restaurantId);
  if (error) throw error;

  const orders = data ?? [];
  const totalOrders = orders.length;
  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
    .reduce((sum, o) => sum + o.total_amount, 0);
  const pendingOrders = orders.filter(
    (o) => o.status === "pending" || o.status === "confirmed" || o.status === "preparing"
  ).length;

  return { totalOrders, totalRevenue, pendingOrders };
}

export async function getTopDishes(restaurantId: string, limit = 5) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("order_items")
    .select("name_snapshot, quantity, unit_price, orders!inner(restaurant_id)")
    .eq("orders.restaurant_id", restaurantId);
  if (error) throw error;

  const counts = new Map<string, { sales: number; revenue: number }>();
  for (const item of data ?? []) {
    const current = counts.get(item.name_snapshot) ?? { sales: 0, revenue: 0 };
    current.sales += item.quantity;
    current.revenue += item.quantity * item.unit_price;
    counts.set(item.name_snapshot, current);
  }

  return [...counts.entries()]
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, limit);
}
