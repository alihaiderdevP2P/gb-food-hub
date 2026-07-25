"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { StatCard } from "@/components/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import { fetchRestaurantAnalytics } from "@/lib/api/analytics";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import type { AnalyticsRow } from "@/lib/types";
import { ChartColumn, CircleX, Clock3, ShoppingCart } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function AnalyticsPage() {
  const { loading, restaurant } = useWorkspace();
  const { push } = useToast();
  const [rows, setRows] = useState<AnalyticsRow[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      setRows(await fetchRestaurantAnalytics(restaurant.id, 30));
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load analytics", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  const summary = useMemo(() => {
    const totalOrders = rows.reduce((sum, row) => sum + row.total_orders, 0);
    const totalRevenue = rows.reduce((sum, row) => sum + row.gross_revenue, 0);
    const cancelled = rows.reduce((sum, row) => sum + row.cancelled_orders, 0);
    const avgPrep =
      rows.length > 0
        ? rows.reduce((sum, row) => sum + Number(row.average_prep_minutes), 0) / rows.length
        : 0;
    return { totalOrders, totalRevenue, cancelled, avgPrep };
  }, [rows]);

  const chartData = rows.map((row) => ({
    date: new Date(row.metric_date).toLocaleDateString("en-PK", { month: "short", day: "numeric" }),
    orders: row.total_orders,
    revenue: row.gross_revenue,
    cancelled: row.cancelled_orders,
  }));

  if (loading || busy) {
    return (
      <DashboardShell title="Analytics" active="Analytics">
        <PageLoading label="Loading analytics..." />
      </DashboardShell>
    );
  }

  if (!restaurant) {
    return (
      <DashboardShell title="Analytics" active="Analytics">
        <EmptyState icon={ChartColumn} title="No analytics workspace" description="Select a restaurant to view performance metrics." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Analytics" active="Analytics">
      <div className="mb-8">
        <h2 className="text-2xl font-black sm:text-3xl">Branch Analytics</h2>
        <p className="text-zinc-500">30-day operational intelligence for {restaurant.name}</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        <StatCard icon={ShoppingCart} label="Total Orders" value={String(summary.totalOrders)} />
        <StatCard icon={ChartColumn} label="Gross Revenue" value={formatCompactCurrency(summary.totalRevenue)} />
        <StatCard icon={CircleX} label="Cancelled Orders" value={String(summary.cancelled)} />
        <StatCard icon={Clock3} label="Avg Prep Time" value={`${summary.avgPrep.toFixed(1)} min`} />
      </div>

      <section className="card mt-8 p-5 sm:p-8">
        <h3 className="text-xl font-black sm:text-2xl">Orders & Revenue Trend</h3>
        <div className="mt-6 h-[260px] sm:mt-8 sm:h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#efe4dd" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip formatter={(value: number, name: string) => (name === "revenue" ? formatCurrency(value) : value)} />
              <Line yAxisId="left" type="monotone" dataKey="orders" stroke="#a94f00" strokeWidth={3} dot={false} />
              <Line yAxisId="right" type="monotone" dataKey="revenue" stroke="#ff7900" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card mt-8 overflow-hidden">
        <div className="p-4 text-lg font-black sm:p-7 sm:text-xl">Daily Metrics</div>
        <ResponsiveTable
          mobile={
            <div className="divide-y divide-brand-line">
              {rows.map((row) => (
                <MobileDataCard
                  key={row.id}
                  title={row.metric_date}
                  rows={[
                    { label: "Orders", value: row.total_orders },
                    { label: "Revenue", value: formatCurrency(row.gross_revenue) },
                    { label: "Cancelled", value: row.cancelled_orders },
                    { label: "Avg Prep", value: `${row.average_prep_minutes} min` },
                  ]}
                />
              ))}
            </div>
          }
        >
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-[#f0f0f2]">
              <tr>
                {["Date", "Orders", "Revenue", "Cancelled", "Avg Prep"].map((h) => (
                  <th key={h} className="px-7 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-brand-line">
                  <td className="px-7 py-5">{row.metric_date}</td>
                  <td className="px-7 py-5">{row.total_orders}</td>
                  <td className="px-7 py-5">{formatCurrency(row.gross_revenue)}</td>
                  <td className="px-7 py-5">{row.cancelled_orders}</td>
                  <td className="px-7 py-5">{row.average_prep_minutes} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      </section>
    </DashboardShell>
  );
}
