import {
  createRefreshTokenApi,
  retryWithRefresh,
  getAuthToken as getAuthTokenFromLib,
} from "@workspace/shared-lib/auth";

// Dedicated Cube API HTTP client to handle cross-origin requests
interface CubeRequestOptions extends RequestInit {
  params?: Record<string, string>;
}

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.ideaboxai.com";
const refreshTokenApi = createRefreshTokenApi(BASE_URL);

function isUnauthorizedError(status: number, errorBody: { message?: string; error?: string }): boolean {
  if (status === 401) return true;
  const msg = (errorBody?.message ?? errorBody?.error ?? "").toString();
  return (
    msg.includes("Unauthorized") ||
    msg.includes("No valid Bearer token") ||
    msg.includes("Bearer token")
  );
}

async function cubeHttpClient<T>(
  endpoint: string,
  options: CubeRequestOptions = {},
  isRetryAfterRefresh = false
): Promise<T> {
  const { params, headers: customHeaders, ...rest } = options;

  // Add query parameters if they exist
  let url = endpoint;
  if (params) {
    const urlObj = new URL(endpoint);
    Object.entries(params).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        // Handle arrays by appending each value separately
        value.forEach((item) => {
          urlObj.searchParams.append(key, String(item));
        });
      } else {
        // Handle single values
        urlObj.searchParams.append(key, String(value));
      }
    });
    url = urlObj.toString();
  }

  // Prefer shared-lib token (stays in sync after refresh); fallback to cookie for SSR/cross-package
  const token = getAuthTokenFromLib() ?? getAuthToken();

  // Merge custom headers with default headers for Cube API
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
    ...customHeaders,
  };

  const response = await fetch(url, {
    headers,
    ...rest,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({})) as { message?: string; error?: string };
    const message = errorBody?.message ?? errorBody?.error ?? `HTTP error! status: ${response.status}`;

    // On unauthorized, attempt token refresh and retry once (only if we haven't already retried)
    if (!isRetryAfterRefresh && isUnauthorizedError(response.status, errorBody)) {
      try {
        return await retryWithRefresh(
          () => cubeHttpClient<T>(endpoint, options, true),
          refreshTokenApi
        );
      } catch {
        // Refresh failed or retry failed; throw original error
      }
    }

    throw new Error(message);
  }

  return response.json();
}

// Cube API specific GET method
const cubeGet = <T>(endpoint: string, options?: CubeRequestOptions) =>
  cubeHttpClient<T>(endpoint, {
    ...options,
    method: "GET",
  });

// Helper function to get auth token from cookies
const getAuthToken = () => {
  if (typeof window !== "undefined") {
    return document.cookie
      .split("; ")
      .find((row) => row.startsWith("auth_token="))
      ?.split("=")[1];
  }
  return null;
};

// Cube API configuration
const CUBE_API_BASE_URL =
  process.env.NEXT_PUBLIC_CUBE_API_BASE_URL || "https://cube.ideaboxai.com";
const CUBE_API_ENDPOINT = `${CUBE_API_BASE_URL}/cubejs-api/v1/load`;

// Types for Cube.js API
export interface CubeMeasure {
  name: string;
  title: string;
  shortTitle: string;
  type: string;
  isVisible: boolean;
  cubeName?: string;
}

export interface CubeDimension {
  name: string;
  title: string;
  shortTitle: string;
  type: string;
  isVisible: boolean;
  suggestFilterValues: boolean;
  cubeName?: string;
}

export interface CubeSegment {
  name: string;
  title: string;
  shortTitle: string;
  isVisible: boolean;
  type: string;
  cubeName?: string;
}

export interface CubeMetadata {
  cubes: Array<{
    name: string;
    title: string;
    measures?: CubeMeasure[];
    dimensions?: CubeDimension[];
    unitDimensions?: CubeDimension[];
    segments?: CubeSegment[];
  }>;
}

export interface CubeResponse {
  data: any[];
  query: {
    measures: any;
    dimensions: any;
    timeDimensions: {
      dimension: any;
      dateRange?: [string, string];
      granularity?: string;
    }[];
  };
  annotation?: any;
}

export interface CubeApiResponse {
  query: {
    measures: string[];
    dimensions: string[];
    segments: string[];
    filters: any[];
    timeDimensions: any[];
    order:
      | Array<{ id: string; desc: boolean }>
      | Record<string, "asc" | "desc">;
    timezone: string;
  };
  data: any[];
  lastRefreshTime: string;
  annotation: {
    measures: { [key: string]: any };
    dimensions: { [key: string]: any };
    segments: { [key: string]: any };
    timeDimensions: { [key: string]: any };
  };
  dataSource: string;
  dbType: string;
  extDbType: string;
  external: boolean;
  slowQuery: boolean;
  total: number | null;
  previousPeriodData?: any[];
}

export interface CubeQuery {
  measures: string[];
  dimensions: string[];
  segments: string[];
  dataElement?: string;
  filters: {
    member: string;
    operator: string;
    values?: string[];
  }[];
  timeDimensions: {
    dimension: string;
    dateRange?: [string, string];
    granularity?: string;
  }[];
  order: Array<{ id: string; desc: boolean }> | Record<string, "asc" | "desc">;
  limit?: number;
  offset?: number; // Add offset support for pagination
  renewQuery?: boolean;
}

interface MultiQueryResponse {
  data: {
    current: any[];
    previous: any[];
  };
  annotation?: any;
}

// Cache implementation for better performance
interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number;
}

class CubeCache {
  private cache = new Map<string, CacheEntry>();
  private readonly defaultTTL = 5 * 60 * 1000; // 5 minutes

  set(key: string, data: any, ttl: number = this.defaultTTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const isExpired = Date.now() - entry.timestamp > entry.ttl;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  clear(): void {
    this.cache.clear();
  }

  delete(key: string): void {
    this.cache.delete(key);
  }
}

// Global cache instance
const cubeCache = new CubeCache();

// Enhanced error handling
export class CubeApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string,
    public details?: any
  ) {
    super(message);
    this.name = "CubeApiError";
  }
}

// Get Cube.js metadata with caching
export const getCubeMetadata = async (
  useCache: boolean = true
): Promise<CubeMetadata> => {
  const cacheKey = "cube_metadata";

  if (useCache) {
    const cached = cubeCache.get(cacheKey);
    if (cached) return cached;
  }

  try {
    const response = await cubeGet<CubeMetadata>("/cubejs-api/v1/meta");

    const enhancedMetadata = {
      cubes: response.cubes.map((cube) => ({
        ...cube,
        measures: cube.measures
          ? cube.measures.map((measure) => ({
              ...measure,
              cubeName: cube.name,
            }))
          : [],
        dimensions: cube.dimensions
          ? cube.dimensions.map((dimension) => ({
              ...dimension,
              cubeName: cube.name,
            }))
          : [],
        segments: cube.segments
          ? cube.segments.map((segment) => ({
              ...segment,
              cubeName: cube.name,
            }))
          : [],
      })),
    };

    if (useCache) {
      cubeCache.set(cacheKey, enhancedMetadata, 10 * 60 * 1000); // 10 minutes
    }

    return enhancedMetadata;
  } catch (error) {
    console.error("Error fetching Cube.js metadata:", error);
    throw new CubeApiError(
      "Failed to fetch Cube.js metadata",
      500,
      "METADATA_FETCH_ERROR",
      error
    );
  }
};

// Build Cube.js query from configuration
export const buildCubeQuery = (
  config: any,
  dateRange?: [string, string]
): CubeQuery => {
  const {
    measures,
    dimensions,
    segments,
    filters = [],
    timeDimension: timeDimensionName,
    unitDimensions,
    orderBy,
    limit,
    drilldownFilter,
  } = config.data || {};

  const query: CubeQuery = {
    measures: measures || [],
    dimensions: [...(dimensions || []), ...(unitDimensions || [])],
    segments: segments || [],
    filters: [],
    timeDimensions: [],
    order: {},
    limit: limit,
  };

  const timeDimensionDerived =
    config.data.timeDimension ||
    timeDimensionName ||
    `${measures[0]?.split(".")[0]}.date`;

  // Add date range filter if provided
  if (dateRange && timeDimensionDerived) {
    query.filters.push({
      member: timeDimensionDerived,
      operator: "inDateRange",
      values: dateRange,
    });
  }

  // Add regular filters
  if (filters && Array.isArray(filters)) {
    filters.forEach((filter: any) => {
      if (filter.dimension && filter.operator) {
        const filterObj: any = {
          member: filter.dimension,
          operator: filter.operator,
        };

        if (
          filter.operator !== "set" &&
          filter.operator !== "notSet" &&
          filter.values &&
          filter.values.length > 0
        ) {
          filterObj.values = filter.values;
        }

        query.filters.push(filterObj);
      }
    });
  }

  // Add drilldown filter if present
  if (
    drilldownFilter &&
    drilldownFilter.member &&
    drilldownFilter.value !== undefined
  ) {
    query.filters.push({
      member: drilldownFilter.member,
      operator: drilldownFilter.operator || "equals",
      values: Array.isArray(drilldownFilter.value)
        ? drilldownFilter.value
        : [drilldownFilter.value],
    });
  }

  if (timeDimensionName) {
    const timeDimensionObj: any = {
      dimension: timeDimensionName,
    };

    if (dateRange) {
      if (Array.isArray(dateRange) && dateRange.length === 2) {
        timeDimensionObj.dateRange = [dateRange[0], dateRange[1]];
      }
    }

    query.timeDimensions.push(timeDimensionObj);
  }

  if (orderBy && Object.keys(orderBy).length > 0) {
    query.order = {};

    for (const key in orderBy) {
      if (Object.prototype.hasOwnProperty.call(orderBy, key)) {
        query.order[key] = orderBy[key];
      }
    }
  }

  return query;
};

// Helper function to calculate previous period based on filter
const getPreviousPeriodFilter = (
  timeDimension: string,
  filterValues: string[]
): string[] => {
  const dates = filterValues.map((date) => new Date(date));
  const diff = dates[1].getTime() - dates[0].getTime();

  return [
    new Date(dates[0].getTime() - diff).toISOString(),
    new Date(dates[1].getTime() - diff).toISOString(),
  ];
};

// Execute multi-query for trend calculations
export const executeMultiQuery = async (
  baseQuery: CubeQuery & { context?: Record<string, any> }
): Promise<MultiQueryResponse> => {
  try {
    // Extract context from base query
    const { context, ...queryWithoutContext } = baseQuery;

    // Build context params if provided
    const contextParams: Record<string, string> = {};
    if (context) {
      contextParams.context = JSON.stringify(context);
    }

    // Find time dimension filter
    const timeFilter = queryWithoutContext.filters.find(
      (filter) =>
        filter.member.toLowerCase().includes("date") ||
        filter.member.toLowerCase().includes("time")
    );

    if (timeFilter?.values?.length === 2) {
      const currentQuery = { ...queryWithoutContext };
      const previousQuery = { ...queryWithoutContext };

      // Get previous period filter values
      const previousFilterValues = getPreviousPeriodFilter(
        timeFilter.member,
        timeFilter.values
      );

      // Update previous period query's filter
      previousQuery.filters = previousQuery.filters.map((filter) =>
        filter.member === timeFilter.member
          ? { ...filter, values: previousFilterValues }
          : filter
      );

      // Execute both queries in parallel with context params
      const [currentResponse, previousResponse] = await Promise.all([
        cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
          params: { query: JSON.stringify(currentQuery), ...contextParams },
        }),
        cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
          params: { query: JSON.stringify(previousQuery), ...contextParams },
        }),
      ]);

      return {
        data: {
          current: currentResponse.data,
          previous: previousResponse.data,
        },
        annotation: currentResponse.annotation,
      };
    }

    // If no time filter, just execute single query
    const response = await cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
      params: { query: JSON.stringify(queryWithoutContext), ...contextParams },
    });

    return {
      data: {
        current: response.data,
        previous: [],
      },
      annotation: response.annotation,
    };
  } catch (error) {
    console.error("Error executing multi query:", error);
    throw new CubeApiError(
      "Failed to execute multi query",
      500,
      "MULTI_QUERY_EXECUTION_ERROR",
      error
    );
  }
};

// Execute single Cube.js query with caching
export const executeCubeQuery = async (
  query: CubeQuery & { context?: Record<string, any> },
  chartType?: string,
  useCache: boolean = true
): Promise<CubeApiResponse> => {
  // Extract context before stringifying to avoid including it in the query JSON
  const { context, ...queryWithoutContext } = query;
  const queryString = JSON.stringify(queryWithoutContext);
  const cacheKey = `cube_query_${btoa(queryString)}`;

  if (useCache) {
    const cached = cubeCache.get(cacheKey);
    if (cached) return cached;
  }

  const hasTimeFilter =
    query.filters &&
    query.filters.some(
      (filter) =>
        filter.member.toLowerCase().includes("date") ||
        filter.member.toLowerCase().includes("time")
    );

  // If it's a number chart with time filter, use multi-query approach
  if (chartType === "numberChart" && hasTimeFilter) {
    try {
      const multiResponse = await executeMultiQuery(query);
      const response: CubeApiResponse = {
        query: {
          measures: query.measures,
          dimensions: query.dimensions,
          segments: query.segments,
          filters: query.filters,
          timeDimensions: query.timeDimensions,
          order: query.order,
          timezone: "UTC",
        },
        data: multiResponse.data.current,
        previousPeriodData: multiResponse.data.previous,
        annotation: multiResponse.annotation || {
          measures: {},
          dimensions: {},
          segments: {},
          timeDimensions: {},
        },
        lastRefreshTime: new Date().toISOString(),
        dataSource: "default",
        dbType: "mysql",
        extDbType: "cubestore",
        external: false,
        slowQuery: false,
        total: null,
      };

      if (useCache) {
        cubeCache.set(cacheKey, response, 2 * 60 * 1000); // 2 minutes for queries
      }

      return response;
    } catch (error) {
      console.error(
        "Error in multi-query, falling back to single query:",
        error
      );
      // Fall through to single query logic
    }
  }

  // Otherwise use single query logic
  try {
    // Build query parameters including offset for pagination
    const queryParams: Record<string, string> = { query: queryString };

    // Add offset parameter if specified
    if (query.offset !== undefined) {
      queryParams.offset = query.offset.toString();
    }

    // Add context parameter if specified
    if (context) {
      queryParams.context = JSON.stringify(context);
    }

    const response = await cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
      params: queryParams,
    });

    if (useCache) {
      cubeCache.set(cacheKey, response, 2 * 60 * 1000); // 2 minutes for queries
    }

    return response;
  } catch (error) {
    console.error("Error executing cube query:", error);
    throw new CubeApiError(
      "Failed to execute cube query",
      500,
      "QUERY_EXECUTION_ERROR",
      error
    );
  }
};

// Cache management utilities
export const clearCubeCache = (): void => {
  cubeCache.clear();
};

export const removeFromCache = (query: CubeQuery): void => {
  const queryString = JSON.stringify(query);
  const cacheKey = `cube_query_${btoa(queryString)}`;
  cubeCache.delete(cacheKey);
};

// Real-time subscription support (for future use)
export interface CubeSubscription {
  query: CubeQuery;
  onData: (data: CubeApiResponse) => void;
  onError: (error: Error) => void;
}

export const subscribeToCubeQuery = (
  query: CubeQuery,
  onData: (data: CubeApiResponse) => void,
  onError: (error: Error) => void,
  interval: number = 30000 // 30 seconds
): (() => void) => {
  let isSubscribed = true;

  const poll = async () => {
    if (!isSubscribed) return;

    try {
      const data = await executeCubeQuery(query, undefined, false); // No cache for real-time
      onData(data);
    } catch (error) {
      onError(error as Error);
    }

    if (isSubscribed) {
      setTimeout(poll, interval);
    }
  };

  poll();

  // Return unsubscribe function
  return () => {
    isSubscribed = false;
  };
};
