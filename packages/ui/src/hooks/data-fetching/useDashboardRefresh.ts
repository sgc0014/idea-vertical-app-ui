import { useEffect, useRef } from "react";
import { useDashboardStore } from "../../context/dashboard-context";

export interface UseDashboardRefreshOptions {
  /**
   * Refresh interval in milliseconds
   * Set to null or 0 to disable auto-refresh
   * @default null
   */
  interval?: number | null;
  
  /**
   * Whether to start refreshing immediately on mount
   * @default true
   */
  autoStart?: boolean;
  
  /**
   * Whether to refresh on window focus
   * @default false
   */
  refreshOnFocus?: boolean;
}

/**
 * Hook for managing silent dashboard refresh
 * 
 * This hook sets up a periodic timer to refresh all dashboard queries
 * without showing skeleton loaders. The refresh is triggered by updating
 * the refreshTrigger state in the dashboard store.
 * 
 * @param options Configuration options for the refresh behavior
 * 
 * @example
 * ```tsx
 * // In your dashboard page/layout
 * useDashboardRefresh({
 *   interval: 30000, // Refresh every 30 seconds
 *   autoStart: true,
 *   refreshOnFocus: true
 * });
 * ```
 */
export const useDashboardRefresh = (options: UseDashboardRefreshOptions = {}) => {
  const {
    interval = null,
    autoStart = true,
    refreshOnFocus = false,
  } = options;

  const {
    triggerRefresh,
    startRefreshing,
    stopRefreshing,
    setRefreshInterval,
  } = useDashboardStore();

  const intervalIdRef = useRef<NodeJS.Timeout | null>(null);
  const isActiveRef = useRef(false);

  // Update the refresh interval in the store
  useEffect(() => {
    setRefreshInterval(interval);
  }, [interval, setRefreshInterval]);

  // Function to perform a refresh
  const performRefresh = () => {
    startRefreshing();
    triggerRefresh();
    
    // Stop the refreshing state after a longer delay to ensure all components
    // have time to read the isRefreshing state before it's reset
    setTimeout(() => {
      stopRefreshing();
    }, 500); // Increased from 100ms to 500ms
  };

  // Function to start the refresh timer
  const startTimer = () => {
    if (!interval || interval <= 0) return;
    
    // Clear any existing timer
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
    }

    isActiveRef.current = true;

    // Set up the periodic timer
    intervalIdRef.current = setInterval(() => {
      if (isActiveRef.current) {
        performRefresh();
      }
    }, interval);
  };

  // Function to stop the refresh timer
  const stopTimer = () => {
    isActiveRef.current = false;
    
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  };

  // Handle window focus events
  useEffect(() => {
    if (!refreshOnFocus) return;

    const handleFocus = () => {
      performRefresh();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshOnFocus]); // eslint-disable-line react-hooks/exhaustive-deps

  // Set up the refresh timer
  useEffect(() => {
    if (autoStart && interval && interval > 0) {
      // Set initial timestamp when auto-refresh starts
      triggerRefresh();
      startTimer();
    }

    // Cleanup on unmount
    return () => {
      stopTimer();
      stopRefreshing();
    };
  }, [interval, autoStart]); // eslint-disable-line react-hooks/exhaustive-deps

  // Return control functions for manual refresh management
  return {
    /**
     * Manually trigger a refresh
     */
    refresh: performRefresh,
    
    /**
     * Start the automatic refresh timer
     */
    start: startTimer,
    
    /**
     * Stop the automatic refresh timer
     */
    stop: stopTimer,
  };
};

export default useDashboardRefresh;

