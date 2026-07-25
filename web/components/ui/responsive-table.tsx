import type { ReactNode } from "react";

export function ResponsiveTable({
  mobile,
  children,
}: {
  mobile: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <div className="md:hidden">{mobile}</div>
      <div className="hidden overflow-x-auto md:block">{children}</div>
    </>
  );
}

export function MobileDataCard({
  title,
  subtitle,
  badge,
  rows,
  actions,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  rows: { label: string; value: ReactNode }[];
  actions?: ReactNode;
}) {
  return (
    <article className="border-b border-brand-line p-4 last:border-b-0 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-black">{title}</div>
          {subtitle ? <div className="truncate text-sm text-zinc-500">{subtitle}</div> : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      <dl className="space-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-zinc-500">{row.label}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
    </article>
  );
}
