import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import {
  FilterPanel,
  type FilterConfig,
} from "@workspace/ui/components/filter-panel";
import { useFilterQueries } from "@workspace/ui/hooks/data-fetching/useCubeQuery";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import { Filter as FilterIcon, X } from "lucide-react";
import { useAccountDetails } from "@/hooks/data-fetching/useAccount";
import { useRoles } from "@/hooks/data-fetching/useRoles";
import { useTranslation } from "@workspace/ui/hooks/use-translation";
import { Badge } from "@workspace/ui/components/badge";

interface GlobalFiltersPanelProps {
  filters: FilterConfig[];
  roleBasedFilteringEnabled?: boolean;
}

export const GlobalFiltersPanel: React.FC<GlobalFiltersPanelProps> = ({
  filters,
  roleBasedFilteringEnabled = false,
}) => {
  const { t } = useTranslation();
  const {
    globalFilterValues,
    setGlobalFilterValue,
    clearGlobalFilters,
    setGlobalFilterConfigs,
    setGlobalFilterOptions,
    setGlobalFiltersLoading,
  } = useDashboardStore();
  const [open, setOpen] = React.useState(false);

  // Fetch user details if role-based filtering is enabled
  const { data: accountData } = useAccountDetails();
  const userId = accountData?.data?.id;

  // Fetch roles filtered by user ID if role-based filtering is enabled
  const { data: rolesData, isLoading: rolesLoading } = useRoles({
    users: userId && roleBasedFilteringEnabled ? [userId] : [],
    disabled: !roleBasedFilteringEnabled || !userId,
  });

  // Extract unit values from roles' access_config
  const roleBasedUnitFilters = React.useMemo(() => {
    if (!roleBasedFilteringEnabled || !rolesData?.data) return [];

    const unitValues: string[] = [];

    // Traverse through all roles
    rolesData.data.forEach((role) => {
      if (role.access_config && Array.isArray(role.access_config)) {
        // Find access_config with name "unit" (case-insensitive)
        role.access_config.forEach((config: any) => {
          if (
            config.name &&
            config.name.toLowerCase() === "unit" &&
            Array.isArray(config.values)
          ) {
            unitValues.push(...config.values);
          }
        });
      }
    });

    // Return unique values
    return [...new Set(unitValues)];
  }, [rolesData, roleBasedFilteringEnabled]);

  // Store global filter configs in the store so charts can access them
  React.useEffect(() => {
    setGlobalFilterConfigs(filters);
  }, [filters, setGlobalFilterConfigs]);

  const filterQueryConfigsWithLabels = (filters || [])
    .filter((filter) => filter.data && filter.data.length > 0)
    .flatMap((filter) => {
      return filter
        .data!.filter(
          (dataSource) => dataSource.source === "cube" && dataSource.cubeQuery
        )
        .map((dataSource) => {
          // Clone the existing filters
          const existingFilters = dataSource.cubeQuery!.filters || [];
          const modifiedFilters = [...existingFilters];

          // Add role-based unit filters if available
          if (roleBasedUnitFilters.length > 0) {
            // Check if there's already a filter for unit_name
            const existingUnitFilterIndex = modifiedFilters.findIndex(
              (f) => f.member && f.member.toLowerCase().includes("unit_name")
            );

            const unitFilter = {
              member: "UNIT_CODES.unit_name",
              operator: "equals" as const,
              values: roleBasedUnitFilters,
            };

            if (existingUnitFilterIndex !== -1) {
              // Replace existing unit filter
              modifiedFilters[existingUnitFilterIndex] = unitFilter;
            } else {
              // Add new unit filter
              modifiedFilters.push(unitFilter);
            }
          }

          return {
            config: {
              measures: dataSource.cubeQuery!.measures,
              dimensions: dataSource.cubeQuery!.dimensions,
              filters: modifiedFilters,
              timeDimensions: dataSource.cubeQuery!.timeDimensions,
              order: dataSource.cubeQuery!.order,
              limit: dataSource.cubeQuery!.limit,
            },
            filterLabel: filter.label,
          };
        });
    });

  // Determine if filter queries should be enabled
  // If role-based filtering is enabled, wait for roles to load first
  const shouldEnableFilterQueries = !roleBasedFilteringEnabled
    ? filterQueryConfigsWithLabels.length > 0 // Role-based filtering disabled, queries can run immediately
    : filterQueryConfigsWithLabels.length > 0 &&
      !rolesLoading &&
      rolesData !== undefined; // Wait for roles to load

  const { results: filterQueryResults, allLoading } = useFilterQueries(
    filterQueryConfigsWithLabels,
    "global-filters",
    shouldEnableFilterQueries,
    [filters, roleBasedUnitFilters]
  );

  // Update global filters loading state in the store
  React.useEffect(() => {
    setGlobalFiltersLoading(allLoading);
  }, [allLoading, setGlobalFiltersLoading]);

  const [filterOptions, setFilterOptions] = React.useState<
    Record<string, Array<{ label: string; value: string }>>
  >({});

  // Memoize filter options to prevent infinite loops
  const processedFilterOptions = React.useMemo(() => {
    const newOptions: Record<
      string,
      Array<{ label: string; value: string }>
    > = {};

    filterQueryResults.forEach((result) => {
      const data = result.data || [];
      if (!Array.isArray(data)) return;

      const options = data
        .map((row: any) => {
          const keys = Object.keys(row);
          const key = keys[0];
          const value = row[key];
          if (value === null || value === undefined || value === "")
            return null;
          return { label: String(value), value: String(value) };
        })
        .filter(Boolean) as Array<{ label: string; value: string }>;

      const uniqueOptions = options.filter(
        (opt, index, self) =>
          index === self.findIndex((o) => o.value === opt.value)
      );

      newOptions[result.filterLabel] = uniqueOptions;
    });

    return newOptions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    JSON.stringify(
      filterQueryResults.map((r) => ({
        filterLabel: r.filterLabel,
        data: r.data,
      }))
    ),
  ]);

  React.useEffect(() => {
    // Only update if options have actually changed
    const currentOptionsJson = JSON.stringify(filterOptions);
    const newOptionsJson = JSON.stringify(processedFilterOptions);
    if (currentOptionsJson !== newOptionsJson) {
      setFilterOptions(processedFilterOptions);
      // Store filter options in global store so charts can access them
      setGlobalFilterOptions(processedFilterOptions);

      // Apply default filter values when options are loaded for filters that don't have values
      Object.entries(processedFilterOptions).forEach(
        ([filterLabel, options]) => {
          // Only set default if filter doesn't have a value yet and options are available
          if (
            !globalFilterValues[filterLabel] &&
            options &&
            options.length > 0
          ) {
            // Set "All" as the default value to apply all available options
            setGlobalFilterValue(filterLabel, "All");
          }
        }
      );
    }
  }, [
    processedFilterOptions,
    filterOptions,
    setGlobalFilterOptions,
    globalFilterValues,
    setGlobalFilterValue,
  ]);

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    setGlobalFilterValue(filterLabel, newValue);
  };

  // Calculate active filters (excluding "All" and empty values)
  const activeFilters = React.useMemo(() => {
    return Object.entries(globalFilterValues)
      .filter((entry) => {
        const value = entry[1];
        const normalizedValue = value?.toString().trim().toLowerCase();
        return (
          normalizedValue &&
          normalizedValue !== "all" &&
          normalizedValue !== ""
        );
      })
      .map(([label, value]) => ({
        label,
        value: value.toString(),
      }));
  }, [globalFilterValues]);

  const activeFilterCount = activeFilters.length;

  const RenderFilterSection = () => {
    return (
      <div className="flex items-center justify-between">
        <FilterPanel
          filters={filters}
          filterOptions={filterOptions}
          filterValues={globalFilterValues}
          onFilterChange={handleFilterChange}
          loading={allLoading}
          maxFilters={6}
        />
        <button
          className="ml-4 text-sm text-blue-600 hover:underline"
          onClick={() => clearGlobalFilters()}
        >
          {t("Clear all")}
        </button>
      </div>
    );
  };

  // Render active filter chips
  const RenderActiveFilterChips = () => {
    if (activeFilterCount === 0) return null;

    return (
      <div className="flex flex-wrap items-center gap-2 mt-2">
        {activeFilters.map(({ label, value }) => (
          <Badge
            key={label}
            variant="secondary"
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs"
          >
            <span className="font-medium">{label}:</span>
            <span className="truncate max-w-[120px]">{value}</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setGlobalFilterValue(label, "All");
              }}
              className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5 transition-colors"
              aria-label={`Remove ${label} filter`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full pt-2 pb-2 overflow-visible">
      <div className="hidden sm:flex lg:hidden overflow-visible">
        <div className="w-full">
          {RenderFilterSection()}
          {RenderActiveFilterChips()}
        </div>
      </div>

      {/* Top-right filter toggle button with active state and badge */}
      <div className="sm:hidden lg:flex w-full flex flex-col gap-2 mb-3">
        <div className="flex items-baseline justify-between">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {activeFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <span className="text-sm text-muted-foreground">
                  {t("Active filters")}:
                </span>
                {activeFilters.map(({ label, value }) => (
                  <Badge
                    key={label}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-xs"
                  >
                    <span className="font-medium">{label}:</span>
                    <span className="truncate max-w-[120px]">{value}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setGlobalFilterValue(label, "All");
                      }}
                      className="ml-1 hover:bg-secondary-foreground/20 rounded-full p-0.5 transition-colors"
                      aria-label={`Remove ${label} filter`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Filters"
            className={`relative p-2 rounded-md border transition-colors ${
              activeFilterCount > 0
                ? "border-primary bg-primary/10 hover:bg-primary/20 text-primary"
                : "border-border bg-background hover:bg-muted text-muted-foreground"
            }`}
            onClick={() => setOpen((v) => !v)}
          >
            <FilterIcon className="h-4 w-4" />
            {activeFilterCount > 0 && (
              <Badge
                variant="default"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px] font-bold"
              >
                {activeFilterCount > 9 ? "9+" : activeFilterCount}
              </Badge>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible filter content, starts collapsed */}
      <Accordion
        type="single"
        collapsible
        value={open ? "filters" : undefined}
        onValueChange={(v) => setOpen(!!v)}
        className="sm:hidden lg:flex flex w-full overflow-visible"
      >
        <AccordionItem
          value="filters"
          className="border-b-0 w-full overflow-visible"
        >
          {/* Hidden trigger since we toggle via icon button */}
          <AccordionTrigger className="hidden" />
          <AccordionContent className="pt-1 pb-3 w-full overflow-visible">
            {RenderFilterSection()}
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default GlobalFiltersPanel;
