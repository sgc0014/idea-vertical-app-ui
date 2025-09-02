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

  const handleSuggestPO = async () => {
    setApiError(null);
    setResult(null);

    try {
      // Debug: Log the entire row data to see what's available
      console.log("Row data:", rowData);
      console.log("Available keys:", Object.keys(rowData));
      console.log("lot_number value:", rowData.lot_number);

      // Extract parameters from row data - only use exact column key matches
      const params: any = {};

      // Only add lot_number if the exact column key exists
      if (
        rowData.plant_lot_number &&
        rowData.plant_lot_number.toString().trim() !== ""
      ) {
        params.lot_number = rowData.plant_lot_number.toString().trim();
        console.log(
          "Added lot_number to params from plant_lot_number:",
          params.lot_number
        );
      } else if (
        rowData.lot_number &&
        rowData.lot_number.toString().trim() !== ""
      ) {
        params.lot_number = rowData.lot_number.toString().trim();
        console.log(
          "Added lot_number to params from lot_number:",
          params.lot_number
        );
      } else {
        console.log(
          "Neither plant_lot_number nor lot_number found or empty in row data"
        );
      }

      // Only add sku if the exact column key exists
      if (rowData.sku && rowData.sku.toString().trim() !== "") {
        params.sku = rowData.sku.toString().trim();
        console.log("Added sku to params:", params.sku);
      }

      // Only add stage if the exact column key exists
      if (rowData.stage && rowData.stage.toString().trim() !== "") {
        params.stage = rowData.stage.toString().trim();
        console.log("Added stage to params:", params.stage);
      }

      console.log("Final params being sent to API:", params);
      const response = await suggestPO(params);

      if (response.success && response.data?.recommendations) {
        setResult(response.data.recommendations);
        if (onSuccess) {
          onSuccess(response);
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
    console.log(
      `Assigning PO: ${poNumber} for lot: ${rowData.plant_lot_number || "N/A"}`
    );
    // TODO: Implement PO assignment logic
    alert(`PO ${poNumber} assigned successfully!`);
  };

  const handleClose = () => {
    setResult(null);
    setApiError(null);
    onClose();
  };

  const getConfidenceColor = (confidence: string) => {
    switch (confidence.toLowerCase()) {
      case "high":
        return "bg-blue-100 text-blue-800";
      case "medium":
        return "bg-green-100 text-green-800";
      case "low":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const lotNumber = rowData.plant_lot_number || "N/A";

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
          {/* Action Button - Show only when no results */}
          {!result && !apiError && (
            <div className="flex justify-center">
              <Button
                onClick={handleSuggestPO}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Getting AI PO Recommendations...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4 mr-2" />
                    Get AI PO Recommendations
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {/* PO Recommendations */}
          {result && result.length > 0 && (
            <div className="space-y-4">
              {result.map((recommendation, index) => (
                <div
                  key={index}
                  className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
                >
                  {/* Header with PO Number and Badges */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-medium">
                        {recommendation.po_number}
                      </span>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-sm font-medium",
                          getConfidenceColor(recommendation.confidence)
                        )}
                      >
                        {recommendation.confidence} Confidence
                      </span>
                    </div>
                    <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
                      {recommendation.match_type}
                    </span>
                  </div>

                  {/* Reasoning */}
                  <div className="flex items-start gap-2 mb-4">
                    <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">
                      {recommendation.reasoning}
                    </p>
                  </div>

                  {/* Assign Button */}
                  <div className="flex justify-end">
                    <Button
                      onClick={() => handleAssignPO(recommendation.po_number)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Assign PO {recommendation.po_number}
                    </Button>
                  </div>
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

          {/* Close Button */}
          <div className="flex justify-end pt-4 border-t">
            <Button variant="outline" onClick={handleClose}>
              {result ? "Close" : "Cancel"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SuggestPODialog;
