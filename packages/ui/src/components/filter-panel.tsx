import React, { useState, useEffect, useRef } from "react";
import { ChevronRight, ChevronDown, X, Filter, ChevronUp } from "lucide-react";
import { DateRangePicker } from "@workspace/ui/components/date-range-picker";
import { Button } from "@workspace/ui/components/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover";
import { BottomDrawerDialog } from "@workspace/ui/components/bottom-drawer-dialog";
import { isValid } from "date-fns";
import { useDocumentationPanel } from "../context/documentation-panel-context";
import { useTranslation } from "react-i18next";

// Filter configuration interface
export interface FilterConfig {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  type?: string;
  multiSelect?: boolean; // Allow selecting multiple values (stored as JSON array string)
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
      labelDimension?: string;
      valueDimension?: string;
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
  // When true, render dropdown with fixed positioning to avoid parent overflow clipping
  renderInPortal?: boolean;
  onLoadMoreFilterOptions?: (
    filterLabel: string,
    page: number,
    limit: number,
    searchTerm?: string,
  ) => Promise<{
    options: Array<{ label: string; value: string }>;
    hasMore: boolean;
    total?: number;
  }>;
  onFilterOptionsUpdate?: (
    filterLabel: string,
    options: Array<{ label: string; value: string }>,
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
  renderInPortal = false,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
  loading = false,
  filterLoadingStates = {},
  maxFilters = 4,
  className = "",
  style,
}) => {
  const { t } = useTranslation();
  const { isOpen } = useDocumentationPanel();
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>(
    {},
  );
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [pendingFilterValues, setPendingFilterValues] = useState<
    Record<string, string>
  >(() => ({ ...filterValues }));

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
  const dropdownRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [dropdownPositions, setDropdownPositions] = useState<
    Record<string, { top: number; left: number; width: number }>
  >({});
  const [dropdownPlacement, setDropdownPlacement] = useState<
    Record<string, { positionAbove: boolean; maxHeight: number }>
  >({});

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleResize = () => {
      const width = window.innerWidth;
      // Mobile: < 768px, Tablet: 768px - 1150px, Desktop: >= 1150px
      setIsMobile(width < 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen]);

  // Track if modal was just opened to sync only on open, not on every filterValues change
  const prevModalStateRef = useRef({
    isDialogOpen: false,
    isPopoverOpen: false,
  });

  // Sync pendingFilterValues when opening popover/dialog
  // Also sync when filterValues change while modal is open (for external updates)
  useEffect(() => {
    const wasDialogOpen = prevModalStateRef.current.isDialogOpen;
    const wasPopoverOpen = prevModalStateRef.current.isPopoverOpen;
    const isDialogOpening = isMobile && isDialogOpen && !wasDialogOpen;
    const isPopoverOpening = isPopoverOpen && !wasPopoverOpen;

    // Sync when modal opens
    if (isDialogOpening || isPopoverOpening) {
      setPendingFilterValues({ ...filterValues });
    }
    // Sync when filterValues change while modal is open (external updates)
    else if ((isMobile && isDialogOpen) || isPopoverOpen) {
      setPendingFilterValues({ ...filterValues });
    }

    // Update ref
    prevModalStateRef.current = {
      isDialogOpen: isMobile && isDialogOpen,
      isPopoverOpen: isPopoverOpen,
    };
  }, [filterValues, isMobile, isDialogOpen, isPopoverOpen]);

  useEffect(() => {
    if (!isPopoverOpen && !isDialogOpen) {
      setOpenDropdowns({});
      setDropdownPlacement({});
    }
  }, [isPopoverOpen, isDialogOpen]);

  // Auto-scroll to bring dropdowns into view when they open
  useEffect(() => {
    const isInsideModal = (isMobile && isDialogOpen) || isPopoverOpen;

    if (!isInsideModal) return;

    // Use setTimeout to ensure DOM is updated before calculating positions
    const timeoutId = setTimeout(() => {
      Object.keys(openDropdowns).forEach((filterLabel) => {
        if (!openDropdowns[filterLabel]) return;

        const dropdownEl = dropdownRefs.current[filterLabel];
        const filterEl = filterRefs.current[filterLabel];

        if (!dropdownEl || !filterEl) return;

        // Find the scrollable parent container
        let scrollableParent: HTMLElement | null = filterEl.parentElement;
        while (scrollableParent) {
          const style = window.getComputedStyle(scrollableParent);
          if (
            scrollableParent.scrollHeight > scrollableParent.clientHeight &&
            (style.overflowY === "auto" || style.overflowY === "scroll")
          ) {
            break;
          }
          scrollableParent = scrollableParent.parentElement;
        }

        if (!scrollableParent) return;

        // Calculate dropdown position relative to scrollable container
        const dropdownRect = dropdownEl.getBoundingClientRect();
        const containerRect = scrollableParent.getBoundingClientRect();

        // Check if dropdown is visible in viewport
        const dropdownBottom = dropdownRect.bottom;
        const containerBottom = containerRect.bottom;
        const dropdownTop = dropdownRect.top;
        const containerTop = containerRect.top;

        // If dropdown extends below container, scroll down
        if (dropdownBottom > containerBottom) {
          const scrollAmount = dropdownBottom - containerBottom + 20; // Add 20px padding
          scrollableParent.scrollTop += scrollAmount;
        }
        // If dropdown extends above container, scroll up
        else if (dropdownTop < containerTop) {
          const scrollAmount = containerTop - dropdownTop + 20; // Add 20px padding
          scrollableParent.scrollTop -= scrollAmount;
        }
      });
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [openDropdowns, isMobile, isDialogOpen, isPopoverOpen]);

  const getFilterValue = (filterLabel: string) => {
    const source =
      (isMobile && isDialogOpen) || isPopoverOpen
        ? pendingFilterValues
        : filterValues;
    return source[filterLabel];
  };

  // Normalize filter value to handle null, undefined, and whitespace
  const normalizeFilterValue = (value: string | null | undefined): string => {
    if (value === null || value === undefined) return "";
    return String(value).trim();
  };

  const applyFilterChange = (filterLabel: string, newValue: string) => {
    const normalizedValue = normalizeFilterValue(newValue);
    const filter = filters.find((f) => f.label === filterLabel);

    // Call filter's onChange if provided
    if (filter?.onChange) {
      filter.onChange(normalizedValue);
    }

    // Call parent's onFilterChange
    onFilterChange(filterLabel, normalizedValue);
  };

  const handleFilterSelect = (filterLabel: string, newValue: string) => {
    const normalizedValue = normalizeFilterValue(newValue);

    setPendingFilterValues((prev) => {
      const updated = {
        ...prev,
        [filterLabel]: normalizedValue,
      };

      // If clearing a filter, also clear dependent filters
      if (normalizedValue === "") {
        filters.forEach((filter) => {
          if (filter.dependsOn?.filterLabel === filterLabel) {
            updated[filter.label] = "";
          }
        });
      }

      return updated;
    });

    // Always apply filter change, even when clearing
    // This ensures the parent component gets notified and updates config.filters[].value
    if (!(isMobile && isDialogOpen) && !isPopoverOpen) {
      applyFilterChange(filterLabel, normalizedValue);

      // Also clear dependent filters immediately in desktop mode
      if (normalizedValue === "") {
        filters.forEach((filter) => {
          if (filter.dependsOn?.filterLabel === filterLabel) {
            applyFilterChange(filter.label, "");
          }
        });
      }
    }

    setOpenDropdowns((prev) => ({
      ...prev,
      [filterLabel]: false,
    }));
  };

  const handleConfirmFilters = () => {
    setIsPopoverOpen(false);
    setIsDialogOpen(false);
    setOpenDropdowns({});
    filters.forEach((filter) => {
      const pendingValue = pendingFilterValues[filter.label];
      const currentValue = filterValues[filter.label];
      const normalizedPending = normalizeFilterValue(pendingValue);
      const normalizedCurrent = normalizeFilterValue(currentValue);

      if (normalizedPending !== normalizedCurrent) {
        applyFilterChange(filter.label, normalizedPending);
      }
    });
  };

  const handleResetFilters = () => {
    // Clear all filters
    const clearedValues: Record<string, string> = {};
    filters.forEach((filter) => {
      clearedValues[filter.label] = "";
    });

    // Update pending values first
    setPendingFilterValues(clearedValues);

    // Apply cleared values - this triggers onFilterChange for each filter
    // Do this BEFORE closing modals to ensure changes are applied
    filters.forEach((filter) => {
      applyFilterChange(filter.label, "");
    });

    // Close modals after applying changes
    setIsPopoverOpen(false);
    setIsDialogOpen(false);
    setOpenDropdowns({});

    // Clear filter options and search terms
    if (onFilterOptionsUpdate) {
      filters.forEach((filter) => {
        onFilterOptionsUpdate(filter.label, []);
      });
    }
    setFilterSearchTerms({});
    setFilterPagination({});
  };

  const handleCancelFilters = () => {
    // Reset pending changes when modal closes without applying
    setPendingFilterValues({ ...filterValues });
    setOpenDropdowns({});
  };

  const toggleDropdown = (filterLabel: string) => {
    // Check if filter is disabled due to dependency
    const filter = filters.find((f) => f.label === filterLabel);
    if (filter?.dependsOn && !getFilterValue(filter.dependsOn.filterLabel)) {
      return; // Don't allow opening disabled filters
    }

    const isOpening = !openDropdowns[filterLabel];

    if (isOpening) {
      // Close all other open dropdowns when opening a new one
      setOpenDropdowns((prev) => {
        const updated: Record<string, boolean> = {};
        // Close all dropdowns first
        Object.keys(prev).forEach((key) => {
          updated[key] = false;
        });
        // Then open the current one
        updated[filterLabel] = true;
        return updated;
      });

      // Compute dropdown position when opening (for fixed positioning via portal)
      if (renderInPortal) {
        const el = filterRefs.current[filterLabel];
        if (el) {
          const rect = el.getBoundingClientRect();
          const scrollX = window.scrollX || window.pageXOffset;
          const scrollY = window.scrollY || window.pageYOffset;
          setDropdownPositions((prev) => ({
            ...prev,
            [filterLabel]: {
              top: rect.top + rect.height + scrollY + 4,
              left: rect.left + scrollX,
              width: Math.max(250, rect.width),
            },
          }));
        }
      }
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
        // Set loading state to show loading indicator
        setFilterSearchLoading((prev) => ({
          ...prev,
          [filterLabel]: true,
        }));
        // Load initial options with empty search term
        loadMoreFilterOptions(filterLabel, true, "");
      }
    } else {
      // Closing the dropdown - just toggle this one
      setOpenDropdowns((prev) => ({
        ...prev,
        [filterLabel]: false,
      }));
    }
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
    resetPagination: boolean = false,
    searchTermOverride?: string,
  ) => {
    if (!onLoadMoreFilterOptions) {
      setFilterPagination((prev) => ({
        ...prev,
        [filterLabel]: {
          page: 1,
          hasMore: false,
          loading: false,
          total: undefined,
        },
      }));
      return;
    }

    const currentPagination = filterPagination[filterLabel];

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
    } else {
      // For non-reset calls, check if we should return early
      if (
        !currentPagination ||
        currentPagination.loading ||
        !currentPagination.hasMore
      ) {
        return;
      }
    }

    setFilterPagination((prev) => ({
      ...prev,
      [filterLabel]: { ...prev[filterLabel], loading: true },
    }));

    try {
      const limit = 50; // Default page size
      // Use the override search term if provided, otherwise fall back to state
      const searchTerm =
        searchTermOverride !== undefined
          ? searchTermOverride
          : filterSearchTerms[filterLabel] || "";
      const result = await onLoadMoreFilterOptions(
        filterLabel,
        resetPagination ? 1 : currentPagination.page,
        limit,
        searchTerm,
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
          index === self.findIndex((o) => o.value === option.value),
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
    event: React.UIEvent<HTMLDivElement>,
  ) => {
    const target = event.target as HTMLDivElement;
    const { scrollTop, scrollHeight, clientHeight } = target;

    // Load more when user scrolls to 80% of the dropdown
    if (scrollTop + clientHeight >= scrollHeight * 0.8) {
      loadMoreFilterOptions(filterLabel, false);
    }
  };

  // Debounced search handler with minimal delay to prevent character lag
  const debouncedSearchRef = useRef<Record<string, NodeJS.Timeout>>({});

  const handleFilterSearch = (filterLabel: string, searchTerm: string) => {
    // Update search term immediately for responsive UI
    setFilterSearchTerms((prev) => ({
      ...prev,
      [filterLabel]: searchTerm,
    }));

    // Clear existing timeout
    if (debouncedSearchRef.current[filterLabel]) {
      clearTimeout(debouncedSearchRef.current[filterLabel]);
    }

    // Set search loading state immediately for better UX
    setFilterSearchLoading((prev) => ({
      ...prev,
      [filterLabel]: true,
    }));

    // Trigger API call immediately for each keystroke
    loadMoreFilterOptions(filterLabel, true, searchTerm);
  };

  // Prevent body scroll when dropdown is open
  // Note: We only manage body overflow when NOT inside a dialog/popover,
  // as those components already handle scroll prevention
  useEffect(() => {
    const isAnyDropdownOpen = Object.values(openDropdowns).some(Boolean);

    // Only manage body overflow if we're NOT in mobile dialog or tablet popover
    // Dialog and Popover components already handle body scroll prevention
    const isInsideModal = (isMobile && isDialogOpen) || isPopoverOpen;

    if (isAnyDropdownOpen && !isInsideModal) {
      // Prevent body scroll only when not inside a modal
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";

      return () => {
        // Restore body scroll when dropdown closes
        document.body.style.overflow = originalStyle;
      };
    }
  }, [openDropdowns, isMobile, isDialogOpen, isPopoverOpen]);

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

  const convertDateRangeToStringArray = (range: {
    from: Date | undefined;
    to: Date | undefined;
  }): [string, string] => {
    if (!range.from || !range.to) return ["", ""];

    // Format dates in local timezone to avoid timezone conversion issues
    const formatDateForFilter = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    return [formatDateForFilter(range.from), formatDateForFilter(range.to)] as [
      string,
      string,
    ] as [string, string];
  };

  const currentFilterValues =
    (isMobile && isDialogOpen) || isPopoverOpen
      ? pendingFilterValues
      : filterValues;

  const renderedFilters = loading
    ? Array.from({
        length: Math.min(maxFilters, filters.length),
      }).map((_, i) => <FilterSkeleton key={i} />)
    : filters.slice(0, maxFilters).map((filter, index) => {
        // Check if this filter is loading
        const isFilterLoading = filterLoadingStates[filter.label];
        const isDisabled =
          filter.dependsOn &&
          !currentFilterValues[filter.dependsOn.filterLabel];

        return (
          <div
            key={index}
            className={`flex  gap-2 min-w-0 flex-shrink-0 flex-col items-start`}
          >
            {filter.type === "date" ? (
              <>
                <span
                  className={`text-sm flex-shrink-0 ${isDisabled ? "text-muted-foreground/60" : "text-text"}`}
                >
                  {t(filter.label)}:
                </span>
                <div
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  onMouseUp={(e) => e.stopPropagation()}
                >
                  <DateRangePicker
                    className={isMobile ? "w-full" : "w-[440px]"}
                    initialDateFrom={(() => {
                      const dateValue = currentFilterValues[filter.label];
                      if (dateValue && typeof dateValue === "string") {
                        // Split the comma-separated date string (format: "YYYY-MM-DD,YYYY-MM-DD")
                        const dateParts = dateValue.split(",");
                        if (
                          dateParts.length === 2 &&
                          dateParts[0] &&
                          dateParts[0].trim() !== ""
                        ) {
                          return dateParts[0].trim();
                        }
                      }
                      return undefined;
                    })()}
                    initialDateTo={(() => {
                      const dateValue = currentFilterValues[filter.label];
                      if (dateValue && typeof dateValue === "string") {
                        // Split the comma-separated date string (format: "YYYY-MM-DD,YYYY-MM-DD")
                        const dateParts = dateValue.split(",");
                        if (
                          dateParts.length === 2 &&
                          dateParts[1] &&
                          dateParts[1].trim() !== ""
                        ) {
                          return dateParts[1].trim();
                        }
                      }
                      return undefined;
                    })()}
                    showCompare={false}
                    showDateInput={false}
                    showPresets={false}
                    requireBothDates={true}
                    showClearButton={true}
                    onUpdate={(values) => {
                      // Validate dates before applying
                      if (values.range.from && values.range.to) {
                        if (
                          isValid(values.range.from) &&
                          isValid(values.range.to)
                        ) {
                          const stringArray = convertDateRangeToStringArray(
                            values.range,
                          );
                          // Validate the formatted string array
                          if (
                            stringArray &&
                            stringArray[0] &&
                            stringArray[1] &&
                            stringArray[0] !== "" &&
                            stringArray[1] !== ""
                          ) {
                            handleFilterSelect(
                              filter.label,
                              stringArray.join(","),
                            );
                          }
                        }
                      } else {
                        // Clear filter if dates are invalid or missing
                        handleFilterSelect(filter.label, "");
                      }
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <span
                  className={`text-sm flex-shrink-0 ${isDisabled ? "text-muted-foreground/60" : "text-text"}`}
                >
                  {t(filter.label)}:
                </span>
                <div
                  className="relative overflow-visible min-w-0 flex-shrink-0 w-full"
                  ref={(el) => {
                    filterRefs.current[filter.label] = el;
                  }}
                >
                  {/* Show skeleton loader if filter is loading */}
                  {isFilterLoading ? (
                    <div
                      className={`flex items-center gap-2 px-3 py-1.5 bg-muted rounded-lg min-w-full`}
                    >
                      <div className="h-4 w-20 bg-muted/60 rounded animate-pulse flex-shrink-0" />
                      <div className="w-4 h-4 bg-muted/60 rounded animate-pulse flex-shrink-0" />
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => toggleDropdown(filter.label)}
                      disabled={isDisabled}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm  min-w-full justify-between transition-colors ${
                        isDisabled
                          ? " bg-transparent text-muted-foreground cursor-not-allowed"
                          : "bg-transparent text-text cursor-pointer hover:bg-muted/80"
                      }`}
                    >
                      <span className="truncate min-w-0 flex-1">
                        {isDisabled
                          ? t("Select Customer PO first")
                          : (() => {
                              // Use currentFilterValues as source of truth for display
                              const currentValue =
                                currentFilterValues[filter.label];
                              const options =
                                filterOptions[filter.label] || [];

                              // Multi-select: parse JSON array and show labels
                              if (filter.multiSelect) {
                                let selectedValues: string[] = [];
                                try {
                                  const parsed = currentValue ? JSON.parse(currentValue) : [];
                                  selectedValues = Array.isArray(parsed) ? parsed : (currentValue ? [currentValue] : []);
                                } catch {
                                  selectedValues = currentValue ? [currentValue] : [];
                                }
                                if (selectedValues.length === 0) return t("Select...");
                                const labels = selectedValues.map((v) => {
                                  const opt = options.find((o) => o.value === v);
                                  return opt ? opt.label : v;
                                });
                                if (labels.length === 1) return t(labels[0]);
                                return t(`${labels.length} selected`);
                              }

                              if (
                                currentValue !== undefined &&
                                currentValue !== null
                              ) {
                                const normalized =
                                  normalizeFilterValue(currentValue);
                                if (!normalized) return "";

                                // When we have options, display the option label (e.g. demand_source_name) not the value (e.g. demand_source_id)
                                const selectedOption = options.find(
                                  (opt) =>
                                    normalizeFilterValue(opt.value) ===
                                    normalized,
                                );
                                const displayText = selectedOption
                                  ? selectedOption.label
                                  : normalized;
                                return t(displayText);
                              }

                              const fallbackValue = normalizeFilterValue(
                                filter.value,
                              );
                              return fallbackValue ? t(fallbackValue) : "";
                            })()}
                      </span>
                      <div className="flex items-center gap-1">
                        {/* Clear icon when there's a selected value */}
                        {/* Use currentFilterValues as source of truth, fallback to filter.value only for initial display */}
                        {(() => {
                          // Check the actual current value (from state, not prop)
                          // filter.value prop might be stale, so we prioritize currentFilterValues
                          const currentValue = normalizeFilterValue(
                            currentFilterValues[filter.label],
                          );
                          // Only show clear button if there's actually a value in currentFilterValues
                          // Don't rely on filter.value prop as it might be stale
                          const hasValue = currentValue !== "";
                          return (
                            hasValue &&
                            !filter.dependsOn?.filterLabel && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Clear this specific filter - this will trigger the same logic as onFilterChange
                                  // The empty string value will cause the component to re-run queries without this filter
                                  handleFilterSelect(filter.label, "");
                                }}
                                className="p-0.5 hover:bg-muted/60 rounded transition-colors"
                                title={t(
                                  "Clear filter (will refresh data without this filter)",
                                )}
                              >
                                <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                              </button>
                            )
                          );
                        })()}
                        {/* Clear icon for dependent filters - only show when parent filter is selected */}
                        {(() => {
                          const currentValue = normalizeFilterValue(
                            currentFilterValues[filter.label],
                          );
                          const hasValue = currentValue !== "";
                          return (
                            hasValue &&
                            filter.dependsOn?.filterLabel &&
                            currentFilterValues[
                              filter.dependsOn.filterLabel
                            ] && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Clear this specific filter - this will trigger the same logic as onFilterChange
                                  // The empty string value will cause the component to re-run queries without this filter
                                  handleFilterSelect(filter.label, "");
                                }}
                                className="p-0.5 hover:bg-muted/60 rounded transition-colors"
                                title={t(
                                  "Clear filter (will refresh data without this filter)",
                                )}
                              >
                                <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                              </button>
                            )
                          );
                        })()}
                        {openDropdowns[filter.label] ? (
                          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground rotate-90 flex-shrink-0" />
                        )}
                      </div>
                    </Button>
                  )}

                  {/* Dropdown Menu */}
                  {openDropdowns[filter.label] &&
                    (() => {
                      // Check if we're inside a modal
                      const isInsideModal =
                        (isMobile && isDialogOpen) || isPopoverOpen;
                      const placement = dropdownPlacement[filter.label];

                      // Determine positioning and max height
                      let dropdownStyle: React.CSSProperties = {};
                      let maxHeight = "180px";

                      if (renderInPortal) {
                        dropdownStyle = {
                          top: dropdownPositions[filter.label]?.top,
                          left: dropdownPositions[filter.label]?.left,
                          minWidth:
                            dropdownPositions[filter.label]?.width || 250,
                          maxWidth: 350,
                        };
                        maxHeight = "180px";
                      } else if (isInsideModal && placement) {
                        // Use smart positioning for modals
                        maxHeight = `${placement.maxHeight}px`;
                        dropdownStyle = {
                          bottom: placement.positionAbove ? "100%" : undefined,
                          top: placement.positionAbove ? undefined : "100%",
                          left: 0,
                          marginTop: placement.positionAbove
                            ? undefined
                            : "4px",
                          marginBottom: placement.positionAbove
                            ? "4px"
                            : undefined,
                          minWidth: "250px",
                          maxHeight: maxHeight,
                        };
                      } else {
                        // Default absolute positioning
                        dropdownStyle = {
                          top: "100%",
                          left: 0,
                          marginTop: "4px",
                          minWidth: "250px",
                          maxHeight: "180px",
                        };
                      }

                      return (
                        <div
                          ref={(el) => {
                            dropdownRefs.current[filter.label] = el;
                          }}
                          className={
                            renderInPortal
                              ? `dropdown-menu fixed bg-background border border-border rounded-lg shadow-lg z-[99999] overflow-y-auto`
                              : `dropdown-menu absolute bg-background border border-border rounded-lg shadow-lg z-[99999] min-w-[250px] max-w-[350px] overflow-y-auto`
                          }
                          style={dropdownStyle}
                          onScroll={(e) =>
                            handleFilterDropdownScroll(filter.label, e)
                          }
                        >
                          {/* Search Input */}
                          <div className="p-3 border-b border-border">
                            <div className="relative">
                              <input
                                type="text"
                                placeholder={
                                  t(`Search`) +
                                  " " +
                                  t(`${filter.label.toLowerCase()}...`)
                                }
                                value={filterSearchTerms[filter.label] || ""}
                                onChange={(e) =>
                                  handleFilterSearch(
                                    filter.label,
                                    e.target.value,
                                  )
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

                                    // Set loading state to show loading indicator
                                    setFilterSearchLoading((prev) => ({
                                      ...prev,
                                      [filter.label]: true,
                                    }));

                                    // Clear the current filter options first to show loading state
                                    if (onFilterOptionsUpdate) {
                                      onFilterOptionsUpdate(filter.label, []);
                                    }

                                    // Use the consistent loadMoreFilterOptions function to reload initial options
                                    loadMoreFilterOptions(
                                      filter.label,
                                      true,
                                      "",
                                    );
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
                                {t("Searching")} {"..."}
                              </div>
                            ) : (
                              <>
                                Showing{" "}
                                {filterOptions[filter.label]?.length || 0}{" "}
                                options
                                {filterSearchTerms[filter.label] && (
                                  <span>
                                    {" "}
                                    {t("for")} &quot;
                                    {t(filterSearchTerms[filter.label])}&quot;
                                  </span>
                                )}
                              </>
                            )}
                          </div>

                          {filterOptions[filter.label] &&
                          filterOptions[filter.label].length > 0 ? (
                            <>
                              {filterOptions[filter.label].map(
                                (option, optionIndex) => {
                                  if (filter.multiSelect) {
                                    // Multi-select: parse current value as JSON array
                                    let selectedValues: string[] = [];
                                    try {
                                      const raw = currentFilterValues[filter.label];
                                      const parsed = raw ? JSON.parse(raw) : [];
                                      selectedValues = Array.isArray(parsed) ? parsed : (raw ? [raw] : []);
                                    } catch {
                                      const raw = currentFilterValues[filter.label];
                                      selectedValues = raw ? [raw] : [];
                                    }
                                    const isChecked = selectedValues.includes(option.value);
                                    return (
                                      <button
                                        key={`${filter.label}-${option.value}-${filterSearchTerms[filter.label] || "default"}-${optionIndex}`}
                                        onClick={() => {
                                          const next = isChecked
                                            ? selectedValues.filter((v) => v !== option.value)
                                            : [...selectedValues, option.value];
                                          handleFilterSelect(filter.label, JSON.stringify(next));
                                        }}
                                        className={`w-full text-left px-3 py-2 text-sm text-text hover:bg-muted transition-colors flex items-center gap-2 ${isChecked ? "bg-muted font-medium" : ""}`}
                                      >
                                        <input
                                          type="checkbox"
                                          readOnly
                                          checked={isChecked}
                                          className="pointer-events-none h-4 w-4 accent-primary flex-shrink-0"
                                        />
                                        {t(option.label)}
                                      </button>
                                    );
                                  }
                                  return (
                                  <button
                                    key={`${filter.label}-${option.value}-${filterSearchTerms[filter.label] || "default"}-${optionIndex}`}
                                    onClick={() =>
                                      handleFilterSelect(
                                        filter.label,
                                        option.value,
                                      )
                                    }
                                    className={`w-full text-left px-3 py-2 text-sm text-text hover:bg-muted transition-colors ${
                                      (currentFilterValues[filter.label] ||
                                        filter.value) === option.value
                                        ? "bg-muted font-medium"
                                        : ""
                                    }`}
                                  >
                                    {t(option.label)}
                                  </button>
                                  );
                                },
                              )}

                              {/* Loading indicator for lazy loading */}
                              {filterPagination[filter.label]?.loading && (
                                <div className="flex items-center justify-center px-3 py-2 text-sm text-muted-foreground">
                                  <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                                  {t("Loading more")} {"..."}
                                </div>
                              )}

                              {/* Load more button (alternative to scroll-based loading) */}
                              {filterPagination[filter.label]?.hasMore &&
                                !filterPagination[filter.label]?.loading && (
                                  <button
                                    onClick={() =>
                                      loadMoreFilterOptions(filter.label, false)
                                    }
                                    className="w-full text-left px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 transition-colors border-t border-border"
                                  >
                                    {t("Load more options")} {"..."}
                                  </button>
                                )}

                              {/* Total count display */}
                              {filterPagination[filter.label]?.total && (
                                <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border">
                                  Showing {filterOptions[filter.label].length}{" "}
                                  of {filterPagination[filter.label].total}{" "}
                                  options
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="px-3 py-2 text-sm text-text">
                              {t("No options available")}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                </div>
              </>
            )}
          </div>
        );
      });

  const baseFilterPanelClass =
    "filter-panel flex flex-col gap-3 w-full overflow-visible";

  // Check if any filters are applied
  const hasActiveFilters = () => {
    return filters.some((filter) => {
      const value = normalizeFilterValue(filterValues[filter.label]);
      return value !== "";
    });
  };

  const activeFiltersCount = filters.filter((filter) => {
    const value = normalizeFilterValue(filterValues[filter.label]);
    return value !== "";
  }).length;

  // Mobile: Bottom drawer dialog
  if (isMobile) {
    return (
      <div className={className} style={style}>
        <BottomDrawerDialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              // Reset pending changes when dialog closes without applying
              handleCancelFilters();
            }
          }}
          trigger={
            <Button
              type="button"
              variant="outline"
              className={`flex w-full items-center justify-between gap-2 relative ${
                hasActiveFilters() ? "border-primary" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Filter className="h-4 w-4" />
                  {hasActiveFilters() && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center text-[10px] font-semibold text-primary-foreground">
                      {activeFiltersCount}
                    </span>
                  )}
                </div>
              </div>
              {isDialogOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          }
          title={t("Filters")}
          footer={
            <div className="flex flex-col gap-2 w-full">
              <Button
                type="button"
                className="w-full"
                onClick={handleConfirmFilters}
              >
                {t("Show Results")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={handleResetFilters}
                className="w-full underline underline-offset-1"
              >
                {t("Reset")}
              </Button>
            </div>
          }
        >
          <div className={baseFilterPanelClass}>{renderedFilters}</div>
        </BottomDrawerDialog>
      </div>
    );
  }

  // Default/Tablet/Desktop: Popover (tablet view is now default)
  return (
    <div className={className} style={style}>
      <Popover
        open={isPopoverOpen}
        onOpenChange={(open) => {
          setIsPopoverOpen(open);
          if (!open) {
            // Reset pending changes when popover closes without applying
            handleCancelFilters();
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={`flex w-full items-center justify-between gap-2 relative ${
              hasActiveFilters() ? "border-primary" : ""
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="relative">
                <Filter className="h-4 w-4" />
                {hasActiveFilters() && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary flex items-center justify-center text-[10px] font-semibold text-primary-foreground">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
              <span className="flex items-center gap-2">{t("Filters")}</span>
            </div>
            {isPopoverOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[min(90vw,360px)] p-0 overflow-visible">
          <div className="flex max-h-[70vh] flex-col overflow-visible">
            <div className="flex-1 overflow-visible p-4">
              <div className="h-full overflow-y-auto">
                <div className="flex justify-between">
                  <span className=" font-semibold mb-[18px] text-text">
                    {t("Filters")}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsPopoverOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className={baseFilterPanelClass}>{renderedFilters}</div>
                <div className="flex gap-2   mt-5">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleConfirmFilters}
                  >
                    {t("Show Results")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResetFilters}
                    className="underline underline-offset-1"
                  >
                    {t("Reset")}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default FilterPanel;
