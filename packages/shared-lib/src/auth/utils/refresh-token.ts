import { jwtDecode } from "jwt-decode";
import {
  getRefreshToken,
  setAuthTokens,
  removeAuthTokens,
} from "./token-utils";
import { RefreshTokenResponse } from "../types";

/**
 * Type for the refresh token API function
 */
export type RefreshTokenFunction = (
  refreshToken: string
) => Promise<RefreshTokenResponse>;

/**
 * Refreshes the access token using the refresh token
 * @param refreshToken - The refresh token
 * @param refreshApi - Function to call the refresh token API
 * @returns The new tokens or null if refresh failed
 */
export async function refreshAccessToken(
  refreshToken: string,
  refreshApi: RefreshTokenFunction
): Promise<{ token: string; refresh_token: string } | null> {
  try {
    const response = await refreshApi(refreshToken);
    return {
      token: response.token,
      refresh_token: response.refresh_token,
    };
  } catch (error) {
    console.error("Failed to refresh token:", error);
    // Clear tokens on refresh failure
    removeAuthTokens();
    return null;
  }
}

/**
 * Checks if a token is expired or about to expire
 * @param token - JWT token to check
 * @param bufferSeconds - Buffer time in seconds before considering token expired (default: 60)
 * @returns true if token is expired or about to expire
 */
export function isTokenExpired(
  token: string | undefined,
  bufferSeconds: number = 60
): boolean {
  if (!token) return true;

  try {
    const decoded = jwtDecode(token) as { exp?: number };
    if (!decoded.exp) return true;

    const expirationTime = decoded.exp * 1000; // Convert to milliseconds
    const currentTime = Date.now();
    const bufferTime = bufferSeconds * 1000;

    return currentTime >= expirationTime - bufferTime;
  } catch (error) {
    console.error("Error checking token expiration:", error);
    return true;
  }
}
