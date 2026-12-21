export function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="aspect-[4/5] animate-img-shimmer" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 animate-img-shimmer rounded" />
        <div className="h-4 w-5/6 animate-img-shimmer rounded" />
        <div className="h-4 w-1/2 animate-img-shimmer rounded" />
      </div>
    </div>
  );
}
