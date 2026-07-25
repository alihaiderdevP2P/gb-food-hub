import { createClient } from "@/lib/supabase";

export function subscribeToRestaurantOrders(restaurantId: string, onChange: () => void) {
  const supabase = createClient();
  return supabase
    .channel(`restaurant-orders-${restaurantId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` },
      onChange
    )
    .subscribe();
}

