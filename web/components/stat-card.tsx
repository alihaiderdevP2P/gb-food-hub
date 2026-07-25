import type { LucideIcon } from "lucide-react";

export function StatCard({ icon: Icon, label, value, badge }: { icon: LucideIcon; label: string; value: string; badge?: string }) {
  return (
    <div className="card p-5 sm:p-7">
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-5">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-orange-50 text-brand-burnt sm:h-12 sm:w-12">
          <Icon size={22} />
        </div>
        {badge ? <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-700 sm:px-3 sm:text-sm">{badge}</span> : null}
      </div>
      <div className="text-sm text-zinc-600 sm:text-base">{label}</div>
      <div className="text-2xl font-black sm:text-3xl">{value}</div>
    </div>
  );
}

