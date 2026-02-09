import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/http-client";
import { MainResponse } from "./types";

export interface ForecastWeekNumber {
  forcasted_week_number: string;
  initial_forecast_flag: boolean;
  batch_group_identifier: string;
  version: number;
}

export interface UseForecastWeekNumbersParams {
  mlBuilderId: string | null;
  enabled?: boolean;
}

export const useForecastWeekNumbers = ({
  mlBuilderId,
  enabled = true,
}: UseForecastWeekNumbersParams) => {
  const shouldEnable = enabled && !!mlBuilderId;

  return useQuery<MainResponse<ForecastWeekNumber[]>, Error>({
    queryKey: ["forecast-week-numbers", mlBuilderId],
    queryFn: async () => {
      if (!mlBuilderId) {
        throw new Error("ML Builder ID is required");
      }
      return await get<MainResponse<ForecastWeekNumber[]>>(
        `/ml-builder/${mlBuilderId}/forecast-week-numbers`
      );
    },
    enabled: shouldEnable,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
