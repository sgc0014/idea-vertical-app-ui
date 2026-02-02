import React, { useState } from "react";
import {
  Search,
  Package,
  Weight,
  Droplets,
  Flame,
  BadgeCheck,
  Boxes,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSuggestPO } from "@workspace/ui/hooks/data-fetching/useSuggestPO";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { Button } from "@workspace/ui/components/button";
import { InfoIcon } from "../info-icon";
import { useTranslation } from "react-i18next";

export interface POAssignmentConfig {
  title?: string;
  infoTag?: string;
  placeholder?: string;
  brand_name: string;
  end_customer_name: string;
  searchResults?: Array<{
    po_end_date: string;
    po_start_date: string;
    lot_number: string;
    variant_code: string;
    total_weight: number;
    location: string;
    grade: string;
    ready_date: string;
    status: string;
    species: string;
    lot_wise_weight?: Record<string, number>;
  }>;
  onSearch?: (query: string) => void;
  loading?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export interface POAssignmentProps {
  config: POAssignmentConfig;
  className?: string;
  style?: React.CSSProperties;
}

export const POAssignment: React.FC<POAssignmentProps> = ({
  config,
  className,
  style,
}) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(
    config.searchResults || []
  );
  const [hasSearched, setHasSearched] = useState(false);
  const [stage, setStage] = useState("");
  const [brandName, setBrandName] = useState("");
  const [endCustomerName, setEndCustomerName] = useState("");
  const [suggestedPO, setSuggestedPO] = useState(false);
  const {
    searchPO,
    isLoading: isSearching,
    error: searchError,
  } = useSuggestPO();

  // Skeleton loading component
  const SkeletonLoader = () => (
    <div className="space-y-2">
      {[...Array(3)].map((_, index) => (
        <div
          key={index}
          className="p-3 border border-border rounded-md bg-background-second animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <div className="h-4 bg-muted rounded w-32"></div>
                <div className="h-5 bg-muted rounded-full w-16"></div>
              </div>
              <div className="space-y-1">
                <div className="h-3 bg-muted rounded w-24"></div>
                <div className="h-3 bg-muted rounded w-20"></div>
                <div className="h-3 bg-muted rounded w-28"></div>
              </div>
            </div>
            <div className="h-6 bg-muted rounded w-16"></div>
          </div>
        </div>
      ))}
    </div>
  );

  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setHasSearched(true);

    try {
      // Call the API to search for PO numbers
      const response = await searchPO({ query });

      if (response.success && response.data && response.data.data) {
        setSearchResults(response.data.data);
        setStage(response.data.stage);
        setBrandName(response.data.brand_name);
        setEndCustomerName(response.data.end_customer_name);
        setSuggestedPO(response.data.suggested);
      } else {
        // If API fails, show empty results
        setSearchResults([]);
      }

      // Call the onSearch callback if provided
      if (config.onSearch) {
        config.onSearch(query);
      }
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
  };

  const handleSearchClick = () => {
    handleSearch(searchQuery);
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case "CLOSED":
        return "bg-green-100 text-green-800 border-green-200";
      case "ASSIGNED":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "OPEN":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStageMeta = (stageName: string) => {
    const normalizedStage = stageName?.toLowerCase();

    switch (normalizedStage) {
      case "cooking":
        return {
          label: "Cooking",
          icon: Flame,
          accent: "bg-orange-50 border-orange-200 text-orange-700",
        };
      case "soaking":
        return {
          label: "Soaking",
          icon: Droplets,
          accent: "bg-sky-50 border-sky-200 text-sky-700",
        };
      case "grading":
        return {
          label: "Grading",
          icon: BadgeCheck,
          accent: "bg-emerald-50 border-emerald-200 text-emerald-700",
        };
      case "packing":
        return {
          label: "Packing",
          icon: Boxes,
          accent: "bg-indigo-50 border-indigo-200 text-indigo-700",
        };
      default:
        return {
          label: stageName || "No stage selected",
          icon: Package,
          accent: "bg-muted/50 border-border text-foreground",
        };
    }
  };

  const stageMeta = getStageMeta(stage);
  const StageIcon = stageMeta.icon;
  const suggestionCopy = suggestedPO
    ? `${t('Suggested')} ${t('from')} ${stageMeta.label}`
    : `${t('PO')} ${t('present')} ${t('in')} ${stageMeta.label}`;
  // Calculate dynamic height based on search results
  const getContainerHeight = () => {
    const baseHeight = 120; // Base height for input and title
    const resultHeight = 80; // Height per result item
    const maxHeight = 400; // Maximum height
    const minHeight = 120; // Minimum height

    const calculatedHeight = baseHeight + searchResults.length * resultHeight;
    return Math.min(Math.max(calculatedHeight, minHeight), maxHeight);
  };

  return (
    <div
      className={cn(
        "w-full h-full flex flex-col bg-background-second rounded-lg border border-border p-4",
        className
      )}
      style={{
        minHeight: `${getContainerHeight()}px`,
        ...style,
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Package className="w-5 h-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold text-text">
          {t(config.title || "Customer PO Assignment")}
        </h3>
        {config?.infoTag && <InfoIcon infoTag={config?.infoTag} />}
      </div>

      {/* Search Input */}
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder={
              t(config.placeholder ||"Enter Customer PO Number (e.g., PO-2024-001)" ) 
            }
            value={searchQuery}
            onChange={handleInputChange}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={handleSearchClick}
          disabled={isSearching}
          className="px-4 py-2 bg-primary text-white dark:text-black rounded-md hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
        >
          <Search className="w-4 h-4" />
          {isSearching ? t("Searching...") : t("Search")}
        </button>
      </div>

      {/* Search Results */}
      <div className="flex-1 overflow-y-auto">
        {isSearching ? (
          <SkeletonLoader />
        ) : searchError ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-red-500">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>{t("Search failed:")} {searchError}</p>
            </div>
          </div>
        ) : searchResults.length > 0 ? (
          <div className="space-y-3">
            {stage && (
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 rounded-lg border border-dashed border-border bg-background p-3">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-full border",
                      stageMeta.accent
                    )}
                  >
                    <StageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {t("Current Stage")}
                    </p>
                    <h4 className="text-base font-semibold text-foreground">
                      {stageMeta.label}
                    </h4>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
                    suggestedPO
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-border bg-muted/60 text-muted-foreground"
                  )}
                >
                  {suggestedPO ? (
                    <>
                      <Search className="h-3.5 w-3.5" />
                      {suggestionCopy}
                    </>
                  ) : (
                    suggestionCopy
                  )}
                </span>
              </div>
            )}
            {searchResults.map((result) => (
              <div
                key={result.lot_number}
                className="p-4 border border-border rounded-lg bg-background hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h4 className="font-semibold text-foreground text-base">
                        {result.lot_number}
                      </h4>
                      <span
                        className={cn(
                          "px-2 py-1 text-xs font-medium rounded-full",
                          getStatusColor(result.status)
                        )}
                      >
                        {t(result.status)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-muted-foreground">{t("Species:")}</span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.species}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("Grade:")}</span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.grade}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t(stageMeta?.label ?? "")} {t("Weight:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.total_weight} kg
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-foreground">{t("Location:")}</span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.location}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t("Last Updated Date:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.ready_date}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t("Variant:")}</span>
                        <span className="ml-2 font-medium text-foreground">
                          {result.variant_code}
                        </span>
                      </div>

                      <div>
                        <span className="text-muted-foreground">
                          {t("Brand Name:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {brandName || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t("End Customer:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {endCustomerName || "-"}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t("PO Start Date:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {result?.po_start_date}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">
                          {t("PO End Date:")}
                        </span>
                        <span className="ml-2 font-medium text-foreground">
                          {result?.po_end_date}
                        </span>
                      </div>
                    </div>
                  </div>
                  {result.lot_wise_weight &&
                    Object.keys(result.lot_wise_weight).length > 0 && (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="secondary"
                            className="bg-primary/10 text-primary hover:bg-primary/20 "
                            size="sm"
                          >
                            <Weight className="w-4 h-4" />
                            {t("Lot Weights")}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-96 max-h-96 overflow-y-auto">
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm text-foreground mb-3">
                              {t("Lot-wise Weight Distribution")}
                            </h4>
                            <div className="border border-border rounded-md overflow-hidden">
                              <table className="w-full text-sm">
                                <thead className="bg-muted/50">
                                  <tr>
                                    <th className="text-left px-3 py-2 font-medium text-foreground">
                                      {t("Lot Number")}
                                    </th>
                                    <th className="text-right px-3 py-2 font-medium text-foreground">
                                      {t("Weight (kg)")}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                  {Object.entries(result.lot_wise_weight).map(
                                    ([lot, weight], index) => (
                                      <tr
                                        key={`${lot}-${index}`}
                                        className="hover:bg-muted/30 transition-colors"
                                      >
                                        <td className="px-3 py-2 text-foreground">
                                          {lot}
                                        </td>
                                        <td className="px-3 py-2 text-right font-medium text-foreground">
                                          {weight
                                            ? weight.toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                              })
                                            : "-"}
                                        </td>
                                      </tr>
                                    )
                                  )}
                                </tbody>
                                <tfoot className="bg-muted/50 border-t-2 border-border">
                                  <tr>
                                    <td className="px-3 py-2 font-semibold text-foreground">
                                      {t("Total")}
                                    </td>
                                    <td className="px-3 py-2 text-right font-semibold text-foreground">
                                      {Object.values(result.lot_wise_weight)
                                        .reduce((sum, w) => sum + w, 0)
                                        .toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        })}
                                    </td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    )}
                </div>
              </div>
            ))}
          </div>
        ) : hasSearched && searchResults.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>{`${t("No lots found matching")} "${searchQuery}"`}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="text-center text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>{`${t("Enter a PO number to search")}`}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default POAssignment;
