"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { getRevenueBreakdown } from "@/lib/api/analytics";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { CreditCard, ShoppingBag, Store, WalletCards } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const COLORS = ["#a94f00", "#ff7900", "#60483d", "#20242a"];

export default function RevenuePage() {
  const { loading, restaurant } = useWorkspace();
  const { push } = useToast();
  const [breakdown, setBreakdown] = useState({
    deliveryRevenue: 0,
    posRevenue: 0,
    totalRevenue: 0,
    paymentMethods: [] as { method: string; amount: number }[],
    posCount: 0,
    orderCount: 0,
  });
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      setBreakdown(await getRevenueBreakdown(restaurant.id));
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load revenue", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  const channelData = [
    { name: "Delivery Orders", value: breakdown.deliveryRevenue },
    { name: "POS In-Store", value: breakdown.posRevenue },
  ].filter((item) => item.value > 0);

  if (loading || busy) {
    return (
      <DashboardShell title="Revenue" active="Revenue">
        <PageLoading label="Loading revenue..." />
      </DashboardShell>
    );
  }

  if (!restaurant) {
    return (
      <DashboardShell title="Revenue" active="Revenue">
        <EmptyState icon={WalletCards} title="No revenue data" description="Select a restaurant to view revenue breakdown." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Revenue" active="Revenue">
      <div className="mb-8">
        <h2 className="text-2xl font-black sm:text-3xl">Revenue Overview</h2>
        <p className="text-zinc-500">Delivery and POS revenue for {restaurant.name}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        <StatCard icon={WalletCards} label="Total Revenue" value={formatCurrency(breakdown.totalRevenue)} />
        <StatCard icon={ShoppingBag} label="Delivery Revenue" value={formatCurrency(breakdown.deliveryRevenue)} />
        <StatCard icon={Store} label="POS Revenue" value={formatCurrency(breakdown.posRevenue)} />
        <StatCard icon={CreditCard} label="POS Transactions" value={String(breakdown.posCount)} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card p-5 sm:p-8">
          <h3 className="text-xl font-black sm:text-2xl">Revenue Channels</h3>
          <div className="mt-6 h-[260px] sm:mt-8 sm:h-[320px]">
            {channelData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={channelData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} label>
                    {channelData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-zinc-500">No revenue recorded yet</div>
            )}
          </div>
        </section>

        <section className="card p-5 sm:p-8">
          <h3 className="text-xl font-black sm:text-2xl">POS Payment Methods</h3>
          <div className="mt-6 space-y-4">
            {breakdown.paymentMethods.length === 0 ? (
              <p className="text-zinc-500">No POS payments yet.</p>
            ) : (
              breakdown.paymentMethods.map((item) => (
                <div key={item.method} className="flex items-center justify-between rounded-2xl bg-brand-sand px-5 py-4">
                  <span className="font-bold uppercase">{item.method}</span>
                  <span>{formatCurrency(item.amount)}</span>
                </div>
              ))
            )}
          </div>
          <div className="mt-8 rounded-2xl border border-brand-line p-5">
            <div className="flex justify-between">
              <span>Delivery orders</span>
              <span className="font-bold">{breakdown.orderCount}</span>
            </div>
            <div className="mt-3 flex justify-between">
              <span>POS invoices</span>
              <span className="font-bold">{breakdown.posCount}</span>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
