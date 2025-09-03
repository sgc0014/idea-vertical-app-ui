import { getWithBaseURL } from "@/lib/http-client-with-baseurl";
import { MainResponse } from "./types";
import { useQuery } from "@tanstack/react-query";

export type LifeCycleChartAnomaliesResponse = {
  response: string;
};

// Get lifecycle chart anomalies
export const useLifeCycleChartRecommendation = ({
  customer_po,
  lot_number,
  product_sku,
}: {
  customer_po?: string;
  lot_number?: string;
  product_sku?: string;
}) => {
  return useQuery<MainResponse<LifeCycleChartAnomaliesResponse>>({
    queryKey: [
      "lifecycle-chart-recommendation",
      customer_po,
      lot_number,
      product_sku,
    ],
    queryFn: () => {
      return getWithBaseURL<MainResponse<LifeCycleChartAnomaliesResponse>>(
        `/alerts/recommend?customer_po=${customer_po}&lot_number=${lot_number}&product_sku=${product_sku}`,
        {
          baseURL: "https://api-supply-chain.ideaboxai.com",
        }
      );
    },
    enabled: !!customer_po || !!lot_number || !!product_sku,
  });
};
