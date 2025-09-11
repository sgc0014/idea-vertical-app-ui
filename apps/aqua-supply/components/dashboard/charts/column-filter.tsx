import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, Filter, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColumnFilterConfig {
  key: string;
  title: string;
  type?:
    | "text"
    | "number"
    | "percentage"
    | "status"
    | "badge"
    | "date"
    | "rank";
  filterable?: boolean;
  filterOptions?: Array<{ label: string; value: string | number }>;
  filterQuery?: {
    source: "cube" | "api" | "static";
    cubeQuery?: {
      measures: string[];
      dimensions: string[];
      filters: Array<{
        member: string;
        operator: string;
        values?: string[];
      }>;
      timeDimensions: Array<{
        dimension: string;
        dateRange?: [string, string];
        granularity?: string;
      }>;
      order?: Record<string, "asc" | "desc">;
      limit?: number;
      dataElement?: string;
    };
    apiEndpoint?: string;
    staticData?: Array<{ label: string; value: string | number }>;
  };
  multiSelect?: boolean;
}

export interface ColumnFilterProps {
  column: ColumnFilterConfig;
  currentValue?: string | number | Array<string | number>;
  onFilterChange: (
    columnKey: string,
    value: string | number | Array<string | number> | null
  ) => void;
  onLoadMoreFilterOptions?: (
    columnKey: string,
    page: number,
    limit: number,
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string | number }>;
    hasMore: boolean;
    total?: number;
  }>;
  onFilterOptionsUpdate?: (
    columnKey: string,
    options: Array<{ label: string; value: string | number }>
  ) => void;
  loading?: boolean;
  className?: string;
}

export const ColumnFilter: React.FC<ColumnFilterProps> = ({
  column,
  currentValue,
  onFilterChange,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<
    Array<{ label: string; value: string | number }>
  >(column.filterOptions || []);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    hasMore: true,
    loading: false,
    total: undefined as number | undefined,
  });

  // State for multi-select temporary values
  const [tempSelectedValues, setTempSelectedValues] = useState<
    Array<string | number>
  >([]);

  const filterRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<"left" | "right">(
    "left"
  );

  // Initialize currentValue as array if multiSelect is enabled
  const normalizedCurrentValue =
    column.multiSelect && !Array.isArray(currentValue)
      ? currentValue
        ? [currentValue]
        : []
      : currentValue;

  // Load initial filter options when dropdown opens
  useEffect(
    () => {
      if (
        isOpen &&
        filterOptions.length === 0 &&
        column.filterQuery &&
        onLoadMoreFilterOptions
      ) {
        loadFilterOptions(true);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOpen, filterOptions.length, column.filterQuery, onLoadMoreFilterOptions]
  );

  // Initialize tempSelectedValues when dropdown opens for multi-select
  useEffect(() => {
    if (isOpen && column.multiSelect) {
      setTempSelectedValues(
        Array.isArray(currentValue)
          ? currentValue
          : currentValue
            ? [currentValue]
            : []
      );
    }
  }, [isOpen, column.multiSelect, currentValue]);

  // Calculate dropdown position when opening
  useEffect(() => {
    if (isOpen && filterRef.current) {
      const rect = filterRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const dropdownWidth = 300; // max-w-[300px]

      // If the dropdown would extend beyond the right edge, position it to the right
      if (rect.left + dropdownWidth > viewportWidth - 20) {
        // 20px margin
        setDropdownPosition("right");
      } else {
        setDropdownPosition("left");
      }
    }
  }, [isOpen]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        filterRef.current &&
        !filterRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const loadFilterOptionsWithSearch = React.useCallback(
    async (searchValue: string, resetPagination: boolean = false) => {
      console.log("ColumnFilter loadFilterOptionsWithSearch called with:", {
        searchValue,
        resetPagination,
        hasOnLoadMore: !!onLoadMoreFilterOptions,
        hasFilterQuery: !!column.filterQuery,
      });

      if (!onLoadMoreFilterOptions || !column.filterQuery) {
        console.log(
          "ColumnFilter loadFilterOptionsWithSearch returning early - missing dependencies"
        );
        return;
      }

      if (resetPagination) {
        setPagination((prev) => ({
          ...prev,
          page: 1,
          hasMore: true,
          loading: false,
        }));
      } else if (!pagination.hasMore || pagination.loading) return;

      console.log("ColumnFilter loadFilterOptionsWithSearch making API call");
      setPagination((prev) => ({ ...prev, loading: true }));
      setIsLoading(true);

      try {
        const limit = 50;
        const result = await onLoadMoreFilterOptions(
          column.key,
          resetPagination ? 1 : pagination.page,
          limit,
          searchValue
        );

        // Use functional update to avoid dependency on filterOptions
        setFilterOptions((prevOptions) => {
          let newOptions: Array<{ label: string; value: string | number }>;
          if (resetPagination) {
            newOptions = result.options;
          } else {
            newOptions = [...prevOptions, ...result.options];
          }

          // Remove duplicates based on value
          const uniqueOptions = newOptions.filter(
            (option, index, self) =>
              index === self.findIndex((o) => o.value === option.value)
          );

          // Update parent component with the new options
          if (onFilterOptionsUpdate) {
            onFilterOptionsUpdate(column.key, uniqueOptions);
          }

          return uniqueOptions;
        });

        setPagination((prev) => ({
          ...prev,
          page: resetPagination ? 1 : prev.page + 1,
          hasMore: result.hasMore,
          loading: false,
          total: result.total,
        }));
      } catch (error) {
        console.error(
          `Failed to load filter options for ${column.key}:`,
          error
        );
        setPagination((prev) => ({ ...prev, loading: false }));
      } finally {
        setIsLoading(false);
      }
    },
    [
      column.key,
      column.filterQuery,
      onLoadMoreFilterOptions,
      onFilterOptionsUpdate,
      pagination.page,
      pagination.hasMore,
      pagination.loading,
    ]
  );

  const loadFilterOptions = React.useCallback(
    async (resetPagination: boolean = false) => {
      // Use the new function with current search term
      await loadFilterOptionsWithSearch(searchTerm, resetPagination);
    },
    [loadFilterOptionsWithSearch, searchTerm]
  );

  const handleSearch = (searchValue: string) => {
    console.log("ColumnFilter handleSearch called with:", searchValue);
    setSearchTerm(searchValue);

    // Clear any existing timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Trigger API call immediately for each keystroke
    loadFilterOptionsWithSearch(searchValue, true);
  };

  const handleFilterSelect = (value: string | number) => {
    if (column.multiSelect) {
      // Multi-select mode: toggle the value in tempSelectedValues
      const newValues = tempSelectedValues.includes(value)
        ? tempSelectedValues.filter((v) => v !== value)
        : [...tempSelectedValues, value];

      // For multi-select, update tempSelectedValues but don't close dropdown
      setTempSelectedValues(newValues);
    } else {
      // Single-select mode: replace the value and close dropdown
      onFilterChange(column.key, value);
      setIsOpen(false);
    }
  };

  const handleApplyFilter = () => {
    if (column.multiSelect) {
      onFilterChange(
        column.key,
        tempSelectedValues.length > 0 ? tempSelectedValues : null
      );
      setIsOpen(false);
    }
  };

  const handleSelectAll = () => {
    if (column.multiSelect) {
      const allValues = filterOptions.map((option) => option.value);
      setTempSelectedValues(allValues);
    }
  };

  const handleClearAll = () => {
    if (column.multiSelect) {
      setTempSelectedValues([]);
      // Immediately apply cleared selection without requiring Apply
      onFilterChange(column.key, null);
      // Close the filter panel after clearing all selections
      setIsOpen(false);
    } else {
      // For single-select, clear the filter and close the dropdown
      onFilterChange(column.key, null);
      setIsOpen(false);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    const { scrollTop, scrollHeight, clientHeight } = target;

    // Load more when user scrolls to 80% of the dropdown
    if (scrollTop + clientHeight >= scrollHeight * 0.8) {
      loadFilterOptions(false);
    }
  };

  if (!column.filterable) {
    return null;
  }

  const hasActiveFilter = column.multiSelect
    ? tempSelectedValues.length > 0
    : normalizedCurrentValue !== undefined &&
      normalizedCurrentValue !== null &&
      normalizedCurrentValue !== "";

  return (
    <div className={cn("relative", className)} ref={filterRef}>
      {/* Filter Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors",
          hasActiveFilter
            ? "bg-blue-100 dark:bg-background-second text-blue-700 dark:text-blue-500 border border-blue-300"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
        title={`Filter ${column.title}`}
      >
        <Filter className="w-3 h-3" />
        {hasActiveFilter && (
          <span className="text-xs font-medium">
            {column.multiSelect
              ? `${tempSelectedValues.length} selected`
              : typeof normalizedCurrentValue === "string" &&
                  normalizedCurrentValue.length > 10
                ? `${normalizedCurrentValue.substring(0, 10)}...`
                : normalizedCurrentValue}
          </span>
        )}
        <ChevronDown
          className={cn("w-3 h-3 transition-transform", isOpen && "rotate-180")}
        />
      </button>

      {/* Filter Dropdown */}
      {isOpen && (
        <div
          className={cn(
            "absolute top-full mt-1 z-[99999] bg-background border border-border rounded-lg shadow-lg min-w-[200px] max-w-[300px] max-h-72 overflow-hidden",
            dropdownPosition === "right" ? "right-0" : "left-0"
          )}
        >
          {/* Header */}
          <div className="p-3 border-b border-border bg-muted/30">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-text truncate">
                Filter {column.title}
              </h4>
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder={`Search ${column.title.toLowerCase()}...`}
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full px-2 py-1 text-xs border border-border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              {searchTerm && (
                <button
                  onClick={() => handleSearch("")}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Filter Options */}
          <div className="max-h-40 overflow-y-auto" onScroll={handleScroll}>
            {isLoading && filterOptions.length === 0 ? (
              <div className="flex items-center justify-center p-3 text-xs text-muted-foreground">
                <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                Loading...
              </div>
            ) : filterOptions.length > 0 ? (
              <>
                {/* Multi-select controls */}
                {column.multiSelect && filterOptions.length > 1 && (
                  <div className="px-3 py-2 border-b border-border bg-muted/20">
                    <div className="flex items-center justify-between">
                      <button
                        onClick={handleSelectAll}
                        className="text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                      >
                        Select All
                      </button>
                      <button
                        onClick={handleClearAll}
                        className="text-xs text-gray-600 hover:text-gray-700 hover:bg-gray-50 px-2 py-1 rounded transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                )}

                {/* Clear All button for single-select when there's an active filter */}
                {!column.multiSelect && hasActiveFilter && (
                  <div className="px-3 py-2 border-b border-border bg-muted/20">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={handleClearAll}
                        className="text-xs text-gray-600 hover:text-gray-700 hover:bg-gray-50 px-2 py-1 rounded transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                )}

                {filterOptions.map((option, index) => {
                  const isSelected = column.multiSelect
                    ? tempSelectedValues.includes(option.value)
                    : normalizedCurrentValue === option.value;

                  return (
                    <button
                      key={`${column.key}-${option.value}-${index}`}
                      onClick={() => handleFilterSelect(option.value)}
                      className={cn(
                        "w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors flex items-center gap-2",
                        isSelected && "bg-background text-blue-700 font-medium"
                      )}
                    >
                      <div
                        className={cn(
                          "w-3 h-3 border rounded flex-shrink-0",
                          isSelected
                            ? "bg-blue-600 border-blue-600"
                            : "border-gray-300"
                        )}
                      >
                        {isSelected && (
                          <svg
                            className="w-3 h-3 text-white"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                      {option.label}
                    </button>
                  );
                })}

                {/* Loading indicator for pagination */}
                {pagination.loading && (
                  <div className="flex items-center justify-center px-3 py-2 text-xs text-muted-foreground">
                    <div className="w-3 h-3 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                    Loading more...
                  </div>
                )}
              </>
            ) : (
              <div className="px-3 py-2 text-xs text-muted-foreground">
                No options available
              </div>
            )}
          </div>

          {/* Footer - Always visible for multi-select */}
          {column.multiSelect && (
            <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <span>
                  {pagination.total && pagination.total > 0
                    ? `Showing ${filterOptions.length} of ${pagination.total} options`
                    : `${filterOptions.length} options available`}
                </span>
                <button
                  onClick={handleApplyFilter}
                  className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {/* Footer for single-select */}
          {!column.multiSelect && pagination.total && pagination.total > 0 && (
            <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border bg-muted/20">
              <span>
                Showing {filterOptions.length} of {pagination.total} options
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ColumnFilter;
