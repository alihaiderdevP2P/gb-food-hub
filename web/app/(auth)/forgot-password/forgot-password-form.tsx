"use client";

import { createClient } from "@/lib/supabase";
import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/dashboard/settings`,
    });

    if (resetError) {
      setError(resetError.message);
      setLoading(false);
      return;
    }

    setSuccess("Password reset link sent. Check your email.");
    setLoading(false);
  }

  return (
    <form className="card p-8" onSubmit={handleSubmit}>
      <h2 className="text-3xl font-black">Reset Password</h2>
      <p className="mt-2 text-brand-cocoa">Enter your email and we&apos;ll send a reset link.</p>

      <label className="mt-8 block text-sm font-bold" htmlFor="email">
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

      {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}
      {success ? <p className="mt-4 text-sm font-medium text-green-700">{success}</p> : null}

      <button
        type="submit"
        disabled={loading}
        className="mt-7 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-brand-orange font-bold text-white shadow-soft disabled:opacity-70"
      >
        {loading ? "Sending..." : "Send Reset Link"} <ArrowRight size={18} />
      </button>

      <p className="mt-6 text-center text-sm text-brand-cocoa">
        <Link href="/login" className="font-bold text-brand-burnt">
          Back to login
        </Link>
      </p>
    </form>
  );
}
