import {
  getAuthToken,
  getRefreshToken,
  setAuthTokens,
  removeAuthTokens,
  createRefreshTokenApi,
  isTokenExpired,
} from "@workspace/shared-lib/auth";

// Ensure base URLs always end with / so path appending is always safe
function normalizeBaseUrl(url: string): string {
  return url.endsWith("/") ? url : url + "/";
}

const BASE_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ideaboxai.com"
);
const HORIZON_BASE_URL = normalizeBaseUrl(
  process.env.NEXT_PUBLIC_HORIZONTAL_API_BASE_URL || "https://api-dev.ideaboxai.com"
);

// Auth refresh lives on the horizon API — HORIZON_BASE_URL already includes /api/v1/
const refreshTokenApi = createRefreshTokenApi(BASE_URL, HORIZON_BASE_URL, true);

/**
 * Single in-flight refresh promise shared across ALL requests and ensureValidToken.
 * Prevents duplicate simultaneous refresh calls (which would burn the refresh token twice).
 */
let refreshingPromise: Promise<{ token: string; refresh_token: string }> | null = null;

/**
 * Returns a valid access token. If the current token is expired or missing but a
 * refresh token exists, refreshes first. Deduplicates concurrent refresh calls so
 * only one HTTP request goes out regardless of how many callers are waiting.
 */
async function getOrRefreshToken(): Promise<string | null> {
  const accessToken = getAuthToken();

  // Token present and not expired — use it directly
  if (accessToken && !isTokenExpired(accessToken)) {
    return accessToken;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  // Reuse an in-flight refresh or start a new one
  if (!refreshingPromise) {
    refreshingPromise = refreshTokenApi(refreshToken)
      .then((tokens) => {
        setAuthTokens(tokens.token, tokens.refresh_token);
        return tokens;
      })
      .catch((err) => {
        throw err;
      })
      .finally(() => {
        refreshingPromise = null;
      });
  }

  try {
    const tokens = await refreshingPromise;
    return tokens.token;
  } catch {
    return null;
  }
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | string[]>;
  isMultiPartForm?: boolean;
  useHorizonUrl?: boolean;
  /** Explicitly skip auth (token injection + redirect) for this request */
  skipAuth?: boolean;
}

/**
 * Build a URL from a normalized base + endpoint + optional query params.
 * new URL(path, base) handles all slash edge cases correctly as long as
 * base ends with / and path has no leading slash.
 */
function buildUrl(
  baseUrl: string,
  endpoint: string,
  params?: Record<string, string | string[]>
): URL {
  const stripped = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  // Only add trailing slash to the path portion, not after query params
  const [pathPart, ...queryParts] = stripped.split("?");
  const normalizedPath = pathPart.endsWith("/") ? pathPart : pathPart + "/";
  const path = queryParts.length > 0 ? normalizedPath + "?" + queryParts.join("?") : normalizedPath;
  const url = new URL(path, baseUrl);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => url.searchParams.append(key, String(item)));
      } else {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url;
}

function redirectToLogin(): void {
  if (typeof window !== "undefined") window.location.href = "/auth/login";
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
    skipAuth,
    ...rest
  } = options;

  const isPublicUrl =
    typeof window !== "undefined" &&
    window.location.pathname.includes("/share/chat");
  const isAuthEndpoint = skipAuth || endpoint.includes("/auth/");
  const needsAuth = !isAuthEndpoint && !isPublicUrl;

  // Fast-path: if there are no tokens at all, redirect immediately
  if (needsAuth && !getAuthToken() && !getRefreshToken()) {
    redirectToLogin();
    throw new Error("Authentication required");
  }

  // Get a valid token, refreshing proactively if needed
  const token = needsAuth ? await getOrRefreshToken() : null;

  // Both BASE_URL and HORIZON_BASE_URL already include /api/v1/ from env vars
  const baseUrl = useHorizonUrl ? HORIZON_BASE_URL : BASE_URL;
  const url = buildUrl(baseUrl, endpoint, params);

  const isFormData = rest.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(!isFormData && !isMultiPartForm && { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders as Record<string, string>),
  };

  const requestedUrl = url.toString();
  let response = await fetch(requestedUrl, { headers, ...rest });

  // Browsers strip the Authorization header when following redirects (307/308/301/302).
  // response.url gives the final URL after following; if it differs, auth was dropped.
  // Re-issue the request to the final URL with the original headers.
  if (needsAuth && response.url && response.url !== requestedUrl) {
    response = await fetch(response.url, { headers, ...rest });
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    // On auth failure, try once more with a freshly-refreshed token.
    // Use the final (post-redirect) URL so we don't trigger the redirect again.
    if (needsAuth) {
      const freshToken = await getOrRefreshToken();
      if (freshToken && freshToken !== token) {
        const retryUrl = response.url || requestedUrl;
        const retryResponse = await fetch(retryUrl, {
          ...rest,
          headers: { ...headers, Authorization: `Bearer ${freshToken}` },
        });
        if (retryResponse.ok) return retryResponse.json();
      }
    }

    if ((response.status === 401 || response.status === 403) && !isPublicUrl) {
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/auth/login")
      ) {
        removeAuthTokens();
        redirectToLogin();
      }
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Convenience methods
export const get = <T>(endpoint: string, options?: RequestOptions) =>
  httpClient<T>(endpoint, { ...options, method: "GET" });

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
  });
};

export const patch = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "PATCH",
    body: JSON.stringify(data),
  });

export const put = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptions
) =>
  httpClient<T>(endpoint, {
    ...options,
    method: "PUT",
    body: JSON.stringify(data),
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
    isMultiPartForm: true,
  });

export const getText = async (
  endpoint: string,
  options?: RequestOptions
): Promise<string> => {
  const {
    params,
    headers: customHeaders,
    useHorizonUrl,
    skipAuth,
    ...rest
  } = options || {};

  const isPublicUrl =
    typeof window !== "undefined" &&
    window.location.pathname.includes("/share/chat");
  const isAuthEndpoint = skipAuth || endpoint.includes("/auth/");
  const needsAuth = !isAuthEndpoint && !isPublicUrl;

  if (needsAuth && !getAuthToken() && !getRefreshToken()) {
    redirectToLogin();
    throw new Error("Authentication required");
  }

  const token = needsAuth ? await getOrRefreshToken() : null;

  // Both BASE_URL and HORIZON_BASE_URL already include /api/v1/ from env vars
  const baseUrl = useHorizonUrl ? HORIZON_BASE_URL : BASE_URL;
  const url = buildUrl(baseUrl, endpoint, params);

  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders as Record<string, string>),
  };

  const response = await fetch(url.toString(), { headers, method: "GET", ...rest });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));

    if (needsAuth) {
      const freshToken = await getOrRefreshToken();
      if (freshToken && freshToken !== token) {
        const retryResponse = await fetch(url.toString(), {
          method: "GET",
          ...rest,
          headers: { ...headers, Authorization: `Bearer ${freshToken}` },
        });
        if (retryResponse.ok) return retryResponse.text();
      }
    }

    if ((response.status === 401 || response.status === 403) && !isPublicUrl) {
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/auth/login")
      ) {
        removeAuthTokens();
        redirectToLogin();
      }
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.text();
};

// Re-export from shared auth package
export { getAuthToken } from "@workspace/shared-lib/auth";

/**
 * Ensures a valid access token on app load/refresh. Uses the same getOrRefreshToken()
 * as all httpClient calls so there is exactly one refresh in flight at any time.
 */
export async function ensureValidToken(): Promise<void> {
  if (typeof window === "undefined") return;

  const pathname = window.location.pathname;
  if (pathname.startsWith("/auth") || pathname.includes("/share/chat")) return;

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    removeAuthTokens();
    redirectToLogin();
    return;
  }

  await getOrRefreshToken();
}
