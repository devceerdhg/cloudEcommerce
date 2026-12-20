import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Syncs an Admin page's active sub-tab with the `?tab=` URL query parameter so
 * sidebar deep-links, browser back/forward, and page reloads all land on the exact tab.
 */
export function useUrlTab(validIds, defaultTab) {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('tab');
  const activeTab = raw && validIds.includes(raw) ? raw : defaultTab;

  const setActiveTab = useCallback(
    (nextTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!nextTab || nextTab === defaultTab) {
            next.delete('tab');
          } else {
            next.set('tab', nextTab);
          }
          return next;
        },
        { replace: true }
      );
    },
    [defaultTab, setSearchParams]
  );

  return [activeTab, setActiveTab];
}
