"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import { fetchRestaurantOrders, updateOrderStatus } from "@/lib/api/orders";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { subscribeToRestaurantOrders } from "@/lib/realtime";
import { ORDER_STATUS_FLOW, type Order, type OrderStatus } from "@/lib/types";
import { MenuSquare } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

function nextStatus(current: OrderStatus): OrderStatus | null {
  const index = ORDER_STATUS_FLOW.indexOf(current);
  if (index === -1 || index === ORDER_STATUS_FLOW.length - 1) return null;
  return ORDER_STATUS_FLOW[index + 1];
}

function paymentLabel(order: Order): string {
  const payment = order.payments?.[0];
  if (!payment) return "—";
  const method = payment.method.replace(/_/g, " ");
  return `${method} · ${payment.status}`;
}

export default function OrdersPage() {
  const { loading, restaurant } = useWorkspace();
  const { push } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      setOrders(await fetchRestaurantOrders(restaurant.id));
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load orders", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  useEffect(() => {
    if (!restaurant) return;
    const channel = subscribeToRestaurantOrders(restaurant.id, load);
    return () => {
      channel.unsubscribe();
    };
  }, [restaurant, load]);

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        order.order_number.toLowerCase().includes(search.toLowerCase()) ||
        order.profiles?.full_name?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  async function handleAdvance(order: Order) {
    const next = nextStatus(order.status);
    if (!next) return;
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.id, next);
      push(`Order ${order.order_number} moved to ${next.replace(/_/g, " ")}`, "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to update order", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCancel(order: Order) {
    setUpdatingId(order.id);
    try {
      await updateOrderStatus(order.id, "cancelled");
      push(`Order ${order.order_number} cancelled`, "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to cancel order", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading || busy) {
    return (
      <DashboardShell title="Orders" active="Orders">
        <PageLoading label="Loading orders..." />
      </DashboardShell>
    );
  }

  if (!restaurant) {
    return (
      <DashboardShell title="Orders" active="Orders">
        <EmptyState icon={MenuSquare} title="No restaurant selected" description="Assign a branch to manage live orders." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Orders" active="Orders">
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-7">
          <div>
            <h2 className="text-xl font-black sm:text-2xl">Live Orders</h2>
            <p className="text-sm text-zinc-500 sm:text-base">Realtime order queue with preparation workflow.</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            <SearchInput value={search} onChange={setSearch} placeholder="Search orders..." className="w-full sm:min-w-[220px]" />
            <select
              className="rounded-full border border-brand-line px-4 py-3 text-sm outline-none sm:px-5"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              {ORDER_STATUS_FLOW.map((status) => (
                <option key={status} value={status}>
                  {status.replace(/_/g, " ")}
                </option>
              ))}
              <option value="cancelled">cancelled</option>
            </select>
          </div>
        </div>
        <ResponsiveTable
          mobile={
            <div className="divide-y divide-brand-line">
              {filtered.map((order) => {
                const advance = nextStatus(order.status);
                return (
                  <MobileDataCard
                    key={order.id}
                    title={order.order_number}
                    subtitle={order.profiles?.full_name ?? "Guest"}
                    badge={<StatusBadge status={order.status} />}
                    rows={[
                      {
                        label: "Items",
                        value: order.order_items?.map((item) => `${item.name_snapshot} (${item.quantity}x)`).join(", "),
                      },
                      { label: "Amount", value: formatCurrency(order.total_amount) },
                      { label: "Payment", value: paymentLabel(order) },
                      { label: "Placed", value: formatDateTime(order.placed_at) },
                    ]}
                    actions={
                      <>
                        {advance ? (
                          <Button size="sm" onClick={() => handleAdvance(order)} disabled={updatingId === order.id}>
                            {updatingId === order.id ? "..." : `Mark ${advance.replace(/_/g, " ")}`}
                          </Button>
                        ) : null}
                        {order.status !== "cancelled" && order.status !== "delivered" ? (
                          <Button size="sm" variant="danger" onClick={() => handleCancel(order)} disabled={updatingId === order.id}>
                            Cancel
                          </Button>
                        ) : null}
                      </>
                    }
                  />
                );
              })}
            </div>
          }
        >
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-[#f0f0f2]">
              <tr>
                {["Order", "Customer", "Items", "Amount", "Payment", "Status", "Placed", "Actions"].map((h) => (
                  <th key={h} className="px-7 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const advance = nextStatus(order.status);
                return (
                  <tr key={order.id} className="border-t border-brand-line">
                    <td className="px-7 py-6 font-black">{order.order_number}</td>
                    <td className="px-7 py-6">{order.profiles?.full_name ?? "Guest"}</td>
                    <td className="px-7 py-6">
                      {order.order_items?.map((item) => `${item.name_snapshot} (${item.quantity}x)`).join(", ")}
                    </td>
                    <td className="px-7 py-6">{formatCurrency(order.total_amount)}</td>
                    <td className="px-7 py-6 text-sm capitalize">{paymentLabel(order)}</td>
                    <td className="px-7 py-6">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-7 py-6 text-sm text-zinc-500">{formatDateTime(order.placed_at)}</td>
                    <td className="px-7 py-6">
                      <div className="flex flex-wrap gap-2">
                        {advance ? (
                          <Button
                            size="sm"
                            onClick={() => handleAdvance(order)}
                            disabled={updatingId === order.id}
                          >
                            {updatingId === order.id ? "..." : `Mark ${advance.replace(/_/g, " ")}`}
                          </Button>
                        ) : null}
                        {order.status !== "cancelled" && order.status !== "delivered" ? (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleCancel(order)}
                            disabled={updatingId === order.id}
                          >
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 ? (
            <EmptyState icon={MenuSquare} title="No orders found" description="Orders will appear here in realtime." />
          ) : null}
        </ResponsiveTable>
      </section>
    </DashboardShell>
  );
}
