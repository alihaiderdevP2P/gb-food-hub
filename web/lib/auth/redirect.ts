import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdminRole, isCustomerRole, isStaffRole } from "@/lib/auth/roles";

export async function resolvePostLoginPath(
  supabase: SupabaseClient,
  userId: string
): Promise<string> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  const role = profile?.role;

  if (isAdminRole(role)) {
    return "/admin";
  }

  if (isStaffRole(role) && !isCustomerRole(role)) {
    return "/dashboard";
  }

  return "/welcome";
}

export function getAuthCallbackUrl(next = "/dashboard"): string {
  if (typeof window === "undefined") {
    return `/auth/callback?next=${encodeURIComponent(next)}`;
  }
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}
