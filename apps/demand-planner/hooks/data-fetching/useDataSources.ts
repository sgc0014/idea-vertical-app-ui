import { useQuery, useMutation } from "@tanstack/react-query";
import { get, post, put, del, patch } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { MainResponse } from "./types";

export interface DataSource {
  id: string;
  name: string;
  connection_profile_id?: string;
  type?: string; // e.g., "database", "api", "file_upload", "cloud_storage"
  data_quality_checks?: {
    anomaly_detection: boolean;
    date_format: boolean;
    negative_value_check: boolean;
    null_value_check: boolean;
  };
  incremental_load: boolean;
  refresh_frequency: {
    data_refresh_frequency: string;
    refresh_day: string;
    refresh_time: string;
  };
  knowledge_base_id?: string | null;
  query_config: {
    approved_future_demand_query?: {
      query: string;
      target_column: Array<{ name: string; type: string }>;
      date_column: string;
      grouping_column: string[];
      grouping_period?: string;
      rolling_window?: number;
    };
    future_forecast_query?: {
      query: string;
      target_column: Array<{ name: string; type: string }>;
      date_column: string;
      grouping_column: string[];
      grouping_period?: string;
      rolling_window?: number;
    };
    historical_data_query?: {
      query: string;
      target_column: Array<{ name: string; type: string }>;
      date_column: string;
      grouping_column: string[];
      grouping_period?: string;
      rolling_window?: number;
    };
    historical_forecast_query?: {
      query: string;
      target_column: Array<{ name: string; type: string }>;
      date_column: string;
      grouping_column: string[];
      grouping_period?: string;
      rolling_window?: number;
    };
  };
  created_at?: string;
  updated_at?: string;
}

// Hook to fetch data sources list
export const useDataSources = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<DataSource[]>, Error>({
    queryKey: ["data-sources-list"],
    queryFn: async () => {
      return await get("/ml-builder/data-sources", { useHorizonUrl: true });
    },
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to fetch a single data source by ID
export const useGetDataSource = (id: string | null) => {
  return useQuery<MainResponse<DataSource>, Error>({
    queryKey: ["data-source", id],
    queryFn: async () => {
      return await get(`/ml-builder/data-sources/${id}`, {
        useHorizonUrl: true,
      });
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to create a data source
export const useCreateDataSource = () => {
  return useMutation<MainResponse<DataSource>, Error, Partial<DataSource>>({
    mutationFn: async (data) => {
      return await post("/ml-builder/data-sources", data, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["data-sources-list"] });
    },
  });
};

// Hook to update a data source
export const useUpdateDataSource = () => {
  return useMutation<
    MainResponse<DataSource>,
    Error,
    { id: string; data: Partial<DataSource> }
  >({
    mutationFn: async ({ id, data }) => {
      return await patch(`/ml-builder/data-sources/${id}`, data, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["data-sources-list"] });
      queryClient.invalidateQueries({ queryKey: ["data-source"] });
    },
  });
};

// Hook to delete a data source
export const useDeleteDataSource = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async (id) => {
      return await del(`/ml-builder/data-sources/${id}`, undefined, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["data-sources-list"] });
    },
  });
};
