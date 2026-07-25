import { cn } from "@/lib/cn";
import { statusLabel } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

const statusStyles: Record<OrderStatus, string> = {
  pending: "bg-orange-100 text-brand-burnt",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-amber-100 text-amber-800",
  out_for_delivery: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  refunded: "bg-zinc-200 text-zinc-700",
};

export function StatusBadge({ status }: { status: OrderStatus | string }) {
  const key = status as OrderStatus;
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-bold",
        statusStyles[key] ?? "bg-zinc-100 text-zinc-700"
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
