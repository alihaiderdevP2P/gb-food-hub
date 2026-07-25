import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center py-16 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-sand text-brand-burnt">
        <Icon size={28} />
      </div>
      <h3 className="text-xl font-black">{title}</h3>
      <p className="mt-2 max-w-md text-zinc-500">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
