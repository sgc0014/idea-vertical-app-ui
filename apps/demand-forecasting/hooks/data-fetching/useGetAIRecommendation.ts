import { getWithBaseURL } from "@/lib/http-client-with-baseurl";
import { MainResponse } from "./types";
import { useQuery } from "@tanstack/react-query";

export type LifeCycleChartAnomaliesResponse = {
  recommended_actions: string[];
  potential_causes: string[];
  issue: string;
};

// Get lifecycle chart anomalies
export const useLifeCycleChartRecommendation = ({ id }: { id?: string }) => {
  return useQuery<MainResponse<LifeCycleChartAnomaliesResponse>>({
    queryKey: ["lifecycle-chart-recommendation", id],
    queryFn: () => {
      return getWithBaseURL<MainResponse<LifeCycleChartAnomaliesResponse>>(
        `${process.env.NEXT_PUBLIC_FORECAST_API_BASE_URL}alert/alert-root-cause`,
        {
          params: {
            anomaly_id: id || "",
          },
        }
      );
    },
    enabled: !!id,
  });
};
