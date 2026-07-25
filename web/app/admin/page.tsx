"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import { fetchPlatformAnalytics } from "@/lib/api/analytics";
import { fetchPlatformOrders } from "@/lib/api/orders";
import {
  approveRestaurant,
  fetchPendingRestaurants,
  getPlatformStats,
  rejectRestaurant,
} from "@/lib/api/restaurants";
import { formatCompactCurrency, formatCurrency, formatDateTime } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { Store, Users, WalletCards } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

type PendingRestaurant = Awaited<ReturnType<typeof fetchPendingRestaurants>>[number];

export default function AdminPage() {
  const { push } = useToast();
  const [stats, setStats] = useState({
    totalRestaurants: 0,
    activeRestaurants: 0,
    totalUsers: 0,
    totalRevenue: 0,
    totalOrders: 0,
  });
  const [pending, setPending] = useState<PendingRestaurant[]>([]);
  const [orders, setOrders] = useState<Awaited<ReturnType<typeof fetchPlatformOrders>>>([]);
  const [chart, setChart] = useState<{ name: string; revenue: number }[]>([]);
  const [busy, setBusy] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const [statRows, pendingRows, orderRows, analyticsRows] = await Promise.all([
        getPlatformStats(),
        fetchPendingRestaurants(),
        fetchPlatformOrders(15),
        fetchPlatformAnalytics(30),
      ]);
      setStats(statRows);
      setPending(pendingRows);
      setOrders(orderRows);

      const grouped = new Map<string, number>();
      for (const row of analyticsRows) {
        const key = new Date(row.metric_date).toLocaleDateString("en-PK", { month: "short", day: "numeric" });
        grouped.set(key, (grouped.get(key) ?? 0) + row.gross_revenue);
      }
      setChart([...grouped.entries()].slice(-7).map(([name, revenue]) => ({ name, revenue })));
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load admin dashboard", "error");
    } finally {
      setBusy(false);
    }
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  const badgeText = useMemo(
    () => `${stats.activeRestaurants} active`,
    [stats.activeRestaurants]
  );

  async function handleApprove(id: string) {
    setActingId(id);
    try {
      await approveRestaurant(id);
      push("Restaurant approved", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to approve restaurant", "error");
    } finally {
      setActingId(null);
    }
  }

  async function handleReject(id: string) {
    if (!confirm("Reject and remove this restaurant request?")) return;
    setActingId(id);
    try {
      await rejectRestaurant(id);
      push("Restaurant request rejected", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to reject restaurant", "error");
    } finally {
      setActingId(null);
    }
  }

  if (busy) {
    return (
      <DashboardShell title="Super Admin Dashboard" active="Platform Admin">
        <PageLoading label="Loading platform data..." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Super Admin Dashboard" active="Platform Admin">
      <div className="grid gap-5 lg:grid-cols-3">
        <StatCard icon={WalletCards} label="Total Revenue" value={formatCompactCurrency(stats.totalRevenue)} badge="Platform" />
        <StatCard icon={Store} label="Total Restaurants" value={String(stats.totalRestaurants)} badge={badgeText} />
        <StatCard icon={Users} label="Total Platform Users" value={String(stats.totalUsers)} badge={`${stats.totalOrders} orders`} />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card p-5 sm:p-8">
          <h2 className="text-xl font-black sm:text-2xl">Revenue Analytics</h2>
          <p className="text-sm text-zinc-500 sm:text-base">Platform revenue trend</p>
          <div className="mt-6 h-[240px] sm:mt-8 sm:h-[330px]">
            {chart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Bar dataKey="revenue" fill="#a94f00" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={WalletCards} title="No analytics yet" description="Platform analytics will appear as branches operate." />
            )}
          </div>
        </section>

        <section className="card p-7">
          <h2 className="text-xl font-black">New Requests</h2>
          {pending.length === 0 ? (
            <p className="mt-6 text-zinc-500">No pending restaurant approvals.</p>
          ) : (
            pending.map((restaurant) => (
              <div key={restaurant.id} className="mb-5 rounded-card border border-brand-line p-4">
                <div className="font-black">{restaurant.name}</div>
                <div className="text-sm text-zinc-500">{restaurant.address}</div>
                <div className="text-sm text-zinc-500">{restaurant.profiles?.full_name ?? "Unknown owner"}</div>
                <div className="mt-4 flex gap-3">
                  <Button size="sm" onClick={() => handleApprove(restaurant.id)} disabled={actingId === restaurant.id}>
                    Approve
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleReject(restaurant.id)} disabled={actingId === restaurant.id}>
                    Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="p-4 text-lg font-black sm:p-7 sm:text-xl">Recent Platform Activity</div>
        <ResponsiveTable
          mobile={
            <div className="divide-y divide-brand-line">
              {orders.map((order) => (
                <MobileDataCard
                  key={order.id}
                  title={order.order_number}
                  subtitle={order.profiles?.full_name ?? "Guest"}
                  badge={<StatusBadge status={order.status} />}
                  rows={[
                    { label: "Restaurant", value: order.restaurants?.name ?? "—" },
                    { label: "Amount", value: formatCurrency(order.total_amount) },
                    { label: "Placed", value: formatDateTime(order.placed_at) },
                  ]}
                />
              ))}
            </div>
          }
        >
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-[#f0f0f2]">
              <tr>
                {["Order ID", "Customer", "Restaurant", "Amount", "Status", "Placed"].map((h) => (
                  <th key={h} className="px-7 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-brand-line">
                  <td className="px-7 py-6">{order.order_number}</td>
                  <td className="px-7 py-6">{order.profiles?.full_name ?? "Guest"}</td>
                  <td className="px-7 py-6">{order.restaurants?.name ?? "—"}</td>
                  <td className="px-7 py-6 font-bold">{formatCurrency(order.total_amount)}</td>
                  <td className="px-7 py-6">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-7 py-6 text-sm text-zinc-500">{formatDateTime(order.placed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      </section>
    </DashboardShell>
  );
}
