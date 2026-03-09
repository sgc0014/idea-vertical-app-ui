import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Loader from "@/components/ui/loader";
import { Skeleton } from "@/components/ui/skeleton";
import { useSKUs } from "@/hooks/data-fetching/useSKUs";
import { cn } from "@/lib/utils";
import { Save, Search, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import DemandSourceSelector from "./demand-source-selector";
import { usePublishStatus } from "@/hooks/data-fetching/usePublishForecast";
import VersionSelector from "./version-selector";
import type { ForecastVersion } from "./forecasting-table";
import { hasPermission } from "@/utils/rbac-utils";
import { useRBAC } from "@/contexts/rbac-context";

interface SKUSidebarProps {
  mlBuilderId: string | null;
  selectedSKU: string | null;
  onSKUSelect: (sku: string) => void;
  onGenerateAllForecasts: () => void;
  onSaveAll: () => void;
  onGenerateForecast?: () => void;
  isGenerating?: boolean;
  isCollapsed?: boolean;
  demandSource: string;
  onDemandSourceChange: (source: string) => void;
  hasFutureForecastData?: boolean;
  versions?: ForecastVersion[];
  selectedVersion?: number;
  onVersionChange?: (version: number) => void;
}

export default function SKUSidebar({
  mlBuilderId,
  selectedSKU,
  onSKUSelect,
  onSaveAll,
  onGenerateForecast,
  isGenerating = false,
  isCollapsed = false,
  demandSource,
  onDemandSourceChange,
  hasFutureForecastData = false,
  versions,
  selectedVersion,
  onVersionChange,
}: SKUSidebarProps) {
  const { roles } = useRBAC();
  const hasWorkbenchCreatePermission = hasPermission(
    roles,
    "workbench",
    "create"
  );
  const hasWorkbenchUpdatePermission = hasPermission(
    roles,
    "workbench",
    "update"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [generateConfirmOpen, setGenerateConfirmOpen] = useState(false);
  const { data: publishStatusResponse } = usePublishStatus(mlBuilderId || "");
  const isPublished = publishStatusResponse?.data?.is_published ?? false;

  // Fetch SKUs from API
  const {
    data: skusResponse,
    isLoading: isLoadingSKUs,
    error: skusError,
  } = useSKUs(mlBuilderId);
  // Extract SKUs from response - SKUs are in data.data array
  const skus = useMemo(() => {
    if (!skusResponse?.data?.skus_details) return [];
    // SKUs are now an array of objects with sku, item_number, and item_name
    return skusResponse.data.skus_details;
  }, [skusResponse]);

  const filteredSKUs = useMemo(() => {
    if (!searchQuery) return skus;
    const query = searchQuery.toLowerCase();
    return skus.filter((item) => {
      const skuMatch = item.sku.toLowerCase().includes(query);
      const itemNumberMatch = item.item_number?.toLowerCase().includes(query);
      return skuMatch || itemNumberMatch;
    });
  }, [skus, searchQuery]);

  // Auto-select first SKU when SKUs are loaded and no SKU is selected
  useEffect(() => {
    if (skus.length > 0 && !selectedSKU && !isLoadingSKUs) {
      onSKUSelect(skus[0].sku);
    }
  }, [skus, selectedSKU, isLoadingSKUs, onSKUSelect]);

  return (
    <div
      className={cn(
        "flex-shrink-0 bg-white dark:bg-background rounded-lg border border-gray-200 dark:border-gray-800 min-h-[78px] h-fit transition-all duration-300 ease-in-out relative",
        isCollapsed ? "w-0 bg-transparent border-none" : "w-[240px]"
      )}
    >
      {!isCollapsed && (
        <div className="p-4">
          <div className="space-y-4">
            {/* Demand Source Selector */}
            <DemandSourceSelector
              selectedSourceId={demandSource}
              onSourceChange={onDemandSourceChange}
              infoTag="demand-source"
            />

            {/* Version Selector - when viewing future/summary forecast */}
            <VersionSelector
              versions={versions}
              selectedVersion={selectedVersion}
              onVersionChange={onVersionChange}
              label="Forecast version"
              infoTag="forecast-version"
            />

            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search SKUs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-7"
              />
            </div>

            {/* SKU List */}
            <div>
              <div className="flex flex-row items-center justify-between gap-0.5">
                <div className="flex items-center gap-1">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    SKU List
                  </h3>
                </div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-700">
                  Item number
                </span>
              </div>
              <div className="space-y-1 max-h-[400px] overflow-y-auto">
                {isLoadingSKUs ? (
                  <div className="space-y-2">
                    {/* Loading skeleton items */}
                    {[...Array(8)].map((_, index) => (
                      <div key={index} className="w-full px-3 py-2 rounded-md">
                        <Skeleton className="h-8 w-full" />
                      </div>
                    ))}
                    {/* Loading indicator */}
                    <div className="flex items-center justify-center gap-2 pt-2">
                      <Loader size={16} strokeWidth={5} />
                      <span className="text-xs text-gray-500 dark:text-gray-400 animate-pulse">
                        Loading SKUs...
                      </span>
                    </div>
                  </div>
                ) : skusError ? (
                  <p className="text-sm text-red-500 dark:text-red-400 py-2">
                    Error loading SKUs
                  </p>
                ) : !mlBuilderId ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
                    Select a demand source
                  </p>
                ) : filteredSKUs.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
                    {searchQuery ? "No SKUs found" : "No SKUs available"}
                  </p>
                ) : (
                  filteredSKUs.map((item) => (
                    <Tooltip
                      key={item.sku}
                      message={item.item_name || item.sku}
                      render={!!item.item_name}
                      side="right"
                    >
                      <button
                        onClick={() => onSKUSelect(item.sku)}
                        className={cn(
                          "w-full text-left px-2 py-2 rounded-md text-sm transition-all duration-200",
                          selectedSKU === item.sku
                            ? "bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-100 font-medium shadow-sm"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                        )}
                      >
                        <div className="flex flex-row items-center justify-between gap-0.5">
                          <span>{item.sku}</span>
                          <span className="text-sm ">
                            {item.item_number ?? "-"}
                          </span>
                        </div>
                      </button>
                    </Tooltip>
                  ))
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-4 border-t border-gray-200 dark:border-gray-800">
              {onGenerateForecast &&
                (hasWorkbenchCreatePermission ||
                  hasWorkbenchUpdatePermission) && (
                  <>
                    <Button
                      onClick={() => setGenerateConfirmOpen(true)}
                      className="w-full"
                      variant="outline"
                      disabled={
                        isGenerating ||
                        !mlBuilderId ||
                        !hasFutureForecastData ||
                        isPublished
                      }
                    >
                      <Play className={cn("h-4 w-4")} />
                      {isGenerating ? "Generating..." : "Generate Forecast"}
                    </Button>
                    <Dialog
                      open={generateConfirmOpen}
                      onOpenChange={setGenerateConfirmOpen}
                    >
                      <DialogContent size="sm" hasClose>
                        <DialogHeader>
                          <DialogTitle>Generate forecast</DialogTitle>
                        </DialogHeader>
                        <p className="text-sm text-muted-foreground">
                          This will replace any manual changes made in table and generate a new forecast for the selected
                          SKU. Do you want to continue?
                        </p>
                        <DialogFooter>
                          <Button
                            variant="outline"
                            onClick={() => setGenerateConfirmOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={() => {
                              onGenerateForecast();
                              setGenerateConfirmOpen(false);
                            }}
                            disabled={isGenerating}
                          >
                            {isGenerating ? "Generating..." : "Generate"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </>
                )}
              {(hasWorkbenchUpdatePermission ||
                hasWorkbenchCreatePermission) && (
                <Button
                  disabled={isGenerating || !mlBuilderId || isPublished}
                  onClick={onSaveAll}
                  className="w-full"
                >
                  <Save className="h-4 w-4 " />
                  Save
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
