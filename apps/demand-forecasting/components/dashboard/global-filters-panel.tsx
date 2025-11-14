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
import { Filter as FilterIcon } from "lucide-react";

interface GlobalFiltersPanelProps {
  filters: FilterConfig[];
}

export const GlobalFiltersPanel: React.FC<GlobalFiltersPanelProps> = ({
  filters,
}) => {
  const {
    globalFilterValues,
    setGlobalFilterValue,
    clearGlobalFilters,
    setGlobalFilterConfigs,
    setGlobalFiltersLoading,
  } = useDashboardStore();
  const [open, setOpen] = React.useState(false);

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
        .map((dataSource) => ({
          config: {
            measures: dataSource.cubeQuery!.measures,
            dimensions: dataSource.cubeQuery!.dimensions,
            filters: dataSource.cubeQuery!.filters,
            timeDimensions: dataSource.cubeQuery!.timeDimensions,
            order: dataSource.cubeQuery!.order,
            limit: dataSource.cubeQuery!.limit,
          },
          filterLabel: filter.label,
        }));
    });

  const { results: filterQueryResults, allLoading } = useFilterQueries(
    filterQueryConfigsWithLabels,
    "global-filters",
    filterQueryConfigsWithLabels.length > 0,
    [filters]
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

      // Apply default filter values when options are loaded for filters that don't have values
      Object.entries(processedFilterOptions).forEach(([filterLabel, options]) => {
        // Only set default if filter doesn't have a value yet and options are available
        if (
          !globalFilterValues[filterLabel] &&
          options &&
          options.length > 0
        ) {
          // Set "All" as the default value to apply all available options
          setGlobalFilterValue(filterLabel, "All");
        }
      });
    }
  }, [processedFilterOptions, filterOptions, globalFilterValues, setGlobalFilterValue]);

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    setGlobalFilterValue(filterLabel, newValue);
  };

  return (
    <div className="w-full px-12 pt-2 pb-2 overflow-visible">
      {/* Top-right filter toggle button (non-overlapping) */}
      <div className="w-full flex items-center justify-end mb-3">
        <button
          type="button"
          aria-label="Filters"
          className="p-2 rounded-md border border-border bg-background hover:bg-muted text-muted-foreground"
          onClick={() => setOpen((v) => !v)}
        >
          <FilterIcon className="h-4 w-4" />
        </button>
      </div>

      {/* Collapsible filter content, starts collapsed */}
      <Accordion
        type="single"
        collapsible
        value={open ? "filters" : undefined}
        onValueChange={(v) => setOpen(!!v)}
        className="overflow-visible"
      >
        <AccordionItem value="filters" className="border-b-0 overflow-visible">
          {/* Hidden trigger since we toggle via icon button */}
          <AccordionTrigger className="hidden" />
          <AccordionContent className="pt-1 pb-3 overflow-visible">
            <div className="flex items-center justify-between overflow-visible">
              <FilterPanel
                filters={filters}
                filterOptions={filterOptions}
                filterValues={globalFilterValues}
                onFilterChange={handleFilterChange}
                loading={allLoading}
                maxFilters={6}
                renderInPortal
              />
              <button
                className="ml-4 text-sm text-blue-600 hover:underline"
                onClick={() => clearGlobalFilters()}
              >
                Clear all
              </button>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default GlobalFiltersPanel;
