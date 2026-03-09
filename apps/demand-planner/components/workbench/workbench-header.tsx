import React from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Badge } from "@workspace/ui/components/badge";
import Loader from "@workspace/ui/components/loader";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";


interface WorkbenchHeaderProps {
  activeView: "detailed" | "final-forecast";
  onViewChange: (view: "detailed" | "final-forecast") => void;
  demandSource: string;
  modelTrainedDate: string;
  onRefresh: () => void;
  isRefreshing?: boolean;
  isGenerating?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  lastExecutionStatus?: string;
}

export default function WorkbenchHeader({
  activeView,
  onViewChange,
  demandSource,
  modelTrainedDate,
  onRefresh,
  isRefreshing = false,
  isGenerating = false,
  isCollapsed = false,
  onToggleCollapse,
  lastExecutionStatus,
}: WorkbenchHeaderProps) {
  return (
    <div className="bg-white dark:bg-background rounded-xl border border-gray-200 dark:border-gray-800  p-4 mb-6 relative">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Toggle Button */}
        {onToggleCollapse && activeView !== "final-forecast" && (
          <Tooltip
            message={
              <p>
                {isCollapsed ? "Expand SKU sidebar" : "Collapse SKU sidebar"}
              </p>
            }
          >
            <Button
              variant="ghost"
              className={cn(
                " w-8 h-8 rounded-full bg-fade-gradient hover:bg-fade-gradient text-white p-0"
              )}
              onClick={(e) => {
                e.preventDefault();
                onToggleCollapse();
              }}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4 text-white hover:text-white" />
              ) : (
                <ChevronLeft className="h-4 w-4 text-white hover:text-white" />
              )}
              <span className="sr-only">
                {isCollapsed ? "Expand SKU sidebar" : "Collapse SKU sidebar"}
              </span>
            </Button>
          </Tooltip>
        )}
        {/* Left Section - View Tabs */}
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <Tabs
            value={activeView}
            onValueChange={(value) =>
              onViewChange(value as "detailed" | "final-forecast")
            }
            className="w-full sm:w-auto"
          >
            <TabsList className="bg-gray-50 dark:bg-background">
              <TabsTrigger value="detailed">Detailed View</TabsTrigger>
              <TabsTrigger value="final-forecast">Summary View</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Right Section - Controls */}
        <div className="flex flex-col  items-start  gap-1 w-full sm:w-auto">
          {/* Refresh Section */}
          {demandSource && modelTrainedDate && (
            <div className="flex items-center gap-2.5 rounded-lg">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                    Last Refreshed
                  </span>
                  <InfoIcon infoTag="status-bar" size={12} />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                  {modelTrainedDate || "-"}
                </span>
              </div>
              <Button
                variant="outline"
                size="icon_small"
                onClick={onRefresh}
                className="h-7 w-7 shrink-0 hover:bg-gray-200 dark:hover:bg-gray-700"
                disabled={!demandSource || isRefreshing || isGenerating}
                title="Sync latest date"
              >
                <RefreshCw
                  className={cn(
                    "h-3.5 w-3.5",
                    (isRefreshing || isGenerating) && "animate-spin"
                  )}
                />
              </Button>
            </div>
          )}
          <div className="flex items-center gap-2.5 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                  Execution Status
                </span>
                <InfoIcon infoTag="status-bar" size={12} />
              </div>
              <Badge
                variant={
                  isGenerating
                    ? "outline"
                    : lastExecutionStatus?.toLowerCase() === "completed"
                      ? "default"
                      : lastExecutionStatus?.toLowerCase() === "failed"
                        ? "destructive"
                        : "outline"
                }
                className="text-xs capitalize truncate"
              >
                {isGenerating ? (
                  <>
                    <Loader size={14} />
                    <span className="ml-1">Running</span>
                  </>
                ) : lastExecutionStatus?.toLowerCase() === "completed" ? (
                  "Completed"
                ) : lastExecutionStatus?.toLowerCase() === "failed" ? (
                  "Failed"
                ) : lastExecutionStatus?.toLowerCase() === "queued" ? (
                  <>
                    <Loader size={14} />
                    <span className="ml-1">Running</span>
                  </>
                ) : (
                  "Not executed"
                )}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
