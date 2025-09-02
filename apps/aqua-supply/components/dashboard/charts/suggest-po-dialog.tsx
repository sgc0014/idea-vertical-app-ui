import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Package, Brain, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useSuggestPO,
  PORecommendation,
} from "@/hooks/data-fetching/useSuggestPO";

interface SuggestPODialogProps {
  isOpen: boolean;
  onClose: () => void;
  rowData: any;
  onSuccess?: (result: any) => void;
}

export const SuggestPODialog: React.FC<SuggestPODialogProps> = ({
  isOpen,
  onClose,
  rowData,
  onSuccess,
}) => {
  const { suggestPO, isLoading, error } = useSuggestPO();
  const [result, setResult] = useState<PORecommendation[] | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Auto-trigger API call when dialog opens
  React.useEffect(() => {
    if (isOpen && !result && !apiError) {
      handleSuggestPO();
    }
  }, [isOpen]);

  const handleSuggestPO = async () => {
    setApiError(null);
    setResult(null);

    try {
      // Extract parameters from row data - only use exact column key matches
      const params: any = {};

      // Only add lot_number if the exact column key exists
      if (
        rowData.plant_lot_number &&
        rowData.plant_lot_number.toString().trim() !== ""
      ) {
        params.lot_number = rowData.plant_lot_number.toString().trim();
      } else if (
        rowData.lot_number &&
        rowData.lot_number.toString().trim() !== ""
      ) {
        params.lot_number = rowData.lot_number.toString().trim();
      } else if (
        rowData.lot_name &&
        rowData.lot_name.toString().trim() !== ""
      ) {
        params.lot_number = rowData.lot_name.toString().trim();
      }

      // Only add sku if the exact column key exists
      if (rowData.sku && rowData.sku.toString().trim() !== "") {
        params.sku = rowData.sku.toString().trim();
      }

      // Only add stage if the exact column key exists
      if (rowData.stage && rowData.stage.toString().trim() !== "") {
        params.stage = rowData.stage.toString().trim();
      }

      const response = await suggestPO(params);

      if (response.success) {
        // Check if we have recommendations in the response
        const recommendations = response.data?.results || [];

        if (recommendations.length > 0) {
          setResult(recommendations);
          if (onSuccess) {
            onSuccess(response);
          }
        } else {
          // No recommendations found - this is not an error
          setResult([]);
        }
      } else {
        setApiError(response.error || "Failed to get PO recommendations");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An unexpected error occurred";
      setApiError(errorMessage);
      console.error("Error calling PO recommendation API:", err);
    }
  };

  const handleAssignPO = (poNumber: string) => {
    const lotNumber =
      rowData.plant_lot_number ||
      rowData.lot_number ||
      rowData.lot_name ||
      "N/A";
    console.log(`Assigning PO: ${poNumber} for lot: ${lotNumber}`);
    // TODO: Implement PO assignment logic
    alert(`PO ${poNumber} assigned successfully!`);
  };

  const handleClose = () => {
    setResult(null);
    setApiError(null);
    onClose();
  };

  // Reset state when dialog closes
  React.useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setApiError(null);
    }
  }, [isOpen]);

  const getConfidenceColor = (confidence: string) => {
    switch (confidence.toLowerCase()) {
      case "high":
        return "bg-blue-600 text-white";
      case "medium":
        return "bg-green-500 text-white";
      case "low":
        return "bg-yellow-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const lotNumber =
    rowData.plant_lot_number || rowData.lot_number || rowData.lot_name || "N/A";

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            AI PO Recommendations for {lotNumber}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Loading State with Skeleton */}
          {isLoading && (
            <div className="space-y-4">
              {/* Skeleton Cards */}
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-background-second border border-gray-200 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-20 bg-muted rounded-full animate-pulse"></div>
                        <div className="h-6 w-24 bg-muted rounded-full animate-pulse"></div>
                      </div>
                      <div className="h-6 w-16 bg-muted rounded-full animate-pulse"></div>
                    </div>
                    <div className="flex items-start gap-2 mb-4">
                      <div className="h-4 w-4 bg-muted rounded mt-0.5 animate-pulse"></div>
                      <div className="space-y-2 flex-1">
                        <div className="h-3 w-full bg-muted rounded animate-pulse"></div>
                        <div className="h-3 w-3/4 bg-muted rounded animate-pulse"></div>
                      </div>
                    </div>
                    <div className="w-full">
                      <div className="h-8 w-full bg-muted rounded animate-pulse"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PO Recommendations */}
          {result && result.length > 0 && (
            <div className="space-y-4">
              {result.map((recommendation, index) => (
                <div
                  key={index}
                  className="bg-background-second border border-gray-200 rounded-lg p-4 shadow-sm"
                >
                  {/* Header with PO Number and Badges */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                        {recommendation.po_number}
                      </span>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-sm font-medium text-white",
                          getConfidenceColor(recommendation.confidence)
                        )}
                      >
                        {recommendation.confidence} Confidence
                      </span>
                    </div>
                    <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                      {recommendation.reason_for_confidence}
                    </span>
                  </div>

                  {/* Message */}
                  <div className="flex items-start gap-2 mb-4">
                    <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">
                      {recommendation.message}
                    </p>
                  </div>

                  {/* Assign Button */}
                  {/* <Button
                    onClick={() => handleAssignPO(recommendation.po_number)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-md text-sm font-medium"
                  >
                    Assign PO {recommendation.po_number}
                  </Button> */}
                </div>
              ))}
            </div>
          )}

          {/* No Recommendations */}
          {result && result.length === 0 && (
            <div className="text-center py-8">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No Recommendations Found
              </h3>
              <p className="text-gray-500">
                No suitable PO recommendations were found for this lot.
              </p>
            </div>
          )}

          {/* Error State */}
          {(apiError || error) && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-red-800 mb-2">Error</h4>
              <p className="text-sm text-red-700">{apiError || error}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SuggestPODialog;
