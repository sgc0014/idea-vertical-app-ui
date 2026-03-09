"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { getAuthToken, removeAuthTokens } from "@workspace/shared-lib/auth";

/**
 * Hook to handle automatic logout after idle timeout
 * @param idleTimeoutMinutes - Minutes of inactivity before logout (default: 20)
 * @param enabled - Whether idle detection is enabled (default: true)
 */
export function useIdleTimeout(
  idleTimeoutMinutes: number = 20,
  enabled: boolean = true
) {
  const router = useRouter();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Check if user is authenticated
    const isAuthenticated = !!getAuthToken();
    if (!isAuthenticated) {
      return;
    }

    const idleTimeoutMs = idleTimeoutMinutes * 60 * 1000;

    // Reset the idle timer
    const resetIdleTimer = () => {
      lastActivityRef.current = Date.now();

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        const timeSinceLastActivity = Date.now() - lastActivityRef.current;

        // Double-check that we're still idle
        if (timeSinceLastActivity >= idleTimeoutMs) {
          // Clear tokens and redirect to login
          removeAuthTokens();

          // Only redirect if not already on login page
          if (
            typeof window !== "undefined" &&
            !window.location.pathname.includes("/auth/login")
          ) {
            router.push("/auth/login");
          }
        }
      }, idleTimeoutMs);
    };

    // Track user activity events
    const events = [
      "mousedown",
      "mousemove",
      "keypress",
      "scroll",
      "touchstart",
      "click",
    ];

    const handleActivity = () => {
      resetIdleTimer();
    };

    // Add event listeners
    events.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Initialize the timer
    resetIdleTimer();

    // Cleanup function
    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [idleTimeoutMinutes, enabled, router]);
}
