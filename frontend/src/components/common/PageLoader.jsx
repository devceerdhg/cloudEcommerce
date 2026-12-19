import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function RouteProgressBar() {
  const location = useLocation();
  const [animKey, setAnimKey] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setAnimKey((k) => k + 1);
  }, [location.pathname, location.search]);

  if (animKey === 0) return null;

  return (
    <div
      key={animKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] overflow-hidden"
    >
      <div className="animate-top-progress h-full bg-gradient-to-r from-rose-brand via-rose-deep to-ink" />
    </div>
  );
}

export function PageSpinner() {
  return (
    <div className="animate-soft-fade flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-rose-tint border-t-rose-brand" />
      <span className="text-xs font-medium tracking-wider text-ink-muted">Loading...</span>
    </div>
  );
}

export function StorefrontBootstrapSkeleton() {
  return (
    <div className="animate-soft-fade min-h-screen bg-canvas">
      {/* Top Announcement Strip Skeleton */}
      <div className="h-8 w-full bg-ink/90" />

      {/* Navbar Skeleton */}
      <header className="border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="h-6 w-32 animate-pulse rounded-lg bg-line/70" />
          <div className="hidden items-center gap-6 md:flex">
            <div className="h-3.5 w-12 animate-pulse rounded bg-line/60" />
            <div className="h-3.5 w-16 animate-pulse rounded bg-line/60" />
            <div className="h-3.5 w-20 animate-pulse rounded bg-line/60" />
            <div className="h-3.5 w-14 animate-pulse rounded bg-line/60" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 animate-pulse rounded-full bg-line/60" />
            <div className="h-9 w-9 animate-pulse rounded-full bg-line/60" />
            <div className="h-9 w-9 animate-pulse rounded-full bg-rose-tint" />
          </div>
        </div>
      </header>

      {/* Main Content Skeleton */}
      <main className="mx-auto w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        {/* Hero Banner Skeleton */}
        <div className="relative h-56 w-full animate-pulse overflow-hidden rounded-3xl border border-line bg-white sm:h-80 lg:h-[400px]">
          <div className="flex h-full flex-col justify-center gap-3 p-6 sm:p-12">
            <div className="h-3 w-28 rounded-full bg-rose-tint" />
            <div className="h-8 w-2/3 max-w-md rounded-xl bg-line/60" />
            <div className="h-4 w-1/2 max-w-sm rounded-lg bg-line/45" />
            <div className="mt-2 h-10 w-32 rounded-full bg-ink/15" />
          </div>
        </div>

        {/* Category Strip Skeleton */}
        <div className="space-y-4">
          <div className="h-7 w-44 animate-pulse rounded-lg bg-line/65" />
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-6">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-line bg-white p-3"
              >
                <div className="h-16 w-full rounded-xl bg-rose-tint/50" />
                <div className="mx-auto mt-2.5 h-3 w-20 rounded bg-line/60" />
              </div>
            ))}
          </div>
        </div>

        {/* Product Grid Skeleton */}
        <div className="space-y-4">
          <div className="h-7 w-36 animate-pulse rounded-lg bg-line/65" />
          <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-line bg-white p-3"
              >
                <div className="aspect-[4/5] w-full animate-pulse rounded-xl bg-rose-tint/50" />
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-3/4 animate-pulse rounded bg-line/65" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-line/45" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-rose-tint" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
