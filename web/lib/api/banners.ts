import { createClient } from "@/lib/supabase";
import type { PromoBanner, PromoBannerInput } from "@/lib/types";

export async function fetchAllPromoBanners() {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("promo_banners")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data as PromoBanner[];
}

export async function createPromoBanner(input: PromoBannerInput) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("promo_banners")
    .insert(input)
    .select("*")
    .single();
  if (error) throw error;
  return data as PromoBanner;
}

export async function updatePromoBanner(id: string, input: Partial<PromoBannerInput>) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("promo_banners")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as PromoBanner;
}

export async function deletePromoBanner(id: string) {
  const supabase = createClient();
  const { error } = await supabase.from("promo_banners").delete().eq("id", id);
  if (error) throw error;
}
