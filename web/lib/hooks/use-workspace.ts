"use client";

import { createClient } from "@/lib/supabase";
import type { Profile, Restaurant } from "@/lib/types";
import { useCallback, useEffect, useState } from "react";

export function useWorkspace() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setProfile(null);
        setRestaurant(null);
        return;
      }

      const { data: prof, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(prof as Profile);

      const { data: owned } = await supabase
        .from("restaurants")
        .select("*")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();

      if (owned) {
        setRestaurant(owned as Restaurant);
        return;
      }

      const { data: staffRow } = await supabase
        .from("restaurant_staff")
        .select("restaurants(*)")
        .eq("profile_id", user.id)
        .limit(1)
        .maybeSingle();

      const staffRestaurant = (staffRow?.restaurants as unknown as Restaurant | null) ?? null;
      if (staffRestaurant) {
        setRestaurant(staffRestaurant);
        return;
      }

      if (prof.role === "admin" || prof.role === "super_admin") {
        const { data: fallback } = await supabase
          .from("restaurants")
          .select("*")
          .eq("is_approved", true)
          .order("created_at")
          .limit(1)
          .maybeSingle();
        setRestaurant((fallback as Restaurant) ?? null);
        return;
      }

      setRestaurant(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workspace");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { loading, profile, restaurant, error, refresh: load };
}
