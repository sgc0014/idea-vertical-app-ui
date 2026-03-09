import {
  getAuthToken,
  getRefreshToken,
  setAuthTokens,
  removeAuthTokens,
  createRefreshTokenApi,
  ensureValidToken as ensureValidTokenShared,
  getRefreshPromise,
  clearRefreshPromise,
} from "@workspace/shared-lib/auth";
const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ideaboxai.com";
const FORECAST_BASE_URL =
  process.env.NEXT_PUBLIC_FORECAST_API_BASE_URL ||
  "https://api-demand-forecast.ideaboxai.com/";
const HORIZON_BASE_URL =
  process.env.NEXT_PUBLIC_HORIZONTAL_API_BASE_URL ||
  "https://api-dev.ideaboxai.com/";
// "https://api-supply-chain.ideaboxai.com/";

// Create refresh token API function
const refreshTokenApi = createRefreshTokenApi(BASE_URL);

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
  isMultiPartForm?: boolean;
  useHorizonUrl?: boolean;
}

export async function httpClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    params,
    headers: customHeaders,
    isMultiPartForm,
    useHorizonUrl,
    ...rest
  } = options;
  const publicUrl = window.location.pathname.includes("/share/chat");
  // Check for auth token if not an auth endpoint - only redirect when we have neither token
  if (!endpoint.includes("/auth/") && !publicUrl) {
    const token = getAuthToken();
    const refreshToken = getRefreshToken();

    // Redirect only when we have neither access token nor refresh token
    if (!token && !refreshToken) {
      if (typeof window !== "undefined") {
        window.location.href = `/auth/login`;
      }
      throw new Error("Authentication required");
    }
  }

  // Add query parameters if they exist
  const baseUrl = useHorizonUrl
    ? HORIZON_BASE_URL
    : endpoint.includes("/alert/") ||
        endpoint.includes("/models/") ||
        endpoint.includes("/dashboard/") ||
        endpoint.includes("/documentation/")
      ? FORECAST_BASE_URL
      : BASE_URL;
  const url = new URL(endpoint, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        // Handle arrays by appending each value separately
        value.forEach((item) => {
          url.searchParams.append(key, String(item));
        });
      } else {
        // Handle single values
        url.searchParams.append(key, String(value));
      }
    });
  }

  // Get the auth token from cookies
  const token = getAuthToken();

  // Check if body is FormData
  const isFormData = rest.body instanceof FormData;

  // Merge custom headers with default headers
  // Skip adding auth token for authentication endpoints
  // Don't set Content-Type for FormData (let browser set it)
  const headers = {
    ...(!isFormData && { "Content-Type": "application/json" }),
    ...(!endpoint.includes("/auth/") &&
      token && { Authorization: `Bearer ${token}` }),
    ...customHeaders,
  };
  if (!isMultiPartForm) {
    headers["Content-Type" as keyof typeof headers] = "application/json";
  }

  const response = await fetch(url.toString(), {
    headers,
    ...rest,
  });

  // Handle 401/403 errors with token refresh
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    // Skip refresh for auth endpoints, public URLs, or refresh endpoint itself
    if (
      !endpoint.includes("/auth/") &&
      !publicUrl &&
      !endpoint.includes("/auth/refresh-token")
    ) {
      const refreshToken = getRefreshToken();

      // Attempt to refresh token if refresh_token is available
      if (refreshToken && typeof window !== "undefined") {
        try {
          // Use existing refresh promise if one is in progress, otherwise create new one
          let promise = getRefreshPromise();
          if (!promise) {
            promise = refreshTokenApi(refreshToken).then((tokens) => {
              if (!tokens) {
                throw new Error("Failed to refresh token");
              }
              return tokens;
            });
          }

          // Wait for refresh to complete
          const newTokens = await promise;
          clearRefreshPromise();

          if (!newTokens) {
            throw new Error("Failed to refresh token");
          }

          // Update tokens
          setAuthTokens(newTokens.token, newTokens.refresh_token);

          // Retry the original request with new token
          const retryHeaders = {
            ...headers,
            Authorization: `Bearer ${newTokens.token}`,
          };

          const retryResponse = await fetch(url.toString(), {
            ...rest,
            headers: retryHeaders,
          });

          // If retry succeeds, return the response
          if (retryResponse.ok) {
            return retryResponse.json();
          }

          // If retry still fails, fall through to redirect logic
        } catch {
          // Refresh failed, clear the promise
          clearRefreshPromise();
          // Fall through to redirect logic
        }
      }
    }

    // Redirect to login on 401/403 if not already on login page
    if (response.status === 401 || response.status === 403) {
      if (typeof window !== "undefined" && !publicUrl) {
        const isOnLoginPage = window.location.pathname.includes("/auth/login");
        if (!isOnLoginPage) {
          removeAuthTokens();
          window.location.href = `/auth/login`;
        }
      }
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Convenience methods
export const get = <T>(endpoint: string, options?: RequestOptions) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "GET",
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const post = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) => {
  const isFormData = data instanceof FormData;

  return httpClient<T>(endpoint, {
    ...options,
    method: "POST",
    body: isFormData ? data : JSON.stringify(data),
    headers: isFormData
      ? {}
      : {
          rejectUnauthorized: "false",
          ...options?.headers,
        },
  });
};

export const put = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "PUT",
    body: JSON.stringify(data),
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const del = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "DELETE",
    body: data ? JSON.stringify(data) : undefined,
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const postForm = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "POST",

    body: data,
    headers: {
      rejectUnauthorized: "false",
      // 'Content-Type': 'multipart/form-data',
      ...options?.headers,
    },
  });

export const getText = async (
  endpoint: string,
  options?: RequestOptions
): Promise<string> => {
  const {
    params,
    headers: customHeaders,
    useHorizonUrl,
    ...rest
  } = options || {};
  const publicUrl = window.location.pathname.includes("/share/chat");

  // Check for auth token if not an auth endpoint - only redirect when we have neither token
  if (!endpoint.includes("/auth/") && !publicUrl) {
    const token = getAuthToken();
    const refreshToken = getRefreshToken();

    // Redirect only when we have neither access token nor refresh token
    if (!token && !refreshToken) {
      if (typeof window !== "undefined") {
        window.location.href = `/auth/login`;
      }
      throw new Error("Authentication required");
    }
  }

  // Add query parameters if they exist
  const baseUrl = useHorizonUrl
    ? HORIZON_BASE_URL
    : endpoint.includes("/alert/") ||
        endpoint.includes("/models/") ||
        endpoint.includes("/dashboard/") ||
        endpoint.includes("/documentation/")
      ? FORECAST_BASE_URL
      : BASE_URL;
  const url = new URL(endpoint, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          url.searchParams.append(key, String(item));
        });
      } else {
        url.searchParams.append(key, String(value));
      }
    });
  }

  // Get the auth token from cookies
  const token = getAuthToken();

  // Merge custom headers with default headers
  const headers = {
    ...(!endpoint.includes("/auth/") &&
      token && { Authorization: `Bearer ${token}` }),
    ...customHeaders,
  };

  const response = await fetch(url.toString(), {
    headers,
    method: "GET",
    ...rest,
  });

  // Handle 401/403 errors with token refresh
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    // Skip refresh for auth endpoints, public URLs, or refresh endpoint itself
    if (
      !endpoint.includes("/auth/") &&
      !publicUrl &&
      !endpoint.includes("/auth/refresh-token")
    ) {
      const refreshToken = getRefreshToken();

      // Attempt to refresh token if refresh_token is available
      if (refreshToken && typeof window !== "undefined") {
        try {
          // Use existing refresh promise if one is in progress, otherwise create new one
          let promise = getRefreshPromise();
          if (!promise) {
            promise = refreshTokenApi(refreshToken).then((tokens) => {
              if (!tokens) {
                throw new Error("Failed to refresh token");
              }
              return tokens;
            });
          }

          // Wait for refresh to complete
          const newTokens = await promise;
          clearRefreshPromise();

          if (!newTokens) {
            throw new Error("Failed to refresh token");
          }

          // Update tokens
          setAuthTokens(newTokens.token, newTokens.refresh_token);

          // Retry the original request with new token
          const retryHeaders = {
            ...headers,
            Authorization: `Bearer ${newTokens.token}`,
          };

          const retryResponse = await fetch(url.toString(), {
            method: "GET",
            ...rest,
            headers: retryHeaders,
          });

          // If retry succeeds, return the response
          if (retryResponse.ok) {
            return retryResponse.text();
          }

          // If retry still fails, fall through to redirect logic
        } catch {
          // Refresh failed, clear the promise
          clearRefreshPromise();
          // Fall through to redirect logic
        }
      }
    }

    // Redirect to login on 401/403 if not already on login page
    if (response.status === 401 || response.status === 403) {
      if (typeof window !== "undefined" && !publicUrl) {
        const isOnLoginPage = window.location.pathname.includes("/auth/login");
        if (!isOnLoginPage) {
          removeAuthTokens();
          window.location.href = `/auth/login`;
        }
      }
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.text();
};

// Re-export from shared auth package
export { getAuthToken } from "@workspace/shared-lib/auth";

/**
 * Ensures a valid access token on app load/refresh. Call when user refreshes the page
 * to proactively refresh the token before any API calls. Skips on auth pages and public URLs.
 */
export async function ensureValidToken(): Promise<void> {
  return ensureValidTokenShared(refreshTokenApi);
}
