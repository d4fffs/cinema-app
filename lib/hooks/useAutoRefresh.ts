import { useEffect, useRef } from 'react';
import { usePageVisibility } from './usePageVisibility';

interface UseAutoRefreshOptions {
  enabled?: boolean;
  onRefresh: () => void | Promise<void>;
  interval?: number; // Optional: also refresh periodically (in ms)
}

/**
 * Hook to auto-refresh data when:
 * 1. Tab becomes visible after being hidden
 * 2. Optionally at regular intervals
 */
export function useAutoRefresh({
  enabled = true,
  onRefresh,
  interval,
}: UseAutoRefreshOptions) {
  const isVisible = usePageVisibility();
  const previousVisibility = useRef(isVisible);
  const intervalRef = useRef<NodeJS.Timeout>();

  // Refresh when tab becomes visible
  useEffect(() => {
    if (!enabled) return;

    // If tab just became visible (was hidden before)
    if (isVisible && !previousVisibility.current) {
      console.log('🔄 Tab visible again, refreshing data...');
      onRefresh();
    }

    previousVisibility.current = isVisible;
  }, [isVisible, enabled, onRefresh]);

  // Optional: Periodic refresh when tab is visible
  useEffect(() => {
    if (!enabled || !interval || !isVisible) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      return;
    }

    console.log(`⏰ Setting up periodic refresh every ${interval}ms`);
    intervalRef.current = setInterval(() => {
      console.log('🔄 Periodic refresh...');
      onRefresh();
    }, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, interval, isVisible, onRefresh]);
}
