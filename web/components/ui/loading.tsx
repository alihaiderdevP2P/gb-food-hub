export function PageLoading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <div className="text-center">
        <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-brand-line border-t-brand-orange" />
        <p className="font-medium text-zinc-500">{label}</p>
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-6">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-14 animate-pulse rounded-2xl bg-[#f0f0f2]" />
      ))}
    </div>
  );
}
