import { Suspense } from "react";
import { Utensils } from "lucide-react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f8f6f4] p-6">
      <section className="w-full max-w-[390px]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-orange text-white">
            <Utensils />
          </div>
          <h1 className="text-2xl font-black text-brand-burnt">GB FoodHub</h1>
        </div>
        <Suspense fallback={<div className="card p-8 text-center text-zinc-500">Loading...</div>}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
