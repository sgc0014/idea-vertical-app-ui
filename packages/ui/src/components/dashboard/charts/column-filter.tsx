import React, { useState, useEffect, useRef } from "react";
import { Filter, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateRangePicker } from "@workspace/ui/components/date-range-picker";
import { BottomDrawerDialog } from "@workspace/ui/components/bottom-drawer-dialog";
import { formatDate } from "date-fns";
import { Button } from "../../button";
import { Checkbox } from "../../checkbox";
import { getDateRangeFromTimePeriod } from "@workspace/ui/utils/time-filter-utils";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../../input-group";
import { useTranslation } from "react-i18next";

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
    | "rank"
    | "nested";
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
  globalTimePeriod?: string;
  SortableContent?: React.ReactNode;
}

export const ColumnFilter: React.FC<ColumnFilterProps> = ({
  column,
  currentValue,
  onFilterChange,
  onLoadMoreFilterOptions,
  onFilterOptionsUpdate,
  globalTimePeriod,
  className,
  SortableContent,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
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

  // State for date range temporary values
  const [tempDateRange, setTempDateRange] = useState<[string, string] | null>(
    () => {
      // Default to last 7 days
      const today = new Date();
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(today.getDate() - 7);
      return [
        formatDate(sevenDaysAgo, "yyyy-MM-dd"),
        formatDate(today, "yyyy-MM-dd"),
      ] as [string, string];
    }
  );

  // State to track if date picker is being used
  const [isDatePickerActive, setIsDatePickerActive] = useState(false);

  const filterRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<"left" | "right">(
    "left"
  );

  // Mobile detection
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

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

  // Check if this is a date column that should use date range picker
  const isDateColumn =
    column.type === "date" ||
    column.key.toLowerCase().includes("date") ||
    column.key.toLowerCase().includes("created_at") ||
    column.key.toLowerCase().includes("updated_at") ||
    column.key.toLowerCase().includes("timestamp");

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

  // Initialize tempDateRange when dropdown opens for date columns
  useEffect(() => {
    if (isDateColumn) {
      if (Array.isArray(currentValue) && currentValue.length === 2) {
        setTempDateRange([String(currentValue[0]), String(currentValue[1])]);
      } else if (globalTimePeriod && globalTimePeriod !== "all_time") {
        // Initialize with global time period if no current value
        const dateRange = getDateRangeFromTimePeriod(globalTimePeriod);
        if (dateRange) {
          setTempDateRange(dateRange);
        } else {
          setTempDateRange(null);
        }
      } else {
        setTempDateRange(null);
      }
    }
  }, [isDateColumn, currentValue, globalTimePeriod]);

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
    const timeoutId = searchTimeoutRef.current;
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (isMobile) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (
        filterRef.current &&
        !filterRef.current.contains(event.target as Node)
      ) {
        // Check if the click is on a calendar-related element
        const target = event.target as Element;
        const isCalendarElement =
          target.closest(".calendar") ||
          target.closest("[data-calendar]") ||
          target.closest("[data-radix-calendar]") ||
          target.closest(".react-daypicker") ||
          target.closest("[data-daypicker]") ||
          target.closest("[data-radix-calendar-cell]") ||
          target.closest("[data-radix-calendar-grid]") ||
          target.closest(".rdp-day") ||
          target.closest(".rdp-day_selected") ||
          target.closest(".rdp-day_today") ||
          target.closest("[data-day]") ||
          target.closest("[data-month]") ||
          target.closest("[data-year]") ||
          target.closest(".date-picker") ||
          target.closest(".date-range-picker");
        if (!isCalendarElement && !isDatePickerActive) {
          setIsOpen(false);
        }
      }
    };

    // Use both mousedown and click events
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("click", handleClickOutside);
    };
  }, [isDatePickerActive, isMobile]);

  const loadFilterOptionsWithSearch = React.useCallback(
    async (searchValue: string, resetPagination: boolean = false) => {
      if (!onLoadMoreFilterOptions || !column.filterQuery) {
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
      if (!isMobile) {
        setIsOpen(false);
      }
    }
  };

  const handleApplyFilter = () => {
    if (isDateColumn) {
      onFilterChange(column.key, tempDateRange);
      setIsDatePickerActive(false);
      setIsOpen(false);
    } else if (column.multiSelect) {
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
      // Keep the dialog open so user can continue selecting
    } else {
      // For single-select, clear the filter but keep dropdown open
      onFilterChange(column.key, null);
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

  const convertDateRangeToStringArray = (range: {
    from: Date | undefined;
    to: Date | undefined;
  }): [string, string] | null => {
    if (!range.from || !range.to) return null;
    return [
      formatDate(range.from, "yyyy-MM-dd"),
      formatDate(range.to, "yyyy-MM-dd"),
    ] as [string, string];
  };

  const hasActiveFilter = isDateColumn
    ? currentValue !== null && currentValue !== undefined
    : column.multiSelect
      ? Array.isArray(normalizedCurrentValue) &&
        normalizedCurrentValue.length > 0
      : normalizedCurrentValue !== undefined &&
        normalizedCurrentValue !== null &&
        normalizedCurrentValue !== "";

  const handleResetDateFilter = () => {
    setTempDateRange(null);
    setIsDatePickerActive(false);
    onFilterChange(column.key, null);
    // Keep the dialog open so user can continue selecting
  };

  // Render filter content (reusable for both dropdown and drawer)
  const renderFilterContent = () => (
    <>
      {/* Date Range Picker for date columns */}
      {isDateColumn && (
        <div
          className="p-3"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
        >
          <DateRangePicker
            className={isMobile ? "w-full" : "w-[440px]"}
            initialDateFrom={tempDateRange ? tempDateRange[0] : undefined}
            initialDateTo={tempDateRange ? tempDateRange[1] : undefined}
            showCompare={false}
            showDateInput={false}
            showPresets={false}
            onUpdate={(values) => {
              const stringArray = convertDateRangeToStringArray(values.range);
              if (stringArray) {
                setTempDateRange(stringArray);
              }
            }}
          />
        </div>
      )}

      {/* Header - only show for non-date columns */}
      {!isDateColumn && (
        <div className="p-3 bg-muted/30">
          {/* Search Input */}
          <div className="relative flex items-center gap-2">
            <InputGroup className="rounded-full ">
              <InputGroupInput
                className="focus-visible:border-none"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
              />
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
            </InputGroup>

            {searchTerm && (
              <button
                onClick={() => handleSearch("")}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {SortableContent}
          </div>
        </div>
      )}

      {/* Filter Options - only show for non-date columns */}
      {!isDateColumn && (
        <div
          className={cn(
            "overflow-y-auto",
            isMobile ? "max-h-[50vh]" : "max-h-40"
          )}
          onScroll={handleScroll}
        >
          {isLoading && filterOptions.length === 0 ? (
            <div className="flex items-center justify-center p-3 text-xs text-muted-foreground">
              <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
              {t("Loading")}
            </div>
          ) : filterOptions.length > 0 ? (
            <>
              {/* Multi-select controls */}
              {column.multiSelect && filterOptions.length > 1 && (
                <div className=" ">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSelectAll}
                      className="text-primary lg:text-xs md:text-sm"
                    >
                      {t("Select All")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAll}
                      className="underline lg:text-xs md:text-sm"
                    >
                      {t("Clear All")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Clear All button for single-select when there's an active filter */}
              {!column.multiSelect && hasActiveFilter && (
                <div className="px-3 py-2 border-b border-border bg-muted/20">
                  <div className="flex items-center justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAll}
                      className="underline lg:text-xs md:text-sm"
                    >
                      {t("Clear All")}
                    </Button>
                  </div>
                </div>
              )}

              {filterOptions.map((option, index) => {
                const isSelected = column.multiSelect
                  ? tempSelectedValues.includes(option.value)
                  : normalizedCurrentValue === option.value;

                return (
                  <div
                    key={`${column.key}-${option.value}-${index}`}
                    className={cn(
                      "w-full text-left px-3 py-2 lg:text-xs md:text-sm hover:bg-muted transition-colors flex items-center gap-2 cursor-pointer",
                      isSelected && "bg-background text-blue-700 font-medium"
                    )}
                    onClick={() => handleFilterSelect(option.value)}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => handleFilterSelect(option.value)}
                    />
                    {t(option.label)}
                  </div>
                );
              })}

              {/* Loading indicator for pagination */}
              {pagination.loading && (
                <div className="flex items-center justify-center px-3 py-2 text-xs text-muted-foreground">
                  <div className="w-3 h-3 border-2 border-border border-t-transparent rounded-full animate-spin mr-2"></div>
                  {t("Loading more")}
                </div>
              )}
            </>
          ) : (
            <div className="px-3 py-2 text-xs text-muted-foreground">
              {t("No options available")}
            </div>
          )}
        </div>
      )}
    </>
  );

  // Render footer (reusable for both dropdown and drawer)
  const renderFooter = () => {
    if (column.multiSelect || isDateColumn) {
      return (
        <div className="flex items-center gap-2 w-full">
          <Button
            onClick={handleApplyFilter}
            variant="default"
            size="sm"
            className="lg:text-xs md:text-sm px-3 py-1 w-full"
          >
            {t("Show Results")}
          </Button>
          <Button
            onClick={handleResetDateFilter}
            variant="outline"
            size="sm"
            className="lg:text-xs md:text-sm px-3 py-1"
          >
            {t("Reset")}
          </Button>
        </div>
      );
    }
    return null;
  };

  // Trigger button (reusable for both dropdown and drawer)
  const triggerButton = (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className={cn(
        "relative flex items-center gap-1 rounded text-xs transition-colors pt-[2px]",
        hasActiveFilter
          ? "bg-blue-100 dark:bg-background-second text-blue-700 dark:text-blue-500 border border-blue-300"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
      )}
      title={`Filter ${column.title}`}
    >
      <Filter className="w-4 h-4 text-text" />
      {hasActiveFilter && (
        <span className="absolute -top-1 -right-1 bg-blue-600 text-white text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center leading-none">
          {isDateColumn
            ? ""
            : column.multiSelect
              ? Array.isArray(normalizedCurrentValue)
                ? normalizedCurrentValue.length
                : ""
              : 1}
        </span>
      )}
      <span className="block md:hidden text-xs font-medium text-text uppercase tracking-wider">
        {column?.title}
      </span>
    </button>
  );

  // Mobile: Use BottomDrawerDialog
  if (isMobile) {
    return (
      <div className={cn("relative", className)} ref={filterRef}>
        <BottomDrawerDialog
          open={isOpen}
          onOpenChange={setIsOpen}
          trigger={triggerButton}
          title={`${t("Filter")} ${column.title}`}
          disableDismiss
          footer={renderFooter()}
          contentClassName="p-0"
        >
          {renderFilterContent()}
          {/* Footer for single-select total count */}
          {!column.multiSelect &&
            !isDateColumn &&
            pagination.total &&
            pagination.total > 0 && (
              <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border bg-muted/20">
                <span>
                  {t("Showing")} {filterOptions.length} {t("of")}{" "}
                  {pagination.total} {t("options")}
                </span>
              </div>
            )}
        </BottomDrawerDialog>
      </div>
    );
  }

  // Tablet/Desktop: Use existing dropdown
  return (
    <div className={cn("relative", className)} ref={filterRef}>
      {triggerButton}

      {/* Filter Dropdown */}
      {isOpen && (
        <div
          className={cn(
            "absolute top-full mt-1 z-[99999] bg-background border border-border rounded-lg shadow-lg min-w-[300px] max-w-[400px] max-h-72 overflow-hidden",
            dropdownPosition === "right" ? "right-0" : "left-0"
          )}
        >
          {renderFilterContent()}

          {/* Footer - Always visible for multi-select */}
          {(column.multiSelect || isDateColumn) && (
            <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border bg-muted/20">
              {renderFooter()}
            </div>
          )}

          {/* Footer for single-select */}
          {!column.multiSelect &&
            !isDateColumn &&
            pagination.total &&
            pagination.total > 0 && (
              <div className="px-3 py-2 text-xs text-muted-foreground border-t border-border bg-muted/20">
                <span>
                  {t("Showing")} {filterOptions.length} {t("of")}{" "}
                  {pagination.total} {t("options")}
                </span>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default ColumnFilter;
