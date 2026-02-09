import { del, get, post, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";

export interface ConnectionProfile {
  id: string;
  name: string;
  sourceType: "SQL" | "API";
  // Database Configuration (for SQL)
  databaseType?: string;
  host?: string;
  port?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  connectionString?: string;
  // Data Query Configuration
  historicDataEnabled?: boolean;
  historicDataQuery?: string;
  historicalForecastEnabled?: boolean;
  approvedFutureDemandEnabled?: boolean;
  futureForecastEnabled?: boolean;
}

export interface ConnectionProfilesResponse {
  connectionProfiles: ConnectionProfile[];
}

export interface CreateConnectionProfilePayload {
  name: string;
  sourceType: "SQL" | "API";
  databaseType?: string;
  host?: string;
  port?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  connectionString?: string;
  historicDataEnabled?: boolean;
  historicDataQuery?: string;
  historicalForecastEnabled?: boolean;
  approvedFutureDemandEnabled?: boolean;
  futureForecastEnabled?: boolean;
}

export interface UpdateConnectionProfilePayload
  extends CreateConnectionProfilePayload {
  id: string;
}

export interface TestConnectionPayload {
  sourceType: "SQL" | "API";
  databaseType?: string;
  host?: string;
  port?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  connectionString?: string;
}

// Hook to fetch connection profiles list
export const useConnectionProfiles = (options?: { enabled?: boolean }) => {
  return useQuery<MainResponse<ConnectionProfilesResponse>, Error>({
    queryKey: ["connection-profiles-list"],
    queryFn: async () => {
      return await get("/connection-profiles/profiles", {
        useHorizonUrl: true,
      });
    },
    enabled: options?.enabled !== false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Hook to create a connection profile
export const useCreateConnectionProfile = () => {
  return useMutation<
    MainResponse<ConnectionProfile>,
    Error,
    CreateConnectionProfilePayload
  >({
    mutationFn: async (data) => {
      return await post("/connection-profiles", data, { useHorizonUrl: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connection-profiles-list"] });
    },
  });
};

// Hook to update a connection profile
export const useUpdateConnectionProfile = () => {
  return useMutation<
    MainResponse<ConnectionProfile>,
    Error,
    UpdateConnectionProfilePayload
  >({
    mutationFn: async (data) => {
      const { id, ...payload } = data;
      return await put(`/connection-profiles/${id}`, payload, {
        useHorizonUrl: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connection-profiles-list"] });
    },
  });
};

// Hook to delete a connection profile
export const useDeleteConnectionProfile = () => {
  return useMutation<MainResponse<void>, Error, string>({
    mutationFn: async (id) => {
      return await del(`/connection-profiles/${id}`, { useHorizonUrl: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["connection-profiles-list"] });
    },
  });
};

// Hook to test connection
export const useTestConnection = () => {
  return useMutation<
    MainResponse<{ success: boolean; message?: string }>,
    Error,
    TestConnectionPayload
  >({
    mutationFn: async (data) => {
      return await post("/connection-profiles/test", data, {
        useHorizonUrl: true,
      });
    },
  });
};
