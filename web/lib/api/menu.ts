import { createClient } from "@/lib/supabase";
import type { Category, CategoryInput, FoodItem, FoodItemInput } from "@/lib/types";

export async function fetchCategories() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data as Category[];
}

export async function fetchMenuItems(restaurantId: string) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("food_items")
    .select("*, categories(name)")
    .eq("restaurant_id", restaurantId)
    .order("name");
  if (error) throw error;
  return data as FoodItem[];
}

export async function createMenuItem(restaurantId: string, input: FoodItemInput) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("food_items")
    .insert({ restaurant_id: restaurantId, ...input })
    .select("*, categories(name)")
    .single();
  if (error) throw error;
  return data as FoodItem;
}

export async function updateMenuItem(id: string, input: Partial<FoodItemInput>) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("food_items")
    .update(input)
    .eq("id", id)
    .select("*, categories(name)")
    .single();
  if (error) throw error;
  return data as FoodItem;
}

export async function deleteMenuItem(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("food_items").delete().eq("id", id);
  if (error) throw error;
}

export async function toggleMenuAvailability(id: string, isAvailable: boolean) {
  return updateMenuItem(id, { is_available: isAvailable });
}

export async function fetchAllCategories() {
  const supabase = createClient();
  const { data, error } = await supabase.from("categories").select("*").order("sort_order");
  if (error) throw error;
  return data as Category[];
}

export async function createCategory(input: CategoryInput) {
  const supabase = createClient();
  const { data, error } = await supabase.from("categories").insert(input).select("*").single();
  if (error) throw error;
  return data as Category;
}

export async function updateCategory(id: string, input: Partial<CategoryInput>) {
  const supabase = createClient();
  const { data, error } = await supabase.from("categories").update(input).eq("id", id).select("*").single();
  if (error) throw error;
  return data as Category;
}

export async function deleteCategory(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}
