import { ParsedUrlQuery } from "querystring";

export function redirectWithQueryParam(
  query: ParsedUrlQuery,
  path: string
): string {
  // Extract query parameters and append them to the redirect path
  const searchParams = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      if (Array.isArray(value)) {
        value.forEach((v) => searchParams.append(key, v));
      } else {
        searchParams.append(key, value);
      }
    }
  });

  const queryString = searchParams.toString();
  return queryString ? `${path}?${queryString}` : path;
}

export function getQueryParam(
  query: ParsedUrlQuery,
  key: string
): string | null {
  const value = query[key];
  if (Array.isArray(value)) {
    return value[0] || null;
  }
  return value || null;
}

export function buildUrl(
  path: string,
  params: Record<string, string | number | boolean>
): string {
  const url = new URL(path, window.location.origin);

  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  return url.toString();
}
