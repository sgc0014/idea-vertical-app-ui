import { getWithBaseURL } from "@/lib/http-client-with-baseurl";
import { MainResponse } from "./types";
import { useQuery } from "@tanstack/react-query";

export type LifeCycleChartAnomaliesResponse = {
  recommended_actions: string[];
  potential_causes: string[];
  issue: string;
};

// Get lifecycle chart anomalies
export const useLifeCycleChartRecommendation = ({
  customer_po,
  lot_number,
  product_sku,
  id,
}: {
  customer_po?: string;
  lot_number?: string;
  product_sku?: string;
  id?: string;
}) => {
  return useQuery<MainResponse<LifeCycleChartAnomaliesResponse>>({
    queryKey: [
      "lifecycle-chart-recommendation",
      customer_po,
      lot_number,
      product_sku,
      id,
    ],
    queryFn: () => {
      return getWithBaseURL<MainResponse<LifeCycleChartAnomaliesResponse>>(
        `/alerts/recommend`,
        {
          params: {
            customer_po: customer_po || "",
            lot_number: lot_number || "",
            product_sku: product_sku || "",
            anomaly_id: id || "",
          },
        }
      );
    },
    enabled: !!customer_po || !!lot_number || !!product_sku || !!id,
  });
};
