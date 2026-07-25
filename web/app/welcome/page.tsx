"use client";

import { createClient } from "@/lib/supabase";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { isStaffRole } from "@/lib/auth/roles";
import { LogOut, Smartphone, Store, Utensils } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function WelcomePage() {
  const router = useRouter();
  const { loading, profile } = useWorkspace();

  useEffect(() => {
    if (loading || !profile) return;
    if (isStaffRole(profile.role)) {
      router.replace("/dashboard");
    }
  }, [loading, profile, router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/signup");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f8f6f4]">
        <p className="text-brand-cocoa">Loading your account...</p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f8f6f4] p-6">
        <section className="card max-w-md p-8 text-center">
          <h1 className="text-2xl font-black text-brand-burnt">Sign in required</h1>
          <p className="mt-3 text-brand-cocoa">Create an account or sign in to order food.</p>
          <div className="mt-6 flex flex-col gap-3">
            <Link href="/signup" className="rounded-full bg-brand-orange px-6 py-4 font-bold text-white">
              Create account
            </Link>
            <Link href="/login" className="rounded-full border border-brand-line px-6 py-4 font-bold text-brand-burnt">
              Staff login
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f8f6f4] p-6">
      <section className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-orange text-white">
            <Utensils />
          </div>
          <h1 className="text-3xl font-black text-brand-burnt">Welcome, {profile.full_name}!</h1>
          <p className="mt-2 text-brand-cocoa">Your customer account is ready.</p>
        </div>

        <div className="card space-y-5 p-8">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-sand text-brand-burnt">
              <Smartphone size={22} />
            </div>
            <div>
              <h2 className="font-black">Use the mobile app to order</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Browse Gilgit Baltistan restaurants, add items to cart, track delivery, and pay — all from the GB FoodHub app.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-sand text-brand-burnt">
              <Store size={22} />
            </div>
            <div>
              <h2 className="font-black">Same login everywhere</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Sign in on mobile with <strong>{profile.email}</strong> and the password you just created.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#f0f0f2] p-4 text-sm text-zinc-600">
            Run the Flutter app: <code className="font-mono">cd mobile_app && flutter run</code>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-brand-line py-4 font-bold text-brand-burnt"
          >
            <LogOut size={18} /> Sign out
          </button>
        </div>

        <p className="mt-6 text-center text-sm text-brand-cocoa">
          Restaurant owner or cashier?{" "}
          <Link href="/login" className="font-bold text-brand-burnt">
            Staff portal login
          </Link>
        </p>
      </section>
    </main>
  );
}
