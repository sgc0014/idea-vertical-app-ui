import {
  getAuthToken,
  getRefreshToken,
  removeAuthTokens,
  setAuthTokens,
} from "./token-utils";
import { RefreshTokenFunction, isTokenExpired } from "./refresh-token";
import { getRefreshPromise, clearRefreshPromise } from "./http-client-refresh";

/**
 * Ensures a valid access token on app load/refresh. Call when user refreshes the page
 * to proactively refresh the token before any API calls. Skips on auth pages and public URLs.
 * @param refreshApi - Function to refresh the token
 */
export async function ensureValidToken(
  refreshApi: RefreshTokenFunction
): Promise<void> {
  if (typeof window === "undefined") return;

  const pathname = window.location.pathname;
  if (pathname.startsWith("/auth") || pathname.includes("/share/chat")) return;

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    removeAuthTokens();
    window.location.href = "/auth/login";
    return;
  }

  // Skip refresh if current access token is still valid
  const currentToken = getAuthToken();
  if (currentToken && !isTokenExpired(currentToken)) {
    return;
  }

  try {
    // Reuse existing refresh promise if one is in progress
    let promise = getRefreshPromise();
    if (!promise) {
      promise = refreshApi(refreshToken);
    }

    const newTokens = await promise;

    if (!newTokens) {
      throw new Error("Failed to refresh token");
    }

    // Store the new tokens
    setAuthTokens(newTokens.token, newTokens.refresh_token);
  } catch {
    // removeAuthTokens already called by refreshAccessToken - next API call will redirect to login
    clearRefreshPromise();
  }
}
