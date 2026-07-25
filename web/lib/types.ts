export type UserRole =
  | "customer"
  | "restaurant_owner"
  | "restaurant_staff"
  | "cashier"
  | "admin"
  | "super_admin";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentMethod = "cod" | "card" | "stripe" | "jazzcash" | "easypaisa";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
};

export type Restaurant = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  cuisine: string;
  address: string;
  city: string;
  phone: string | null;
  image_url: string | null;
  is_approved: boolean;
  is_open: boolean;
  is_featured: boolean;
  delivery_fee: number;
  min_order_amount: number;
  estimated_delivery_minutes: number;
  rating: number;
};

export type Category = {
  id: string;
  name: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
};

export type FoodItem = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  calories: number | null;
  prep_minutes: number;
  is_available: boolean;
  is_featured: boolean;
  rating: number;
  categories?: { name: string } | null;
};

export type OrderItem = {
  id: string;
  name_snapshot: string;
  unit_price: number;
  quantity: number;
  instructions: string | null;
};

export type Order = {
  id: string;
  user_id: string;
  restaurant_id: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  placed_at: string;
  profiles?: { full_name: string; email: string } | null;
  order_items?: OrderItem[];
  payments?: {
    id: string;
    method: PaymentMethod;
    status: PaymentStatus;
    provider_reference: string | null;
    metadata?: Record<string, unknown> | null;
  }[];
};

export type AnalyticsRow = {
  id: string;
  restaurant_id: string | null;
  metric_date: string;
  total_orders: number;
  gross_revenue: number;
  cancelled_orders: number;
  average_prep_minutes: number;
};

export type PosInvoice = {
  id: string;
  restaurant_id: string;
  cashier_id: string;
  invoice_number: string;
  table_label: string | null;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payload: Record<string, unknown>;
  created_at: string;
};

export type CartLine = {
  foodItem: FoodItem;
  quantity: number;
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

export type FoodItemInput = {
  name: string;
  description?: string;
  price: number;
  category_id?: string | null;
  image_url?: string;
  prep_minutes?: number;
  is_available?: boolean;
  is_featured?: boolean;
};

export type RestaurantInput = {
  name: string;
  address: string;
  city?: string;
  phone?: string;
  description?: string;
  cuisine?: string;
  image_url?: string | null;
  is_open?: boolean;
  is_approved?: boolean;
  is_featured?: boolean;
  delivery_fee?: number;
  min_order_amount?: number;
  estimated_delivery_minutes?: number;
  owner_id?: string;
};

export type CategoryInput = {
  name: string;
  icon?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

export type PromoBanner = {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  cta_path: string;
  sort_order: number;
  is_active: boolean;
};

export type PromoBannerInput = {
  title: string;
  subtitle?: string | null;
  image_url: string;
  cta_path?: string;
  sort_order?: number;
  is_active?: boolean;
};
