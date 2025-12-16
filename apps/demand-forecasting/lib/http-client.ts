import Cookies from "js-cookie";
const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ideaboxai.com";
const FORECAST_BASE_URL =
  process.env.NEXT_PUBLIC_FORECAST_API_BASE_URL ||
  "https://api-demand-forecast.ideaboxai.com/";
// "https://api-supply-chain.ideaboxai.com/";

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
  isMultiPartForm?: boolean;
}

export async function httpClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, headers: customHeaders, isMultiPartForm, ...rest } = options;
  const publicUrl = window.location.pathname.includes("/share/chat");
  // Check for auth token if not an auth endpoint
  if (!endpoint.includes("/auth/")) {
    const token = getAuthToken();
    if (!token && !publicUrl) {
      if (typeof window !== "undefined") {
        window.location.href = `/auth/login`;
      }
      throw new Error("Authentication required");
    }
  }

  // Add query parameters if they exist
  const url =
    endpoint.includes("/alert/") ||
    endpoint.includes("/models/") ||
    endpoint.includes("/dashboard/") ||
    endpoint.includes("/documentation/")
      ? new URL(endpoint, FORECAST_BASE_URL)
      : new URL(endpoint, BASE_URL);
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

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
      if (typeof window !== "undefined" && !publicUrl) {
        // Only redirect if not already on login page
        const isOnLoginPage = window.location.pathname.includes("/auth/login");
        if (!isOnLoginPage) {
          // Cookies.remove('auth_token');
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
  const { params, headers: customHeaders, ...rest } = options || {};
  const publicUrl = window.location.pathname.includes("/share/chat");

  // Check for auth token if not an auth endpoint
  if (!endpoint.includes("/auth/")) {
    const token = getAuthToken();
    if (!token && !publicUrl) {
      if (typeof window !== "undefined") {
        window.location.href = `/auth/login`;
      }
      throw new Error("Authentication required");
    }
  }

  // Add query parameters if they exist
  const url =
    endpoint.includes("/alert/") ||
    endpoint.includes("/models/") ||
    endpoint.includes("/dashboard/") ||
    endpoint.includes("/documentation/")
      ? new URL(endpoint, FORECAST_BASE_URL)
      : new URL(endpoint, BASE_URL);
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

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
      if (typeof window !== "undefined" && !publicUrl) {
        const isOnLoginPage = window.location.pathname.includes("/auth/login");
        if (!isOnLoginPage) {
          window.location.href = `/auth/login`;
        }
      }
    }
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
  }

  return response.text();
};

export const getAuthToken = () => {
  return Cookies.get("auth_token");
};
