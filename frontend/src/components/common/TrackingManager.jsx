import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { bootstrapTracking, captureAttributionFromUrl, trackEvent } from '../../utils/tracker';

export function TrackingManager() {
  const location = useLocation();
  const readyRef = useRef(false);
  const lastTrackedPathRef = useRef('');

  useEffect(() => {
    let active = true;
    bootstrapTracking().then(() => {
      if (!active) return;
      readyRef.current = true;
      const fullPath = location.pathname + location.search;
      if (!location.pathname.startsWith('/admin') && lastTrackedPathRef.current !== fullPath) {
        lastTrackedPathRef.current = fullPath;
        trackEvent('PageView');
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    captureAttributionFromUrl();
    if (!readyRef.current) return;
    const fullPath = location.pathname + location.search;
    if (!location.pathname.startsWith('/admin') && lastTrackedPathRef.current !== fullPath) {
      lastTrackedPathRef.current = fullPath;
      trackEvent('PageView');
    }
  }, [location.pathname, location.search]);

  return null;
}
