"use client";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { getAuthCallbackUrl } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase";
import { ArrowRight, Lock, Mail, Phone, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function CustomerSignupForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
        },
        emailRedirectTo: getAuthCallbackUrl("/welcome"),
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/welcome");
      router.refresh();
      return;
    }

    setSuccess("Account created. Check your email to confirm, then sign in.");
    setLoading(false);
  }

  return (
    <form className="card p-8" onSubmit={handleSubmit}>
      <h2 className="text-3xl font-black">Order Food Online</h2>
      <p className="mt-2 text-brand-cocoa">
        Create a customer account to browse restaurants and place orders in the mobile app.
      </p>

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
        {loading ? "Creating account..." : "Create Customer Account"} <ArrowRight size={18} />
      </button>

      <div className="my-5 flex items-center gap-4">
        <div className="h-px flex-1 bg-brand-line" />
        <span className="text-sm text-zinc-500">or</span>
        <div className="h-px flex-1 bg-brand-line" />
      </div>

      <GoogleAuthButton next="/welcome" disabled={loading} onError={setError} />

      <p className="mt-6 text-center text-sm text-brand-cocoa">
        Restaurant staff?{" "}
        <Link href="/login" className="font-bold text-brand-burnt">
          Staff login
        </Link>
      </p>
    </form>
  );
}
