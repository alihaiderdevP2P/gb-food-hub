"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { buildWeeklyChart } from "@/lib/api/analytics";
import { fetchRestaurantOrders, getOrderStats, getTopDishes } from "@/lib/api/orders";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import type { Order } from "@/lib/types";
import { Eye, Hourglass, ShoppingCart, Store, WalletCards } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export default function DashboardPage() {
  const { loading, profile, restaurant, error } = useWorkspace();
  const { push } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState({ totalOrders: 0, totalRevenue: 0, pendingOrders: 0 });
  const [topDishes, setTopDishes] = useState<{ name: string; sales: number; revenue: number }[]>([]);
  const [chart, setChart] = useState<{ name: string; revenue: number }[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      const [orderRows, statRows, dishRows, chartRows] = await Promise.all([
        fetchRestaurantOrders(restaurant.id, 10),
        getOrderStats(restaurant.id),
        getTopDishes(restaurant.id),
        buildWeeklyChart(restaurant.id),
      ]);
      setOrders(orderRows);
      setStats(statRows);
      setTopDishes(dishRows);
      setChart(chartRows);
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load dashboard", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  const filteredOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.order_number.toLowerCase().includes(search.toLowerCase()) ||
          order.profiles?.full_name?.toLowerCase().includes(search.toLowerCase())
      ),
    [orders, search]
  );

  if (loading || busy) {
    return (
      <DashboardShell title="Dashboard Overview" active="Dashboard">
        <PageLoading label="Loading dashboard..." />
      </DashboardShell>
    );
  }

  if (error || !restaurant) {
    return (
      <DashboardShell title="Dashboard Overview" active="Dashboard">
        <EmptyState
          icon={Store}
          title="No restaurant workspace"
          description={error ?? "Create or approve a restaurant to manage branch operations."}
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Dashboard Overview" active="Dashboard">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-brand-burnt">Welcome back, {profile?.full_name ?? "Admin"}</p>
          <h2 className="text-2xl font-black sm:text-3xl lg:text-4xl">{restaurant.name} Performance</h2>
        </div>
        <button
          type="button"
          onClick={load}
          className="rounded-full bg-brand-burnt px-7 py-3 font-bold text-white"
        >
          Refresh Data
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <StatCard icon={ShoppingCart} label="Total Orders" value={String(stats.totalOrders)} badge="Live" />
        <StatCard icon={WalletCards} label="Total Revenue (PKR)" value={formatCurrency(stats.totalRevenue)} badge="Branch" />
        <StatCard icon={Hourglass} label="Pending Orders" value={String(stats.pendingOrders)} badge="Priority" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_320px]">
        <section className="card p-5 sm:p-7">
          <h3 className="text-xl font-black sm:text-2xl">Revenue Trends</h3>
          <p className="text-sm text-zinc-500 sm:text-base">Weekly performance analysis</p>
          <div className="mt-6 h-[240px] sm:mt-8 sm:h-[330px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: number) => formatCurrency(value)} />
                <Bar dataKey="revenue" radius={[8, 8, 0, 0]} fill="#a94f00" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card p-5 sm:p-7">
          <h3 className="text-xl font-black sm:text-2xl">Top Dishes</h3>
          {topDishes.length === 0 ? (
            <p className="mt-6 text-zinc-500">No sales data yet.</p>
          ) : (
            topDishes.map((dish) => (
              <div key={dish.name} className="mb-5 flex items-center justify-between">
                <div>
                  <div className="font-bold">{dish.name}</div>
                  <div className="text-sm text-zinc-500">{dish.sales} sales</div>
                </div>
                <div>{formatCurrency(dish.revenue)}</div>
              </div>
            ))
          )}
        </section>
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-7">
          <div>
            <h3 className="text-xl font-black sm:text-2xl">Recent Orders</h3>
            <p className="text-sm text-zinc-500 sm:text-base">Monitor live branch activity</p>
          </div>
          <SearchInput value={search} onChange={setSearch} placeholder="Search order or customer..." className="w-full min-w-0 sm:min-w-[260px] sm:flex-1 sm:max-w-xs" />
        </div>
        <ResponsiveTable
          mobile={
            <div className="divide-y divide-brand-line">
              {filteredOrders.map((order) => (
                <MobileDataCard
                  key={order.id}
                  title={order.order_number}
                  subtitle={order.profiles?.full_name ?? "Guest"}
                  badge={<StatusBadge status={order.status} />}
                  rows={[
                    {
                      label: "Items",
                      value: order.order_items?.map((item) => `${item.name_snapshot} (${item.quantity}x)`).join(", ") ?? "—",
                    },
                    { label: "Amount", value: formatCurrency(order.total_amount) },
                    { label: "Placed", value: formatDateTime(order.placed_at) },
                  ]}
                />
              ))}
            </div>
          }
        >
          <table className="w-full min-w-[800px] text-left">
            <thead className="bg-[#f0f0f2] text-zinc-600">
              <tr>
                {["Order ID", "Customer", "Items", "Amount", "Status", "Placed", "Action"].map((h) => (
                  <th key={h} className="px-7 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id} className="border-t border-brand-line">
                  <td className="px-7 py-6 font-black">{order.order_number}</td>
                  <td className="px-7 py-6">{order.profiles?.full_name ?? "Guest"}</td>
                  <td className="px-7 py-6">
                    {order.order_items?.map((item) => `${item.name_snapshot} (${item.quantity}x)`).join(", ") ?? "—"}
                  </td>
                  <td className="px-7 py-6 font-bold">{formatCurrency(order.total_amount)}</td>
                  <td className="px-7 py-6">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-7 py-6 text-sm text-zinc-500">{formatDateTime(order.placed_at)}</td>
                  <td className="px-7 py-6">
                    <Eye className="text-brand-burnt" size={18} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      </section>
    </DashboardShell>
  );
}
