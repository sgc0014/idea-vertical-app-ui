import { useState } from "react";
import { get } from "@/lib/http-client";

export interface PORecommendation {
  po_number: string;
  confidence: "High" | "Medium" | "Low";
  match_type: string;
  reasoning: string;
}

export interface SuggestPOResponse {
  success: boolean;
  data?: {
    lot_number: string;
    recommendations: PORecommendation[];
  };
  error?: string;
}

export interface SuggestPORequest {
  lot_number?: string;
  sku?: string;
  stage?: string;
}

export const useSuggestPO = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const suggestPO = async (
    params: SuggestPORequest
  ): Promise<SuggestPOResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      // Debug: Log the received parameters
      console.log("useSuggestPO received params:", params);

      // Build query parameters - only add if values exist and are not empty
      const queryParams = new URLSearchParams();
      if (params.lot_number && params.lot_number.trim() !== "") {
        queryParams.append("lot_number", params.lot_number);
        console.log("Added lot_number to query params:", params.lot_number);
      }
      if (params.sku && params.sku.trim() !== "") {
        queryParams.append("sku", params.sku);
        console.log("Added sku to query params:", params.sku);
      }
      if (params.stage && params.stage.trim() !== "") {
        queryParams.append("stage", params.stage);
        console.log("Added stage to query params:", params.stage);
      }

      const finalUrl = `/po-recommendation/recommend-po?${queryParams.toString()}`;
      console.log("Final API URL:", finalUrl);

      // Make API call using the http-client
      const response = await get<SuggestPOResponse>(finalUrl);

      return response;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setError(errorMessage);

      return {
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    suggestPO,
    isLoading,
    error,
  };
};
