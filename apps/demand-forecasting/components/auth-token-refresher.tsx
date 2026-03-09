import { ensureValidToken } from "@/lib/http-client";
import { useEffect } from "react";

/**
 * Calls refresh token on mount (e.g. page refresh) to ensure access token is valid
 * before any API requests are made.
 */
export function AuthTokenRefresher() {
  useEffect(() => {
    ensureValidToken();
  }, []);

  return null;
}
