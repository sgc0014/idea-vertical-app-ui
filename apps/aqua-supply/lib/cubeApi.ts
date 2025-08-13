// Dedicated Cube API HTTP client to handle cross-origin requests
interface CubeRequestOptions extends RequestInit {
  params?: Record<string, string>;
}

async function cubeHttpClient<T>(
  endpoint: string,
  options: CubeRequestOptions = {}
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

  // Get the auth token from cookies
  const token = getAuthToken();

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
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `HTTP error! status: ${response.status}`);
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
const CUBE_API_BASE_URL = "https://cube.ideaboxai.com";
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

// Helper functions for date calculations
const getStartOfYear = () => {
  const now = new Date();
  return new Date(now.getFullYear(), 0, 1).toISOString();
};

const getEndOfToday = () => {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59
  ).toISOString();
};

const getDateForDaysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const getDateForMonthsAgo = (months: number) => {
  const date = new Date();
  date.setMonth(date.getMonth() - months);
  return date.toISOString();
};

const getDateForYearsAgo = (years: number) => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date.toISOString();
};

type FromToDateRange = { from: string; to: string };
type DateRangeFunction = () => FromToDateRange;
type DateRangeOption = FromToDateRange | DateRangeFunction | null;

export const TIME_PRESETS = [
  { id: "all-time", name: "All Time", dateRange: null },
  {
    id: "one-year",
    name: "One Year",
    dateRange: () => ({
      from: getDateForYearsAgo(1),
      to: getEndOfToday(),
    }),
  },
  {
    id: "ytd",
    name: "Year to Date",
    dateRange: () => ({
      from: getStartOfYear(),
      to: getEndOfToday(),
    }),
  },
  {
    id: "six-months",
    name: "Six Months",
    dateRange: () => ({
      from: getDateForMonthsAgo(6),
      to: getEndOfToday(),
    }),
  },
  {
    id: "three-months",
    name: "Three Months",
    dateRange: () => ({
      from: getDateForMonthsAgo(3),
      to: getEndOfToday(),
    }),
  },
  {
    id: "one-month",
    name: "One Month",
    dateRange: () => ({
      from: getDateForMonthsAgo(1),
      to: getEndOfToday(),
    }),
  },
];

export const FILTER_OPERATORS = [
  { id: "equals", name: "Equals" },
  { id: "notEquals", name: "Does Not Equal" },
  { id: "contains", name: "Contains" },
  { id: "notContains", name: "Does Not Contain" },
  { id: "startsWith", name: "Starts With" },
  { id: "notStartsWith", name: "Does Not Start With" },
  { id: "endsWith", name: "Ends With" },
  { id: "notEndsWith", name: "Does Not End With" },
  { id: "gt", name: "Greater Than" },
  { id: "gte", name: "Greater Than or Equal To" },
  { id: "lt", name: "Less Than" },
  { id: "lte", name: "Less Than or Equal To" },
  { id: "set", name: "Is Set" },
  { id: "notSet", name: "Is Not Set" },
  { id: "inDateRange", name: "In Date Range" },
  { id: "notInDateRange", name: "Not In Date Range" },
  { id: "beforeDate", name: "Before Date" },
  { id: "afterDate", name: "After Date" },
  { id: "onDate", name: "On Date" },
  { id: "notOnDate", name: "Not On Date" },
];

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

  // TODO: Uncomment once APIs are ready
  // try {
  //   const response = await get<CubeMetadata>('/api/cube/meta');
  //
  //   const enhancedMetadata = {
  //     cubes: response.cubes.map(cube => ({
  //       ...cube,
  //       measures: cube.measures
  //         ? cube.measures.map(measure => ({
  //             ...measure,
  //             cubeName: cube.name,
  //           }))
  //         : [],
  //       dimensions: cube.dimensions
  //         ? cube.dimensions.map(dimension => ({
  //             ...dimension,
  //             cubeName: cube.name,
  //           }))
  //         : [],
  //       segments: cube.segments
  //         ? cube.segments.map(segment => ({
  //             ...segment,
  //             cubeName: cube.name,
  //           }))
  //         : [],
  //     })),
  //   };
  //
  //   if (useCache) {
  //     cubeCache.set(cacheKey, enhancedMetadata, 10 * 60 * 1000); // 10 minutes
  //   }
  //
  //   return enhancedMetadata;
  // } catch (error) {
  //   console.error('Error fetching Cube.js metadata:', error);
  //   throw new CubeApiError('Failed to fetch Cube.js metadata', 500, 'METADATA_FETCH_ERROR', error);
  // }

  // Mock metadata for development
  await new Promise((resolve) => setTimeout(resolve, 300)); // Simulate API delay

  const mockMetadata: CubeMetadata = {
    cubes: [
      {
        name: "production",
        title: "Production",
        measures: [
          {
            name: "production.lotCount",
            title: "Lot Count",
            shortTitle: "Lots",
            type: "number",
            isVisible: true,
          },
          {
            name: "production.avgSoakingTime",
            title: "Average Soaking Time",
            shortTitle: "Soaking Time",
            type: "number",
            isVisible: true,
          },
          {
            name: "production.avgLifecycleTime",
            title: "Average Lifecycle Time",
            shortTitle: "Lifecycle Time",
            type: "number",
            isVisible: true,
          },
          {
            name: "production.yieldDeviation",
            title: "Yield Deviation",
            shortTitle: "Yield Dev",
            type: "number",
            isVisible: true,
          },
        ],
        dimensions: [
          {
            name: "production.status",
            title: "Status",
            shortTitle: "Status",
            type: "string",
            isVisible: true,
            suggestFilterValues: true,
          },
          {
            name: "production.lotNumber",
            title: "Lot Number",
            shortTitle: "Lot #",
            type: "string",
            isVisible: true,
            suggestFilterValues: true,
          },
          {
            name: "production.manufacturingUnit",
            title: "Manufacturing Unit",
            shortTitle: "Unit",
            type: "string",
            isVisible: true,
            suggestFilterValues: true,
          },
        ],
      },
    ],
  };

  if (useCache) {
    cubeCache.set(cacheKey, mockMetadata, 10 * 60 * 1000); // 10 minutes
  }

  return mockMetadata;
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
    granularity,
    unitDimensions,
    orderBy,
    order,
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

    if (granularity && granularity !== "undefined") {
      timeDimensionObj.granularity = granularity;
    }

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
  filterValues: string[],
  granularity?: string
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
  baseQuery: CubeQuery
): Promise<MultiQueryResponse> => {
  try {
    // Find time dimension filter
    const timeFilter = baseQuery.filters.find(
      (filter) =>
        filter.member.toLowerCase().includes("date") ||
        filter.member.toLowerCase().includes("time")
    );

    if (timeFilter?.values?.length === 2) {
      const currentQuery = { ...baseQuery };
      const previousQuery = { ...baseQuery };

      // Get previous period filter values
      const previousFilterValues = getPreviousPeriodFilter(
        timeFilter.member,
        timeFilter.values,
        baseQuery.timeDimensions[0]?.granularity
      );

      // Update previous period query's filter
      previousQuery.filters = previousQuery.filters.map((filter) =>
        filter.member === timeFilter.member
          ? { ...filter, values: previousFilterValues }
          : filter
      );

      // Execute both queries in parallel
      const [currentResponse, previousResponse] = await Promise.all([
        cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
          params: { query: JSON.stringify(currentQuery) },
        }),
        cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
          params: { query: JSON.stringify(previousQuery) },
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
      params: { query: JSON.stringify(baseQuery) },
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
    console.log("Falling back to mock data for multi query");

    // Return mock data instead of throwing error
    const mockData = getMockCubeData(baseQuery);
    return {
      data: {
        current: mockData.data,
        previous: [],
      },
      annotation: mockData.annotation,
    };
  }
};

// Execute single Cube.js query with caching
export const executeCubeQuery = async (
  query: CubeQuery,
  chartType?: string,
  useCache: boolean = true
): Promise<CubeApiResponse> => {
  const queryString = JSON.stringify(query);
  const cacheKey = `cube_query_${btoa(queryString)}`;

  if (useCache) {
    const cached = cubeCache.get(cacheKey);
    if (cached) return cached;
  }

  const hasTimeFilter = query.filters.some(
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
        dataSource: "mock",
        dbType: "mock",
        extDbType: "mock",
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
    const response = await cubeGet<CubeApiResponse>(CUBE_API_ENDPOINT, {
      params: { query: queryString },
    });

    if (useCache) {
      cubeCache.set(cacheKey, response, 2 * 60 * 1000); // 2 minutes for queries
    }

    return response;
  } catch (error) {
    console.error("Error executing cube query:", error);
    // Fallback to mock data when API is not available
    console.log("Falling back to mock data for query:", query);
    const mockResponse = getMockCubeData(query);

    if (useCache) {
      cubeCache.set(cacheKey, mockResponse, 2 * 60 * 1000); // 2 minutes for queries
    }

    return mockResponse;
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

// Mock data for development/testing
export const getMockCubeData = (query: CubeQuery): CubeApiResponse => {
  // Generate realistic mock data based on the specific query
  const mockData: any[] = [];

  // Handle filter dimension queries (no measures, only dimensions)
  if (query.measures.length === 0 && query.dimensions.length > 0) {
    // Grading Sale Order dimension (new field name)
    if (query.dimensions.includes("PRODUCTION_PROCESS.grading_sale_order")) {
      mockData.push(
        { "PRODUCTION_PROCESS.grading_sale_order": null },
        { "PRODUCTION_PROCESS.grading_sale_order": "DUMMY" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22289" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21154" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22672" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22033" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21628" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22395" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22743" },
        { "PRODUCTION_PROCESS.grading_sale_order": "25088" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22748" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21272" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22046" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21896" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21585" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21204" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22670" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21271" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22619" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22183" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22475" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ19781" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21618" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22060" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22277" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20725" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22059" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21318" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22185" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22498" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22632" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21565" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22620" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22334" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22599" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21989" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22656" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21727" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21897" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21854" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-005/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22221" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22753" },
        { "PRODUCTION_PROCESS.grading_sale_order": "" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22644" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22647" },
        { "PRODUCTION_PROCESS.grading_sale_order": "25095" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-016/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ13921" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22384" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22382" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22144" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22700" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22634" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-055/PI/24-25" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20775" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-019/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22206" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22668" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-017/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22751" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21048" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22478" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21993" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22597" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-026/PI/24-25" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20731" },
        { "PRODUCTION_PROCESS.grading_sale_order": "SAE-005/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22311" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20830" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-020/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20721" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22477" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-025/PI/24-25" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21709" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21853" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21572" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22306" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22724" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21991" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22191" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21317" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22370" },
        { "PRODUCTION_PROCESS.grading_sale_order": "03361" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ20377" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21855" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22722" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22725" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22332" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21766" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21700" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21509" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21321" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-021/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22190" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21987" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22428" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22476" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21034" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21273" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ14220, AZ22033" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21780" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-008/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22220" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21205" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21632" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22745" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21580" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22723" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-023/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22189" },
        { "PRODUCTION_PROCESS.grading_sale_order": "SAE-019/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ10191" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-022/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "25107" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22164" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ13921, AZ22634" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22387" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21735" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ13921, AZ22748" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22194" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22338" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22088" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22373" },
        { "PRODUCTION_PROCESS.grading_sale_order": "NSF-003/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ22749" },
        { "PRODUCTION_PROCESS.grading_sale_order": "SAE-008/PI/25-26" },
        { "PRODUCTION_PROCESS.grading_sale_order": "AZ21430" }
      );
    }
    // Legacy field names for backward compatibility
    else if (
      query.dimensions.includes("production.customerPO") &&
      query.dimensions.includes("production.customerName")
    ) {
      mockData.push(
        {
          "production.customerPO": "AZ22221",
          "production.customerName": "Ocean Fresh Ltd",
        },
        {
          "production.customerPO": "AZ22222",
          "production.customerName": "Coastal Seafood Co",
        },
        {
          "production.customerPO": "AZ22223",
          "production.customerName": "Marine Harvest Ltd",
        },
        {
          "production.customerPO": "AZ22224",
          "production.customerName": "Pacific Fisheries",
        },
        {
          "production.customerPO": "AZ22225",
          "production.customerName": "Atlantic Seafoods",
        }
      );
    }
    // Lot Number dimension
    else if (query.dimensions.includes("production.lotNumber")) {
      mockData.push(
        { "production.lotNumber": "5P2-464" },
        { "production.lotNumber": "5P2-462" },
        { "production.lotNumber": "5P2-460" },
        { "production.lotNumber": "5P2-458" },
        { "production.lotNumber": "5P2-456" },
        { "production.lotNumber": "5P2-454" },
        { "production.lotNumber": "5P2-452" }
      );
    }
    // Manufacturing Unit dimension
    else if (query.dimensions.includes("production.manufacturingUnit")) {
      mockData.push(
        { "production.manufacturingUnit": "Unit A - Grading" },
        { "production.manufacturingUnit": "Unit B - Soaking" },
        { "production.manufacturingUnit": "Unit C - Packing" },
        { "production.manufacturingUnit": "Unit D - Processing" }
      );
    }
    // Status dimension
    else if (query.dimensions.includes("production.status")) {
      mockData.push(
        { "production.status": "completed" },
        { "production.status": "in-progress" },
        { "production.status": "pending" },
        { "production.status": "warning" },
        { "production.status": "error" }
      );
    }
  }
  // Handle different query types based on measures and dimensions
  else if (query.measures.includes("PRODUCTION_PROCESS.total_records")) {
    // New total records measure - generate realistic data based on API response
    if (query.dimensions.includes("PRODUCTION_PROCESS.grading_sale_order")) {
      // Generate data similar to the actual API response
      const sampleOrders = [
        null,
        "DUMMY",
        "AZ22289",
        "AZ21154",
        "AZ22672",
        "AZ22033",
        "AZ21628",
        "AZ22395",
        "AZ22743",
        "25088",
        "AZ22748",
        "AZ21272",
        "AZ22046",
        "AZ21896",
        "AZ21585",
        "AZ21204",
        "AZ22670",
        "AZ21271",
        "AZ22619",
        "AZ22183",
        "AZ22475",
        "AZ19781",
        "AZ21618",
        "AZ22060",
        "AZ22277",
        "AZ20725",
        "AZ22059",
        "AZ21318",
        "AZ22185",
        "AZ22498",
        "AZ22632",
        "AZ21565",
        "AZ22620",
        "AZ22334",
        "AZ22599",
        "AZ21989",
        "AZ22656",
        "AZ21727",
        "AZ21897",
        "AZ21854",
        "NSF-005/PI/25-26",
        "AZ22221",
        "AZ22753",
        "",
        "AZ22644",
        "AZ22647",
        "25095",
        "NSF-016/PI/25-26",
        "AZ13921",
        "AZ22384",
        "AZ22382",
        "AZ22144",
        "AZ22700",
        "AZ22634",
        "NSF-055/PI/24-25",
        "AZ20775",
        "NSF-019/PI/25-26",
        "AZ22206",
        "AZ22668",
        "NSF-017/PI/25-26",
        "AZ22751",
        "AZ21048",
        "AZ22478",
        "AZ21993",
        "AZ22597",
        "NSF-026/PI/24-25",
        "AZ20731",
        "SAE-005/PI/25-26",
        "AZ22311",
        "AZ20830",
        "NSF-020/PI/25-26",
        "AZ20721",
        "AZ22477",
        "NSF-025/PI/24-25",
        "AZ21709",
        "AZ21853",
        "AZ21572",
        "AZ22306",
        "AZ22724",
        "AZ21991",
        "AZ22191",
        "AZ21317",
        "AZ22370",
        "03361",
        "AZ20377",
        "AZ21855",
        "AZ22722",
        "AZ22725",
        "AZ22332",
        "AZ21766",
        "AZ21700",
        "AZ21509",
        "AZ21321",
        "NSF-021/PI/25-26",
        "AZ22190",
        "AZ21987",
        "AZ22428",
        "AZ22476",
        "AZ21034",
        "AZ21273",
        "AZ14220, AZ22033",
        "AZ21780",
        "NSF-008/PI/25-26",
        "AZ22220",
        "AZ21205",
        "AZ21632",
        "AZ22745",
        "AZ21580",
        "AZ22723",
        "NSF-023/PI/25-26",
        "AZ22189",
        "SAE-019/PI/25-26",
        "AZ10191",
        "NSF-022/PI/25-26",
        "25107",
        "AZ22164",
        "AZ13921, AZ22634",
        "AZ22387",
        "AZ21735",
        "AZ13921, AZ22748",
        "AZ22194",
        "AZ22338",
        "AZ22088",
        "AZ22373",
        "NSF-003/PI/25-26",
        "AZ22749",
        "SAE-008/PI/25-26",
        "AZ21430",
      ];

      const sampleCounts = [
        1064, 516, 64, 59, 59, 57, 46, 45, 43, 41, 40, 40, 37, 37, 37, 36, 35,
        34, 33, 33, 31, 30, 27, 27, 26, 26, 26, 25, 25, 24, 23, 22, 20, 20, 18,
        18, 18, 17, 17, 16, 16, 16, 16, 15, 15, 15, 15, 14, 14, 14, 14, 14, 14,
        13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 8, 8, 8, 8, 8, 7,
        7, 7, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4,
        3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1,
        1, 1, 1, 1, 1, 1,
      ];

      // Generate data for the first 100 entries (or limit if specified)
      const limit = query.limit || 100;
      const count = Math.min(limit, sampleOrders.length);

      for (let i = 0; i < count; i++) {
        mockData.push({
          "PRODUCTION_PROCESS.grading_sale_order": sampleOrders[i],
          "PRODUCTION_PROCESS.total_records": sampleCounts[i],
        });
      }
    } else {
      // Fallback for other dimensions
      mockData.push({
        "PRODUCTION_PROCESS.total_records":
          Math.floor(Math.random() * 1000) + 100,
      });
    }
  } else if (query.measures.includes("production.lotCount")) {
    // Active Lot Count queries
    if (
      query.filters.some(
        (f) => f.member === "production.status" && f.values?.includes("grading")
      )
    ) {
      mockData.push({ "production.lotCount": 12 });
    } else if (
      query.filters.some(
        (f) => f.member === "production.status" && f.values?.includes("packing")
      )
    ) {
      mockData.push({ "production.lotCount": 2 });
    } else {
      mockData.push({
        "production.lotCount": Math.floor(Math.random() * 50) + 5,
      });
    }
  } else if (query.measures.includes("production.lotsWithoutPO")) {
    // Lots without PO (for description values)
    mockData.push({ "production.lotsWithoutPO": 3 });
  } else if (query.measures.includes("production.avgSoakingTime")) {
    // Average Soaking Time
    mockData.push({ "production.avgSoakingTime": 8.5 });
  } else if (query.measures.includes("production.soakingTimeDeviation")) {
    // Soaking Time Deviation (for description values)
    mockData.push({ "production.soakingTimeDeviation": 12 });
  } else if (query.measures.includes("production.avgLifecycleTime")) {
    // Average Lifecycle Time
    mockData.push({ "production.avgLifecycleTime": 7.5 });
  } else if (query.measures.includes("production.grnWeight")) {
    // Lifecycle Chart - GRN Weight
    mockData.push({ "production.grnWeight": 3908 });
  } else if (query.measures.includes("production.grnCount")) {
    // Lifecycle Chart - GRN Count
    mockData.push({ "production.grnCount": 24 });
  } else if (query.measures.includes("production.gradingWeight")) {
    // Lifecycle Chart - Grading Weight
    mockData.push({ "production.gradingWeight": 3650 });
  } else if (query.measures.includes("production.gradingCount")) {
    // Lifecycle Chart - Grading Count
    mockData.push({ "production.gradingCount": 14 });
  } else if (query.measures.includes("production.soakingWeight")) {
    // Lifecycle Chart - Soaking Weight
    mockData.push({ "production.soakingWeight": 162.4 });
  } else if (query.measures.includes("production.soakingCount")) {
    // Lifecycle Chart - Soaking Count
    mockData.push({ "production.soakingCount": 17 });
  } else if (query.measures.includes("production.cookingWeight")) {
    // Lifecycle Chart - Cooking Weight
    mockData.push({ "production.cookingWeight": 0 });
  } else if (query.measures.includes("production.cookingCount")) {
    // Lifecycle Chart - Cooking Count
    mockData.push({ "production.cookingCount": 0 });
  } else if (query.measures.includes("production.packingWeight")) {
    // Lifecycle Chart - Packing Weight
    mockData.push({ "production.packingWeight": 0.906 });
  } else if (query.measures.includes("production.packingCount")) {
    // Lifecycle Chart - Packing Count
    mockData.push({ "production.packingCount": 11000 });
  } else if (query.measures.includes("production.yieldDeviation")) {
    // Yield Performance Data (for data table)
    const lotData = [
      {
        lotNumber: "5P2-464",
        manufacturingUnit: "Unit A - Grading",
        currentStage: "Grading & Sizing",
        yieldDeviation: 32,
        targetYield: -5.0,
        actualYield: -6.6,
      },
      {
        lotNumber: "5P2-462",
        manufacturingUnit: "Unit B - Soaking",
        currentStage: "Soaking",
        yieldDeviation: 28,
        targetYield: 8.5,
        actualYield: 6.2,
      },
      {
        lotNumber: "5P2-460",
        manufacturingUnit: "Unit C - Packing",
        currentStage: "Packing",
        yieldDeviation: 15,
        targetYield: 12.0,
        actualYield: 10.8,
      },
      {
        lotNumber: "5P2-458",
        manufacturingUnit: "Unit A - Grading",
        currentStage: "Grading & Sizing",
        yieldDeviation: 45,
        targetYield: -3.0,
        actualYield: -4.3,
      },
      {
        lotNumber: "5P2-456",
        manufacturingUnit: "Unit B - Soaking",
        currentStage: "Soaking",
        yieldDeviation: 18,
        targetYield: 6.5,
        actualYield: 5.4,
      },
    ];

    // Transform the data to match the query structure
    lotData.forEach((lot) => {
      const row: any = {};
      query.measures.forEach((measure) => {
        const measureKey = measure.split(".").pop() || measure;
        row[measure] = lot[measureKey as keyof typeof lot] || 0;
      });
      query.dimensions.forEach((dimension) => {
        const dimensionKey = dimension.split(".").pop() || dimension;
        row[dimension] = lot[dimensionKey as keyof typeof lot] || "";
      });
      mockData.push(row);
    });
  } else {
    // Fallback for other measures
    query.measures.forEach((measure) => {
      const measureName = measure.split(".").pop() || "value";
      mockData.push({
        [measure]: Math.floor(Math.random() * 1000) + 100,
      });
    });
  }

  // Generate consistent annotation data structure matching API response
  const annotation = {
    measures: query.measures.reduce((acc, measure) => {
      if (measure === "PRODUCTION_PROCESS.total_records") {
        acc[measure] = {
          title: "Production Process Total Records",
          shortTitle: "Total Records",
          type: "number",
          drillMembers: [],
          drillMembersGrouped: {
            measures: [],
            dimensions: [],
          },
        };
      } else {
        const measureName = measure.split(".").pop() || "Value";
        acc[measure] = {
          title:
            measureName.charAt(0).toUpperCase() +
            measureName.slice(1).replace(/([A-Z])/g, " $1"),
          shortTitle: measureName,
          type: "number",
          drillMembers: [],
          drillMembersGrouped: {
            measures: [],
            dimensions: [],
          },
        };
      }
      return acc;
    }, {} as any),
    dimensions: query.dimensions.reduce((acc, dimension) => {
      if (dimension === "PRODUCTION_PROCESS.grading_sale_order") {
        acc[dimension] = {
          title: "Production Process Grading Sale Order",
          shortTitle: "Grading Sale Order",
          type: "string",
        };
      } else {
        const dimensionName = dimension.split(".").pop() || "Dimension";
        acc[dimension] = {
          title:
            dimensionName.charAt(0).toUpperCase() +
            dimensionName.slice(1).replace(/([A-Z])/g, " $1"),
          shortTitle: dimensionName,
          type: "string",
        };
      }
      return acc;
    }, {} as any),
    segments: {},
    timeDimensions: {},
  };

  // Return consistent CubeApiResponse format
  return {
    query: {
      measures: query.measures,
      dimensions: query.dimensions,
      segments: query.segments,
      filters: query.filters,
      timeDimensions: query.timeDimensions,
      order: query.order || [],
      timezone: "UTC",
    },
    data: mockData,
    lastRefreshTime: new Date().toISOString(),
    annotation,
    dataSource: "default",
    dbType: "mysql",
    extDbType: "cubestore",
    external: false,
    slowQuery: false,
    total: null,
  };
};

// Development helper to use mock data
export const executeCubeQueryWithMock = async (
  query: CubeQuery,
  chartType?: string
): Promise<CubeApiResponse> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 500));

  return getMockCubeData(query);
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
