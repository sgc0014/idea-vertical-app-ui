import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import {
  AUTH_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
} from "../constants";
import { UserDetails } from "../types";

/**
 * Gets the authentication token from cookies
 */
export function getAuthToken(): string | undefined {
  return Cookies.get(AUTH_TOKEN_COOKIE_NAME);
}

/**
 * Sets the authentication token in cookies
 */
export function setAuthToken(
  token: string,
  options?: {
    expires?: number | Date;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
  }
): void {
  Cookies.set(AUTH_TOKEN_COOKIE_NAME, token, {
    expires: options?.expires ?? 7,
    secure: options?.secure ?? true,
    sameSite: options?.sameSite ?? "strict",
  });

  // Dispatch custom event to notify listeners of token update
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-token-updated"));
  }
}

/**
 * Removes the authentication token from cookies
 */
export function removeAuthToken(): void {
  Cookies.remove(AUTH_TOKEN_COOKIE_NAME);

  // Dispatch custom event to notify listeners of token removal
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth-token-removed"));
  }
}

/**
 * Gets the refresh token from cookies
 */
export function getRefreshToken(): string | undefined {
  return Cookies.get(REFRESH_TOKEN_COOKIE_NAME);
}

/**
 * Sets the refresh token in cookies
 */
export function setRefreshToken(
  refreshToken: string,
  options?: {
    expires?: number | Date;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
  }
): void {
  Cookies.set(REFRESH_TOKEN_COOKIE_NAME, refreshToken, {
    expires: options?.expires ?? 30, // Refresh tokens typically last longer
    secure: options?.secure ?? true,
    sameSite: options?.sameSite ?? "strict",
  });
}

/**
 * Removes the refresh token from cookies
 */
export function removeRefreshToken(): void {
  Cookies.remove(REFRESH_TOKEN_COOKIE_NAME);
}

/**
 * Sets both access token and refresh token
 */
export function setAuthTokens(
  token: string,
  refreshToken: string,
  options?: {
    tokenExpires?: number | Date;
    refreshTokenExpires?: number;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
  }
): void {
  setAuthToken(token, {
    expires: options?.tokenExpires ?? new Date(Date.now() + 15 * 60 * 1000), // 15 minutes,
    secure: options?.secure ?? true,
    sameSite: options?.sameSite ?? "strict",
  });
  setRefreshToken(refreshToken, {
    expires:
      options?.refreshTokenExpires ?? new Date(Date.now() + 9 * 60 * 60 * 1000),
    secure: options?.secure ?? true,
    sameSite: options?.sameSite ?? "strict",
  });
}

/**
 * Removes both access token and refresh token
 */
export function removeAuthTokens(): void {
  removeAuthToken();
  removeRefreshToken();
}

/**
 * Decodes the authentication token and returns user details
 * Returns null during SSR to prevent hydration errors
 */
export function decodeAuthToken(): UserDetails | null {
  // Only decode on client side to prevent hydration errors
  if (typeof window === "undefined") {
    return null;
  }

  const token = getAuthToken();
  if (!token) return null;

  try {
    const decoded = jwtDecode(token) as UserDetails;
    return {
      name: decoded?.name || "User",
      email: decoded?.email || "user@example.com",
      tenant: decoded?.tenant || "ideaboxai",
    };
  } catch (error) {
    console.error("Error decoding JWT token:", error);
    return null;
  }
}
