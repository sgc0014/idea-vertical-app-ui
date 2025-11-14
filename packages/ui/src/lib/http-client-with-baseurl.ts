import { httpClient as originalHttpClient } from "./api/http-client";

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
  isMultiPartForm?: boolean;
}

interface RequestOptionsWithBaseURL extends RequestOptions {
  baseURL?: string;
}

export async function httpClientWithBaseURL<T>(
  endpoint: string,
  options: RequestOptionsWithBaseURL = {}
): Promise<T> {
  const { baseURL, ...restOptions } = options;

  // If baseURL is provided, construct the full URL
  if (baseURL) {
    const fullUrl = new URL(endpoint, baseURL).toString();
    return originalHttpClient<T>(fullUrl, restOptions);
  }

  // Otherwise, use the original httpClient
  return originalHttpClient<T>(endpoint, restOptions);
}

// Convenience methods with baseURL support
export const getWithBaseURL = <T>(
  endpoint: string,
  options?: RequestOptionsWithBaseURL
) =>
  httpClientWithBaseURL<T>(endpoint, {
    ...options,
    method: "GET",
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const postWithBaseURL = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptionsWithBaseURL
) => {
  const isFormData = data instanceof FormData;

  return httpClientWithBaseURL<T>(endpoint, {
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

export const putWithBaseURL = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptionsWithBaseURL
) =>
  httpClientWithBaseURL<T>(endpoint, {
    ...options,
    method: "PUT",
    body: JSON.stringify(data),
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const delWithBaseURL = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptionsWithBaseURL
) =>
  httpClientWithBaseURL<T>(endpoint, {
    ...options,
    method: "DELETE",
    body: data ? JSON.stringify(data) : undefined,
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

export const postFormWithBaseURL = <T>(
  endpoint: string,
  data?: any,
  options?: RequestOptionsWithBaseURL
) =>
  httpClientWithBaseURL<T>(endpoint, {
    ...options,
    method: "POST",
    body: data,
    headers: {
      rejectUnauthorized: "false",
      ...options?.headers,
    },
  });

// Re-export original functions for convenience
export * from "./api/http-client";
