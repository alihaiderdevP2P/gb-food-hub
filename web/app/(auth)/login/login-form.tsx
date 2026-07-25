"use client";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { resolvePostLoginPath } from "@/lib/auth/redirect";
import {
  USER_ROLE_LABELS,
  USER_ROLES,
  type UserRole,
} from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase";
import { ArrowRight, ChevronDown, Lock, Mail, Shield } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

const DEMO_LOGINS: Partial<
  Record<UserRole, { email: string; password: string }>
> = {
  super_admin: {
    email: "superadmin@gilgit.gb",
    password: "GilgitSuperAdmin2026!",
  },
  admin: {
    email: "admin@gilgit.gb",
    password: "GilgitAdmin2026!",
  },
  restaurant_owner: {
    email: "owner@gilgit.gb",
    password: "GilgitOwner2026!",
  },
  cashier: {
    email: "cashier@gilgit.gb",
    password: "GilgitCashier2026!",
  },
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleHint, setRoleHint] = useState<UserRole | "">("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const authError = searchParams.get("error");
    if (authError) {
      setError(decodeURIComponent(authError.replace(/\+/g, " ")));
    }
  }, [searchParams]);

  function handleRoleSelect(value: string) {
    if (!value) {
      setRoleHint("");
      return;
    }
    const role = value as UserRole;
    setRoleHint(role);
    const demo = DEMO_LOGINS[role];
    if (demo) {
      setEmail(demo.email);
      setPassword(demo.password);
      setError(null);
      return;
    }
    setError(
      `No demo login for ${USER_ROLE_LABELS[role]}. Use Staff / Owner / Admin / Super Admin, or register with that role.`
    );
    if (!DEMO_LOGINS[role]) {
      setPassword("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    const destination = await resolvePostLoginPath(supabase, data.user.id);
    router.push(destination);
    router.refresh();
  }

  return (
    <form className="card p-8" onSubmit={handleSubmit}>
      <h2 className="text-3xl font-black">Welcome Back</h2>
      <p className="mt-2 text-brand-cocoa">Staff portal — manage orders, menu, and POS.</p>

      <label className="mt-8 block text-sm font-bold" htmlFor="roleHint">
        Role (quick fill)
      </label>
      <div className="relative mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Shield size={20} className="shrink-0" />
        <select
          id="roleHint"
          className="w-full appearance-none bg-transparent outline-none"
          value={roleHint}
          onChange={(event) => handleRoleSelect(event.target.value)}
        >
          <option value="">Select role…</option>
          {USER_ROLES.map((value) => (
            <option key={value} value={value}>
              {USER_ROLE_LABELS[value]}
              {DEMO_LOGINS[value] ? " (demo)" : ""}
            </option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none shrink-0 text-zinc-500" />
      </div>
      <p className="mt-2 text-xs text-brand-cocoa">
        Owner / Cashier auto-fill demo email &amp; password. Admin &amp; others: register first with that role.
      </p>

      <label className="mt-5 block text-sm font-bold" htmlFor="email">
        Email Address
      </label>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Mail size={20} />
        <input
          id="email"
          className="w-full bg-transparent outline-none"
          placeholder="name@example.com"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <div className="mt-5 flex items-center justify-between">
        <label className="text-sm font-bold" htmlFor="password">
          Password
        </label>
        <Link href="/forgot-password" className="text-sm font-bold text-brand-burnt">
          Forgot password?
        </Link>
      </div>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Lock size={20} />
        <input
          id="password"
          className="w-full bg-transparent outline-none"
          placeholder="••••••••"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="mt-7 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-brand-orange font-bold text-white shadow-soft disabled:opacity-70"
      >
        {loading ? "Logging in..." : "Login"} <ArrowRight size={18} />
      </button>

      <div className="my-5 flex items-center gap-4">
        <div className="h-px flex-1 bg-brand-line" />
        <span className="text-sm text-zinc-500">or</span>
        <div className="h-px flex-1 bg-brand-line" />
      </div>

      <GoogleAuthButton disabled={loading} onError={setError} />

      <p className="mt-6 text-center text-sm text-brand-cocoa">
        Ordering food?{" "}
        <Link href="/signup" className="font-bold text-brand-burnt">
          Customer sign up
        </Link>
        {" · "}
        <Link href="/register" className="font-bold text-brand-burnt">
          Restaurant partner
        </Link>
      </p>
    </form>
  );
}
