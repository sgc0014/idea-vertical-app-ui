import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { MainResponse } from "./types";

export interface DataQualityInsightItem {
  name: string;
  status: string;
  value: string;
  metrics?: Record<string, number>;
  description: string;
  error?: Record<string, unknown>;
}

export interface DataQualityCheck {
  id: string;
  data_source_id: string | null;
  ml_builder_id: string;
  check_type: string;
  group_identifier: string;
  insight_data: DataQualityInsightItem[];
  graph_data: unknown;
  created_at: string;
  updated_at: string;
}

interface UseDataQualityChecksParams {
  mlBuilderId: string | null;
  enabled?: boolean;
}

export const useDataQualityChecks = ({
  mlBuilderId,
  enabled = true,
}: UseDataQualityChecksParams) => {
  return useQuery<MainResponse<DataQualityCheck[]>, Error>({
    queryKey: ["data-quality-checks", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return await get<MainResponse<DataQualityCheck[]>>(
        `/ml-builder/builders/${mlBuilderId}/data-quality`,
        { useHorizonUrl: true }
      );
    },
    enabled: !!mlBuilderId && enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};
