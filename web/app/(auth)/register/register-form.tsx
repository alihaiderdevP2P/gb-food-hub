"use client";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { getAuthCallbackUrl, resolvePostLoginPath } from "@/lib/auth/redirect";
import {
  USER_ROLE_LABELS,
  USER_ROLES,
  type UserRole,
} from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase";
import { ArrowRight, ChevronDown, Lock, Mail, Phone, Shield, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("restaurant_owner");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          role,
        },
        emailRedirectTo: getAuthCallbackUrl(
          role === "customer" ? "/welcome" : "/dashboard"
        ),
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.user) {
      // Ensure role is applied even if DB trigger is not yet migrated.
      await supabase.from("profiles").update({ role }).eq("id", data.user.id);
    }

    if (data.session) {
      const destination = await resolvePostLoginPath(supabase, data.user!.id);
      router.push(destination);
      router.refresh();
      return;
    }

    setSuccess(
      `Account created as ${USER_ROLE_LABELS[role]}. Confirm your email if required, then sign in at Staff login.`
    );
    setLoading(false);
  }

  return (
    <form className="card p-8" onSubmit={handleSubmit}>
      <h2 className="text-3xl font-black">Restaurant Partner</h2>
      <p className="mt-2 text-brand-cocoa">
        Register with a role to access the dashboard, POS, or admin area.
      </p>

      <div className="mt-6 rounded-2xl border border-brand-line bg-brand-sand/40 p-4 text-sm text-brand-cocoa">
        <strong>Demo credentials</strong> (after running setup script):
        <br />
        Super Admin: <code>superadmin@gilgit.gb</code> / <code>GilgitSuperAdmin2026!</code>
        <br />
        Admin: <code>admin@gilgit.gb</code> / <code>GilgitAdmin2026!</code>
        <br />
        Owner: <code>owner@gilgit.gb</code> / <code>GilgitOwner2026!</code>
        <br />
        Cashier: <code>cashier@gilgit.gb</code> / <code>GilgitCashier2026!</code>
      </div>

      <label className="mt-8 block text-sm font-bold" htmlFor="fullName">
        Full Name
      </label>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <User size={20} />
        <input
          id="fullName"
          className="w-full bg-transparent outline-none"
          placeholder="Your name"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
      </div>

      <label className="mt-5 block text-sm font-bold" htmlFor="email">
        Work Email
      </label>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Mail size={20} />
        <input
          id="email"
          className="w-full bg-transparent outline-none"
          placeholder="you@restaurant.com"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      <label className="mt-5 block text-sm font-bold" htmlFor="phone">
        Phone Number
      </label>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Phone size={20} />
        <input
          id="phone"
          className="w-full bg-transparent outline-none"
          placeholder="+92 300 1234567"
          type="tel"
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>

      <label className="mt-5 block text-sm font-bold" htmlFor="role">
        Role
      </label>
      <div className="relative mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Shield size={20} className="shrink-0" />
        <select
          id="role"
          className="w-full appearance-none bg-transparent outline-none"
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole)}
        >
          {USER_ROLES.map((value) => (
            <option key={value} value={value}>
              {USER_ROLE_LABELS[value]}
            </option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none shrink-0 text-zinc-500" />
      </div>

      <label className="mt-5 block text-sm font-bold" htmlFor="password">
        Password
      </label>
      <div className="mt-2 flex items-center gap-3 border bg-[#f0f0f2] px-4 py-4">
        <Lock size={20} />
        <input
          id="password"
          className="w-full bg-transparent outline-none"
          placeholder="At least 6 characters"
          type="password"
          autoComplete="new-password"
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>

      {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}
      {success ? <p className="mt-4 text-sm font-medium text-green-700">{success}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="mt-7 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-brand-orange font-bold text-white shadow-soft disabled:opacity-70"
      >
        {loading ? "Submitting..." : "Create account"} <ArrowRight size={18} />
      </button>

      <div className="my-5 flex items-center gap-4">
        <div className="h-px flex-1 bg-brand-line" />
        <span className="text-sm text-zinc-500">or</span>
        <div className="h-px flex-1 bg-brand-line" />
      </div>

      <GoogleAuthButton next="/welcome" disabled={loading} onError={setError} />

      <p className="mt-6 text-center text-sm text-brand-cocoa">
        Already have staff access?{" "}
        <Link href="/login" className="font-bold text-brand-burnt">
          Staff login
        </Link>
      </p>
      <p className="mt-3 text-center text-sm text-brand-cocoa">
        Want to order food?{" "}
        <Link href="/signup" className="font-bold text-brand-burnt">
          Customer sign up
        </Link>
      </p>
    </form>
  );
}
