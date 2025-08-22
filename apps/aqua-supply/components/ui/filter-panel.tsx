import React, { useState, useEffect, useRef } from "react";
import { ChevronRight, ChevronDown, X } from "lucide-react";

// Filter configuration interface
export interface FilterConfig {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  options?: Array<{ label: string; value: string }>;
  // Filter dependency configuration
  dependsOn?: {
    filterLabel: string; // The filter this filter depends on
    applyAsFilter?: boolean; // Whether to apply the dependent filter value as a filter in this filter's query
  };
  data?: Array<{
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
    staticData?: Array<{ label: string; value: string }>;
  }>;
}

// Filter panel props interface
export interface FilterPanelProps {
  filters: FilterConfig[];
  filterOptions?: Record<string, Array<{ label: string; value: string }>>;
  filterValues: Record<string, string>;
  onFilterChange: (filterLabel: string, newValue: string) => void;
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>
  ) => void;
  loading?: boolean;
  // Individual filter loading states
  filterLoadingStates?: Record<string, boolean>;
  maxFilters?: number;
  className?: string;
  style?: React.CSSProperties;
}

// Filter skeleton component
const FilterSkeleton: React.FC = () => {
  return (
    <div className="flex items-center gap-2">
      <div className="h-4 w-20 bg-muted rounded" />
      <div className="h-8 w-32 bg-muted rounded-lg" />
    </div>
  );
};

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  filterOptions = {},
  filterValues,
  onFilterChange,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
  loading = false,
  filterLoadingStates = {},
  maxFilters = 3,
  className = "",
  style,
}) => {
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>(
    {}
  );

  // Lazy loading state for filter options
  const [filterPagination, setFilterPagination] = useState<
    Record<
      string,
      {
        page: number;
        hasMore: boolean;
        loading: boolean;
        total?: number;
      }
    >
  >({});

  // Search state for filters
  const [filterSearchTerms, setFilterSearchTerms] = useState<
    Record<string, string>
  >({});

  // Search loading state
  const [filterSearchLoading, setFilterSearchLoading] = useState<
    Record<string, boolean>
  >({});

  const filterRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const toggleDropdown = (filterLabel: string) => {
    // Check if filter is disabled due to dependency
    const filter = filters.find((f) => f.label === filterLabel);
    if (filter?.dependsOn && !filterValues[filter.dependsOn.filterLabel]) {
      return; // Don't allow opening disabled filters
    }

    const isOpening = !openDropdowns[filterLabel];

    if (isOpening) {
      // Initialize pagination when opening dropdown
      initializeFilterPagination(filterLabel);

      // If there are no filter options or search term exists, reset to initial state
      const currentOptions = filterOptions[filterLabel] || [];
      const currentSearchTerm = filterSearchTerms[filterLabel] || "";

      if (currentOptions.length === 0 || currentSearchTerm.trim()) {
        // Clear search term and load initial options
        setFilterSearchTerms((prev) => ({
          ...prev,
          [filterLabel]: "",
        }));
        setFilterSearchLoading((prev) => ({
          ...prev,
          [filterLabel]: false,
        }));
        // Load initial options
        loadMoreFilterOptions(filterLabel, true);
      }
    }

    setOpenDropdowns((prev) => ({
      ...prev,
      [filterLabel]: !prev[filterLabel],
    }));
  };

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    // Call the onChange callback if provided
    const filter = filters.find((f) => f.label === filterLabel);
    if (filter?.onChange) {
      filter.onChange(newValue);
    }

    // Call the onFilterChange callback from the parent
    onFilterChange(filterLabel, newValue);

    // Close dropdown after selection
    setOpenDropdowns((prev) => ({
      ...prev,
      [filterLabel]: false,
    }));
  };

  // Initialize pagination for a filter when dropdown opens
  const initializeFilterPagination = (filterLabel: string) => {
    if (!filterPagination[filterLabel]) {
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          page: 1,
          hasMore: true,
          loading: false,
          total: undefined,
        },
      }));
    }
  };

  // Load more filter options for lazy loading
  const loadMoreFilterOptions = async (
    filterLabel: string,
    resetPagination: boolean = false
  ) => {
    if (!onLoadMoreFilterOptions) return;

    const currentPagination = filterPagination[filterLabel];
    if (!currentPagination || currentPagination.loading) return;

    if (resetPagination) {
      // Reset pagination for new search
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          page: 1,
          hasMore: true,
          loading: false,
          total: undefined,
        },
      }));
    } else if (!currentPagination.hasMore) return;

    setFilterPagination((prev) => ({
      ...prev,
      [filterLabel]: { ...prev[filterLabel], loading: true },
    }));

    try {
      const limit = 50; // Default page size
      const searchTerm = filterSearchTerms[filterLabel] || "";
      const result = await onLoadMoreFilterOptions(
        filterLabel,
        resetPagination ? 1 : currentPagination.page,
        limit,
        searchTerm
      );

      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          ...prev[filterLabel],
          page: resetPagination ? 1 : currentPagination.page + 1,
          hasMore: result.hasMore,
          loading: false,
          total: result.total,
        },
      }));

      // Update filter options with new data
      let newOptions: Array<{ label: string; value: string }>;

      if (resetPagination) {
        // For search, replace all options with new results
        newOptions = result.options;
      } else {
        // For pagination, append new options to existing ones
        const currentOptions = filterOptions[filterLabel] || [];
        newOptions = [...currentOptions, ...result.options];
      }

      // Remove duplicates based on value
      const uniqueOptions = newOptions.filter(
        (option, index, self) =>
          index === self.findIndex((o) => o.value === option.value)
      );

      // Clear search loading state
      setFilterSearchLoading((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));

      // Call the parent component to update filter options
      if (onFilterOptionsUpdate) {
        onFilterOptionsUpdate(filterLabel, uniqueOptions);
      }
    } catch (error) {
      console.error(`Failed to load filter options for ${filterLabel}:`, error);
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: { ...prev[filterLabel], loading: false },
      }));

      // Clear search loading state on error
      setFilterSearchLoading((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));
    }
  };

  // Handle scroll in filter dropdown for lazy loading
  const handleFilterDropdownScroll = (
    filterLabel: string,
    event: React.UIEvent<HTMLDivElement>
  ) => {
    const target = event.target as HTMLDivElement;
    const { scrollTop, scrollHeight, clientHeight } = target;

    // Load more when user scrolls to 80% of the dropdown
    if (scrollTop + clientHeight >= scrollHeight * 0.8) {
      loadMoreFilterOptions(filterLabel);
    }
  };

  // Debounced search handler
  const debouncedSearchRef = useRef<Record<string, NodeJS.Timeout>>({});

  const handleFilterSearch = (filterLabel: string, searchTerm: string) => {
    setFilterSearchTerms((prev) => ({
      ...prev,
      [filterLabel]: searchTerm,
    }));

    // Clear existing timeout
    if (debouncedSearchRef.current[filterLabel]) {
      clearTimeout(debouncedSearchRef.current[filterLabel]);
    }

    // If search term is empty, reset to initial options immediately
    if (!searchTerm.trim()) {
      setFilterSearchLoading((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));
      // Load initial options without search immediately (no debounce for clearing)
      loadMoreFilterOptions(filterLabel, true);
      return;
    }

    // Set search loading state
    setFilterSearchLoading((prev) => ({
      ...prev,
      [filterLabel]: true,
    }));

    // Debounce search to avoid too many API calls
    debouncedSearchRef.current[filterLabel] = setTimeout(() => {
      loadMoreFilterOptions(filterLabel, true);
    }, 300);
  };

  // Prevent body scroll when dropdown is open
  useEffect(() => {
    const isAnyDropdownOpen = Object.values(openDropdowns).some(Boolean);

    if (isAnyDropdownOpen) {
      // Prevent body scroll
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";

      return () => {
        // Restore body scroll when dropdown closes
        document.body.style.overflow = originalStyle;
      };
    }
  }, [openDropdowns]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      let shouldClose = true;

      Object.values(filterRefs.current).forEach((ref) => {
        if (ref && ref.contains(target)) {
          shouldClose = false;
        }
      });

      if (shouldClose) {
        setOpenDropdowns({});
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cleanup debounced search timeouts
  useEffect(() => {
    const currentTimeouts = debouncedSearchRef.current;
    return () => {
      Object.values(currentTimeouts).forEach((timeout) => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, []);

  if (!filters || filters.length === 0) {
    return null;
  }

  return (
    <div
      className={`flex items-center gap-4 max-w-full overflow-hidden ${className}`}
      style={style}
    >
      {loading
        ? Array.from({
            length: Math.min(maxFilters, filters.length),
          }).map((_, i) => <FilterSkeleton key={i} />)
        : filters.slice(0, maxFilters).map((filter, index) => {
            // Check if this filter is loading
            const isFilterLoading = filterLoadingStates[filter.label];
            const isDisabled =
              filter.dependsOn && !filterValues[filter.dependsOn.filterLabel];

            return (
              <div
                key={index}
                className="flex items-center gap-2 min-w-0 flex-shrink-0"
              >
                <span
                  className={`text-sm flex-shrink-0 ${isDisabled ? "text-muted-foreground/60" : "text-muted-foreground"}`}
                >
                  {filter.label}:
                </span>
                <div
                  className="relative overflow-visible min-w-0 flex-shrink-0"
                  ref={(el) => {
                    filterRefs.current[filter.label] = el;
                  }}
                >
                  {/* Show skeleton loader if filter is loading */}
                  {isFilterLoading ? (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg min-w-[120px] max-w-[200px]">
                      <div className="h-4 w-20 bg-muted/60 rounded animate-pulse flex-shrink-0" />
                      <div className="w-4 h-4 bg-muted/60 rounded animate-pulse flex-shrink-0" />
                    </div>
                  ) : (
                    <button
                      onClick={() => toggleDropdown(filter.label)}
                      disabled={isDisabled}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm min-w-[120px] max-w-[200px] justify-between transition-colors ${
                        isDisabled
                          ? "bg-muted/50 text-muted-foreground cursor-not-allowed"
                          : "bg-muted text-text cursor-pointer hover:bg-muted/80"
                      }`}
                    >
                      <span className="truncate min-w-0 flex-1">
                        {isDisabled
                          ? "Select Customer PO first"
                          : filterValues[filter.label] || filter.value}
                      </span>
                      <div className="flex items-center gap-1">
                        {/* Clear icon when there's a selected value */}
                        {(filterValues[filter.label] || filter.value) &&
                          !filter.dependsOn?.filterLabel && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                // Clear this specific filter - this will trigger the same logic as onFilterChange
                                // The empty string value will cause the component to re-run queries without this filter
                                onFilterChange(filter.label, "");
                              }}
                              className="p-0.5 hover:bg-muted/60 rounded transition-colors"
                              title="Clear filter (will refresh data without this filter)"
                            >
                              <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                            </button>
                          )}
                        {/* Clear icon for dependent filters - only show when parent filter is selected */}
                        {(filterValues[filter.label] || filter.value) &&
                          filter.dependsOn?.filterLabel &&
                          filterValues[filter.dependsOn.filterLabel] && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                // Clear this specific filter - this will trigger the same logic as onFilterChange
                                // The empty string value will cause the component to re-run queries without this filter
                                onFilterChange(filter.label, "");
                              }}
                              className="p-0.5 hover:bg-muted/60 rounded transition-colors"
                              title="Clear filter (will refresh data without this filter)"
                            >
                              <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                            </button>
                          )}
                        {openDropdowns[filter.label] ? (
                          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground rotate-90 flex-shrink-0" />
                        )}
                      </div>
                    </button>
                  )}

                  {/* Dropdown Menu */}
                  {openDropdowns[filter.label] && (
                    <div
                      className="fixed bg-background border border-border rounded-lg shadow-lg z-[9999] min-w-[200px] max-w-[300px] max-h-60 overflow-y-auto"
                      style={{
                        top:
                          (filterRefs.current[
                            filter.label
                          ]?.getBoundingClientRect()?.bottom ?? 0) + 4,
                        left: (() => {
                          const rect =
                            filterRefs.current[
                              filter.label
                            ]?.getBoundingClientRect();
                          if (!rect) return 0;

                          // Calculate available space on left and right
                          const viewportWidth = window.innerWidth;
                          const dropdownWidth = 300; // max-w-[300px]
                          const filterLeft = rect.left;
                          const filterWidth = rect.width;

                          // Try to center the dropdown on the filter button
                          let left =
                            filterLeft + filterWidth / 2 - dropdownWidth / 2;

                          // Ensure dropdown doesn't go off the left edge
                          if (left < 8) {
                            left = 8;
                          }

                          // Ensure dropdown doesn't go off the right edge
                          if (left + dropdownWidth > viewportWidth - 8) {
                            left = viewportWidth - dropdownWidth - 8;
                          }

                          return left;
                        })(),
                      }}
                      onScroll={(e) =>
                        handleFilterDropdownScroll(filter.label, e)
                      }
                    >
                      {/* Search Input */}
                      <div className="p-3 border-b border-border">
                        <div className="relative">
                          <input
                            type="text"
                            placeholder={`Search ${filter.label.toLowerCase()}...`}
                            value={filterSearchTerms[filter.label] || ""}
                            onChange={(e) =>
                              handleFilterSearch(filter.label, e.target.value)
                            }
                            className="w-full pr-8 px-2 py-1 text-sm border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          {filterSearchTerms[filter.label] && (
                            <button
                              onClick={() => {
                                // Clear search term and immediately trigger API
                                setFilterSearchTerms((prev) => ({
                                  ...prev,
                                  [filter.label]: "",
                                }));
                                setFilterSearchLoading((prev) => ({
                                  ...prev,
                                  [filter.label]: false,
                                }));

                                // Clear the current filter options first to show loading state
                                if (onFilterOptionsUpdate) {
                                  onFilterOptionsUpdate(filter.label, []);
                                }

                                // Directly call the API to load initial options with empty search
                                if (onLoadMoreFilterOptions) {
                                  onLoadMoreFilterOptions(
                                    filter.label,
                                    1,
                                    50,
                                    ""
                                  )
                                    .then((result) => {
                                      if (onFilterOptionsUpdate) {
                                        onFilterOptionsUpdate(
                                          filter.label,
                                          result.options
                                        );
                                      }
                                    })
                                    .catch((error) => {
                                      console.error(
                                        `Failed to load initial options for ${filter.label}:`,
                                        error
                                      );
                                    });
                                }
                              }}
                              className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                              type="button"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Debug: Show current filter options count */}
                      <div className="px-3 py-1 text-xs text-gray-500 border-b border-border">
                        {filterSearchLoading[filter.label] ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            Searching...
                          </div>
                        ) : (
                          <>
                            Showing {filterOptions[filter.label]?.length || 0}{" "}
                            options
                            {filterSearchTerms[filter.label] && (
                              <span>
                                {" "}
                                for &quot;
                                {filterSearchTerms[filter.label]}&quot;
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      {filterOptions[filter.label] &&
                      filterOptions[filter.label].length > 0 ? (
                        <>
                          {filterOptions[filter.label].map(
                            (option, optionIndex) => (
                              <button
                                key={`${filter.label}-${option.value}-${filterSearchTerms[filter.label] || "default"}-${optionIndex}`}
                                onClick={() =>
                                  handleFilterChange(filter.label, option.value)
                                }
                                className={`w-full text-left px-3 py-2 text-sm text-text hover:bg-muted transition-colors ${
                                  (filterValues[filter.label] ||
                                    filter.value) === option.value
                                    ? "bg-muted font-medium"
                                    : ""
                                }`}
                              >
                                {option.label}
                              </button>
                            )
                          )}

                          {/* Loading indicator for lazy loading */}
                          {filterPagination[filter.label]?.loading && (
                            <div className="flex items-center justify-center px-3 py-2 text-sm text-muted-foreground">
                              <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                              Loading more...
                            </div>
                          )}

                          {/* Load more button (alternative to scroll-based loading) */}
                          {filterPagination[filter.label]?.hasMore &&
                            !filterPagination[filter.label]?.loading && (
                              <button
                                onClick={() =>
                                  loadMoreFilterOptions(filter.label)
                                }
                                className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors border-t border-border"
                              >
                                Load more options...
                              </button>
                            )}

                          {/* Total count display */}
                          {filterPagination[filter.label]?.total && (
                            <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border">
                              Showing {filterOptions[filter.label].length} of{" "}
                              {filterPagination[filter.label].total} options
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="px-3 py-2 text-sm text-text">
                          No options available
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
    </div>
  );
};

export default FilterPanel;
