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
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-rose-tint border-t-rose-brand" />
      <span className="text-xs font-medium tracking-wider text-ink-muted">Loading...</span>
    </div>
  );
}
