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
    setGlobalFilterOptions,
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
          (dataSource: any) =>
            dataSource.source === "cube" && dataSource.cubeQuery,
        )
        .map((dataSource: any) => {
          const cq = dataSource.cubeQuery;
          // Only pass standard cube query fields to the API (exclude labelDimension/valueDimension)
          return {
            config: {
              measures: cq.measures ?? [],
              dimensions: cq.dimensions ?? [],
              filters: cq.filters ?? [],
              timeDimensions: cq.timeDimensions ?? [],
              order: cq.order ?? {},
              limit: cq.limit ?? 100,
            },
            filterLabel: filter.label,
          };
        });
    });

  const { results: filterQueryResults, allLoading } = useFilterQueries(
    filterQueryConfigsWithLabels,
    "global-filters",
    filterQueryConfigsWithLabels.length > 0,
    [filters],
  );

  const allFiltersLoading = allLoading;

  // Set loading true while global filter options query runs. Do not set false here –
  // we set it false only after options are loaded and at least one ID is applied as default.
  React.useEffect(() => {
    if (allFiltersLoading) {
      setGlobalFiltersLoading(true);
    }
  }, [allFiltersLoading, setGlobalFiltersLoading]);

  const [filterOptions, setFilterOptions] = React.useState<
    Record<string, Array<{ label: string; value: string }>>
  >({});

  // Memoize filter options from Cube queries
  const cubeFilterOptions = React.useMemo(() => {
    const newOptions: Record<
      string,
      Array<{ label: string; value: string }>
    > = {};

    filterQueryResults.forEach((result) => {
      const data = result.data || [];
      if (!Array.isArray(data)) return;

      const filter = filters?.find((f) => f.label === result.filterLabel);
      const dataSource = filter?.data?.find(
        (d: any) => d.source === "cube" && d.cubeQuery,
      ) as { cubeQuery?: { labelDimension?: string; valueDimension?: string } };
      const cubeQuery = dataSource?.cubeQuery;
      const labelDimension = cubeQuery?.labelDimension;
      const valueDimension = cubeQuery?.valueDimension;

      const options = data
        .map((row: any) => {
          const keys = Object.keys(row);
          const labelKey = labelDimension ?? keys[0];
          const valueKey = valueDimension ?? keys[0];
          const label = row[labelKey];
          const value = row[valueKey];
          if (
            value === null ||
            value === undefined ||
            value === "" ||
            (label === null && value === null)
          )
            return null;
          return {
            label: String(label ?? value),
            value: String(value),
          };
        })
        .filter(Boolean) as Array<{ label: string; value: string }>;

      const uniqueOptions = options.filter(
        (opt, index, self) =>
          index === self.findIndex((o) => o.value === opt.value),
      );

      newOptions[result.filterLabel] = uniqueOptions;
    });

    return newOptions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters,
    JSON.stringify(
      filterQueryResults.map((r) => ({
        filterLabel: r.filterLabel,
        data: r.data,
      })),
    ),
  ]);

  const processedFilterOptions = cubeFilterOptions;

  React.useEffect(() => {
    // Only update if options have actually changed
    const currentOptionsJson = JSON.stringify(filterOptions);
    const newOptionsJson = JSON.stringify(processedFilterOptions);
    if (currentOptionsJson !== newOptionsJson) {
      setFilterOptions(processedFilterOptions);
      // Store filter options in global store so charts can access them
      setGlobalFilterOptions(processedFilterOptions);

      // Apply default: at least one demand_source_id must be applied. No "All" – use first option value.
      Object.entries(processedFilterOptions).forEach(
        ([filterLabel, options]) => {
          if (!options || options.length === 0) return;
          const currentValue = globalFilterValues[filterLabel]?.trim();
          // For multi-select, a JSON array like "[]" counts as no value
          let effectiveValue = currentValue;
          try {
            const parsed = currentValue ? JSON.parse(currentValue) : null;
            if (Array.isArray(parsed) && parsed.length === 0) effectiveValue = "";
          } catch { /* not JSON, use as-is */ }
          const hasValue =
            effectiveValue &&
            effectiveValue !== "" &&
            effectiveValue.toLowerCase() !== "all";
          if (!hasValue) {
            // Use default value from filter config if specified (non-"All"), else fall back to first option
            const filterConfig = filters.find((f) => f.label === filterLabel);
            const configDefault = filterConfig?.value?.trim();
            const preferredDefault =
              configDefault && configDefault.toLowerCase() !== "all"
                ? configDefault
                : options[0].value;
            // For multi-select filters, wrap the default in a JSON array string
            const defaultValue = filterConfig?.multiSelect
              ? JSON.stringify([preferredDefault])
              : preferredDefault;
            setGlobalFilterValue(filterLabel, defaultValue);
          }
        },
      );
      // Allow other queries to run only after global filter options are loaded (and default ID set when we have options)
      setGlobalFiltersLoading(false);
    }
  }, [
    processedFilterOptions,
    filterOptions,
    setGlobalFilterOptions,
    globalFilterValues,
    setGlobalFilterValue,
    setGlobalFiltersLoading,
    filters,
  ]);

  const handleFilterChange = (filterLabel: string, newValue: string) => {
    setGlobalFilterValue(filterLabel, newValue);
  };
  console.log("filters==>", filters);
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
                loading={allFiltersLoading}
                maxFilters={6}
                renderInPortal={false}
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
