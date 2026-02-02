import { useState } from "react";
import { get } from "@workspace/ui/lib/api/http-client";

export interface PORecommendation {
  po_number: string;
  confidence: "High" | "Medium" | "Low";
  reason_for_confidence: string;
  message: string;
}

export interface SuggestPOResponse {
  status: number;
  message: string;
  data?: {
    results: PORecommendation[];
  };
  success?: boolean;
  error?: string;
}

export interface SuggestPORequest {
  lot_number?: string;
  sku?: string;
  stage?: string;
}

export interface SearchPORequest {
  query: string;
}

export interface SearchPOResponse {
  status: number;
  message: string;
  success: boolean;
  data?: {
    Message: string;
    suggested: boolean;
    stage: string;
    brand_name: string;
    end_customer_name: string;
    data: Array<{
      lot_number: string;
      variant_code: string;
      total_weight: number;
      location: string;
      grade: string;
      ready_date: string;
      status: string;
      species: string;
      po_start_date: string;
      po_end_date: string;
    }>;
  };
  error?: string;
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
      // Build query parameters - only add if values exist and are not empty
      const queryParams = new URLSearchParams();
      if (params.lot_number && params.lot_number.trim() !== "") {
        queryParams.append("lot_number", params.lot_number);
        // Add stage as "grading" when lot_number is provided
        queryParams.append("stage", "grading");
      }
      if (params.sku && params.sku.trim() !== "") {
        queryParams.append("sku", params.sku);
        // Add stage as "packing" when SKU is provided
        queryParams.append("stage", "packing");
      }
      // Only add stage from params if it's explicitly provided and no automatic stage was set
      if (
        params.stage &&
        params.stage.trim() !== "" &&
        !queryParams.has("stage")
      ) {
        queryParams.append("stage", params.stage);
      }

      // Make API call using the http-client
      const response = await get<SuggestPOResponse>(
        `/po-recommendation/recommend-po?${queryParams.toString()}`
      );

      // Transform the response to match our expected format
      return {
        status: response.status,
        message: response.message || "Success",
        success: response.status === 200,
        data: response.data,
        error: response.status !== 200 ? response.message : undefined,
      };
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setError(errorMessage);

      return {
        status: 500,
        message: errorMessage,
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const searchPO = async (
    params: SearchPORequest
  ): Promise<SearchPOResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      // Make API call to search PO endpoint
      const response = await get<SearchPOResponse>(
        `/po-recommendation/search-po?customer_po=${encodeURIComponent(params.query)}`
      );

      // Transform the response to match our expected format
      return {
        status: response.status,
        message: response.message || "Success",
        success: response.status === 200,
        data: response.data,
        error: response.status !== 200 ? response.message : undefined,
      };
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setError(errorMessage);

      return {
        status: 500,
        message: errorMessage,
        success: false,
        error: errorMessage,
      };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    suggestPO,
    searchPO,
    isLoading,
    error,
  };
};
