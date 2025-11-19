import { useEffect, useRef, useCallback } from "react";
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
 *   autoStart: true
 * });
 * ```
 */
export const useDashboardRefresh = (options: UseDashboardRefreshOptions = {}) => {
  const {
    interval = null,
    autoStart = true,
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

  // Helper function to check if any dialog is open in the DOM
  // This is a fallback check in case the store state is not yet updated
  const isDialogOpenInDOM = useCallback((): boolean => {
    if (typeof document === "undefined") return false;
    // Check for Radix UI dialog overlay (has data-state="open")
    const dialogOverlay = document.querySelector('[data-radix-dialog-overlay][data-state="open"]');
    // Also check for any element with data-state="open" that looks like a dialog
    const openDialog = document.querySelector('[data-state="open"][role="dialog"]');
    return !!(dialogOverlay || openDialog);
  }, []);

  // Function to perform a refresh
  // Read hasDialogOpen directly from store to avoid stale closure issues
  const performRefresh = useCallback(() => {
    // Get the latest dialog state from the store to avoid stale closures
    const store = useDashboardStore.getState();
    // Don't refresh if a dialog is open (check both store and DOM as fallback)
    if (store.hasDialogOpen || isDialogOpenInDOM()) {
      return;
    }
    
    startRefreshing();
    triggerRefresh();
    
    // Stop the refreshing state after a longer delay to ensure all components
    // have time to read the isRefreshing state before it's reset
    setTimeout(() => {
      stopRefreshing();
    }, 500); // Increased from 100ms to 500ms
  }, [startRefreshing, triggerRefresh, stopRefreshing, isDialogOpenInDOM]);

  // Function to start the refresh timer
  const startTimer = useCallback(() => {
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
  }, [interval, performRefresh]);

  // Function to stop the refresh timer
  const stopTimer = useCallback(() => {
    isActiveRef.current = false;
    
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  }, []);


  // Set up the refresh timer
  useEffect(() => {
    if (autoStart && interval && interval > 0) {
      // Set initial timestamp when auto-refresh starts
      // Use performRefresh to check dialog state, but only if no dialog is open
      const store = useDashboardStore.getState();
      if (!store.hasDialogOpen && !isDialogOpenInDOM()) {
        triggerRefresh();
      }
      startTimer();
    }

    // Cleanup on unmount
    return () => {
      stopTimer();
      stopRefreshing();
    };
  }, [interval, autoStart, startTimer, stopTimer, stopRefreshing, triggerRefresh, isDialogOpenInDOM]);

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

