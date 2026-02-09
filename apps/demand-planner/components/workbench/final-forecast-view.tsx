import React, { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Loader from "@/components/ui/loader";
import ForecastingTable, {
  ForecastData,
  WeekData,
  ForecastVersion,
} from "./forecasting-table";
import DemandSourceSelector from "./demand-source-selector";
import VersionSelector from "./version-selector";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@workspace/ui/components/button";
import { Upload } from "lucide-react";
import {
  usePublishForecast,
  usePublishStatus,
} from "@/hooks/data-fetching/usePublishForecast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";

interface FinalForecastViewProps {
  isLoading: boolean;
  error: Error | null;
  weeks: WeekData[];
  data: ForecastData[];
  mlBuilderId: string;
  demandSource: string;
  onDemandSourceChange?: (sourceId: string) => void;
  versions?: ForecastVersion[];
  selectedVersion?: number;
  onVersionChange?: (version: number) => void;
}

export default function FinalForecastView({
  isLoading,
  error,
  weeks,
  data,
  mlBuilderId,
  demandSource,
  onDemandSourceChange,
  versions,
  selectedVersion,
  onVersionChange,
}: FinalForecastViewProps) {
  const { toast } = useToast();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { data: publishStatusResponse } = usePublishStatus(mlBuilderId);
  const isPublished = publishStatusResponse?.data?.is_published ?? false;

  const publishMutation = usePublishForecast();

  const handlePublishClick = () => {
    if (!mlBuilderId) {
      toast({
        title: "No Demand Source Selected",
        description: "Please select a demand source to publish",
        variant: "destructive",
      });
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmPublish = async () => {
    if (!mlBuilderId) {
      return;
    }

    try {
      const response = await publishMutation.mutateAsync({
        mlBuilderId,
      });
      setShowConfirmDialog(false);
      if (response.status === 200) {
        toast({
          title: "Published Successfully",
          description: "Forecast data has been published successfully",
        });
      } else {
        toast({
          title: "Publish Failed",
          description: response?.message
            .toLowerCase()
            .includes("no publish target found")
            ? "No publish target found for this demand source"
            : "Failed to publish forecast data",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error("Error publishing forecast data:", error);
      toast({
        title: "Publish Failed",
        description: error?.message.includes("No publish target found")
          ? "No publish target found for this demand source"
          : "Failed to publish forecast data",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl overflow-hidden">
        {/* Header Skeleton */}
        <div className="p-5 border-b border-gray-200 dark:border-gray-800 bg-blue-50/30 dark:bg-blue-950/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>
            <Skeleton className="h-8 w-32" />
          </div>
        </div>
        {/* Table Skeleton */}
        <div className="p-6">
          <div className="overflow-x-auto">
            {/* Header row */}
            <div className="flex gap-4 pb-4 border-b border-gray-200 dark:border-gray-800 mb-4">
              <Skeleton className="h-5 w-32 flex-shrink-0" />
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-5 w-24 flex-1 min-w-[120px]" />
              ))}
            </div>
            {/* Data rows */}
            <div className="space-y-3">
              {[...Array(1)].map((_, rowIndex) => (
                <div key={rowIndex} className="flex gap-4 py-2">
                  <Skeleton className="h-4 w-32 flex-shrink-0" />
                  {[...Array(6)].map((_, colIndex) => (
                    <Skeleton
                      key={colIndex}
                      className="h-4 w-24 flex-1 min-w-[120px]"
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Footer with loading indicator */}
        <div className="px-5 py-3 border-t border-gray-200 dark:border-gray-800 bg-blue-50/30 dark:bg-blue-950/20">
          <div className="flex items-center justify-center gap-2">
            <Loader size={20} strokeWidth={6} />
            <span className="text-xs text-gray-600 dark:text-gray-400 animate-pulse">
              Loading final forecast data...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-lg border border-red-200 dark:border-red-800 shadow-lg p-8 text-center">
        <p className="text-red-600 dark:text-red-400">
          Error loading final forecast data: {error?.message || "Unknown error"}
        </p>
      </div>
    );
  }
  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-end gap-4 flex-wrap">
         
          <Button
            onClick={handlePublishClick}
            disabled={
              !mlBuilderId ||
              isPublished ||
              publishMutation.isPending ||
              data.length == 0
            }
            title={isPublished ? "Forecast is already published" : ""}
          >
            <Upload className="h-4 w-4 mr-2" />
            {isPublished
              ? "Publish"
              : publishMutation.isPending
                ? "Publishing..."
                : "Publish"}
          </Button>
        </div>
        <ForecastingTable
          weeks={weeks}
          data={data}
          isFutureData={true}
          isSummaryData={true}
          isPublished={isPublished}
          renderMiddleContent={() => (
            <div className="flex items-center gap-4 min-w-0">
            {onDemandSourceChange && (
              <DemandSourceSelector
                selectedSourceId={demandSource}
                onSourceChange={onDemandSourceChange}
                className="space-y-1 flex items-center"
              />
            )}
            <VersionSelector
              versions={versions}
              selectedVersion={selectedVersion}
              onVersionChange={onVersionChange}
              label="Version"
              className="flex-row items-center"
              selectWidth="w-20"
            />
          </div>
          )}
        />
      </div>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Confirm Publish</DialogTitle>
            <DialogDescription>
              Are you sure you want to publish this forecast? This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={publishMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmPublish}
              disabled={publishMutation.isPending}
            >
              {publishMutation.isPending ? "Publishing..." : "Publish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
