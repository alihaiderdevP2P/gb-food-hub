import type { CartLine } from "@/lib/types";

export type HeldOrder = {
  id: string;
  label: string;
  tableLabel: string;
  cart: CartLine[];
  paymentMethod: string;
  savedAt: string;
};

const STORAGE_KEY = "gb-foodhub-pos-held-orders";

export function loadHeldOrders(restaurantId: string): HeldOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${restaurantId}`);
    if (!raw) return [];
    return JSON.parse(raw) as HeldOrder[];
  } catch {
    return [];
  }
}

export function saveHeldOrders(restaurantId: string, orders: HeldOrder[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(`${STORAGE_KEY}:${restaurantId}`, JSON.stringify(orders));
}

export function createHeldOrder(params: {
  tableLabel: string;
  cart: CartLine[];
  paymentMethod: string;
  label?: string;
}): HeldOrder {
  return {
    id: `hold-${Date.now().toString(36)}`,
    label: params.label ?? `Held ${new Date().toLocaleTimeString()}`,
    tableLabel: params.tableLabel,
    cart: params.cart,
    paymentMethod: params.paymentMethod,
    savedAt: new Date().toISOString(),
  };
}
