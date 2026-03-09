"use client";

import { useEffect, useState } from "react";
import { getAuthToken } from "@workspace/shared-lib/auth";

/**
 * Hook that returns the current auth token and updates when it changes
 * This can be used to trigger re-renders when tokens are updated or removed
 */
export function useAuthToken(): string | undefined {
  const [token, setToken] = useState<string | undefined>(() => {
    if (typeof window === "undefined") return undefined;
    return getAuthToken();
  });

  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    // Function to check and update token
    const checkToken = () => {
      const currentToken = getAuthToken();
      setToken(currentToken);
    };

    // Check token on mount
    checkToken();

    // Listen for storage events (when cookies change)
    const handleStorageChange = (e: StorageEvent) => {
      // Cookies don't trigger storage events, but we can listen for custom events
      // or check periodically
      checkToken();
    };

    // Listen for focus events (when user returns to tab)
    const handleFocus = () => {
      checkToken();
    };

    // Listen for custom token update events
    const handleTokenUpdate = () => {
      checkToken();
    };

    // Set up event listeners
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleFocus);
    window.addEventListener(
      "auth-token-updated",
      handleTokenUpdate as EventListener
    );
    window.addEventListener(
      "auth-token-removed",
      handleTokenUpdate as EventListener
    );

    // Also check periodically (every 5 seconds) to catch cookie changes
    const interval = setInterval(checkToken, 5000);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(
        "auth-token-updated",
        handleTokenUpdate as EventListener
      );
      window.removeEventListener(
        "auth-token-removed",
        handleTokenUpdate as EventListener
      );
      clearInterval(interval);
    };
  }, []);

  return token;
}
