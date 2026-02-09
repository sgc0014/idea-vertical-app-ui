import {
  getAuthToken,
  getRefreshToken,
  setAuthTokens,
  removeAuthTokens,
} from "./token-utils";
import { refreshAccessToken, RefreshTokenFunction } from "./refresh-token";

/**
 * Creates a refresh token API function for an app
 * @param baseUrl - Base URL for the API
 * @param useHorizonUrl - Whether to use horizon URL (for demand-planner)
 * @returns Refresh token API function
 */
interface RefreshTokenApiResponse {
  data?: {
    token: string;
    refresh_token?: string;
  };
  token?: string;
  refresh_token?: string;
}

export function createRefreshTokenApi(
  baseUrl: string,
  horizonUrl?: string,
  useHorizonUrl?: boolean
): RefreshTokenFunction {
  return async (refreshToken: string) => {
    const url =
      useHorizonUrl && horizonUrl
        ? new URL("/auth/refresh-token", horizonUrl)
        : new URL("/auth/refresh-token", baseUrl);

    const response = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to refresh token");
    }

    const responseData: RefreshTokenApiResponse = await response.json();

    // API may return { data: { token, refresh_token } } or { token, refresh_token }
    const tokenData = responseData.data ?? responseData;

    return {
      token: tokenData.token!,
      refresh_token: tokenData.refresh_token ?? refreshToken, // Use existing if not provided
    };
  };
}

// Track ongoing refresh to prevent multiple simultaneous refresh attempts
// The promise is transformed to throw on null, so it effectively returns non-null tokens
let refreshPromise: Promise<{ token: string; refresh_token: string }> | null =
  null;

/**
 * Attempts to refresh the token and retry the original request
 * @param originalRequest - Function to retry the original request
 * @param refreshApi - Function to refresh the token
 * @returns The result of the retried request
 */
export async function retryWithRefresh<T>(
  originalRequest: () => Promise<T>,
  refreshApi: RefreshTokenFunction
): Promise<T> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    removeAuthTokens();
    throw new Error("No refresh token available");
  }

  // Use existing refresh promise if one is in progress, otherwise create new one
  let promise = refreshPromise;
  if (!promise) {
    promise = refreshAccessToken(refreshToken, refreshApi).then((tokens) => {
      if (!tokens) {
        throw new Error("Failed to refresh token");
      }
      return tokens;
    });
    refreshPromise = promise;
  }

  try {
    // Wait for refresh to complete
    const newTokens = await promise;
    refreshPromise = null; // Clear the promise after use

    // Store the new tokens
    setAuthTokens(newTokens.token, newTokens.refresh_token);

    // Retry the original request
    return originalRequest();
  } catch (error) {
    // Refresh failed, clear the promise
    refreshPromise = null;
    throw error;
  }
}

/**
 * Gets the current refresh promise (for use in ensureValidToken to reuse ongoing refresh)
 * Returns a promise that resolves to non-null tokens (throws if refresh fails)
 */
export function getRefreshPromise(): Promise<{
  token: string;
  refresh_token: string;
}> | null {
  return refreshPromise as Promise<{
    token: string;
    refresh_token: string;
  }> | null;
}

/**
 * Clears the refresh promise (for cleanup)
 */
export function clearRefreshPromise(): void {
  refreshPromise = null;
}
