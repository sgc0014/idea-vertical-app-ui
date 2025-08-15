import { useMemo, useState, useEffect } from "react";
import { ModelsTable } from "./models-observability-table";
import {
  useModelsObservability,
  useGetModelsMeta,
  useGetModelsTotalCost,
} from "@/hooks/data-fetching/useModelsObservability";
import { useTableFilter } from "@/hooks/use-table-filter";
import { RangeSlider } from "@/components/ui/range-slider";
import { useObservability } from "@/contexts/observability-context";

export default function Models() {
  const { setModelsData } = useObservability();

  const {
    searchQuery,
    setSearchQuery,
    sortBy,
    sortOrder,
    handleSortingChange,
  } = useTableFilter({
    defaultPageSize: 10,
    defaultSortBy: "",
    defaultSortOrder: "asc",
    enableUrlSync: false,
    urlParamPrefix: "models",
  });

  // Popover open state
  const [isFilterPopoverOpen, setIsFilterPopoverOpen] = useState(false);

  // Fetch meta for filter min/max
  const { data: meta } = useGetModelsMeta();

  // Main filter state: only stores actual applied filter params
  const [filters, setFilters] = useState<{
    minInputTokens?: number;
    maxInputTokens?: number;
    minOutputTokens?: number;
    maxOutputTokens?: number;
    minTotalCost?: number;
    maxTotalCost?: number;
  }>({});

  // Local popover state for pending filters
  const [pendingFilters, setPendingFilters] = useState<{
    inputTokens: [number, number];
    outputTokens: [number, number];
    cost: [number, number];
  }>(() => ({
    inputTokens: [
      meta?.min_input_tokens ?? 0,
      meta?.max_input_tokens ?? 100000,
    ],
    outputTokens: [
      meta?.min_output_tokens ?? 0,
      meta?.max_output_tokens ?? 100000,
    ],
    cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 100],
  }));

  // Sync popover state with applied filters when popover opens
  useEffect(() => {
    if (isFilterPopoverOpen) {
      setPendingFilters(() => ({
        inputTokens: [
          meta?.min_input_tokens ?? 0,
          meta?.max_input_tokens ?? 100000,
        ],
        outputTokens: [
          meta?.min_output_tokens ?? 0,
          meta?.max_output_tokens ?? 100000,
        ],
        cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 100],
        ...((filters.minInputTokens !== undefined ||
          filters.maxInputTokens !== undefined) && {
          inputTokens: [
            filters.minInputTokens ?? meta?.min_input_tokens ?? 0,
            filters.maxInputTokens ?? meta?.max_input_tokens ?? 100000,
          ],
        }),
        ...((filters.minOutputTokens !== undefined ||
          filters.maxOutputTokens !== undefined) && {
          outputTokens: [
            filters.minOutputTokens ?? meta?.min_output_tokens ?? 0,
            filters.maxOutputTokens ?? meta?.max_output_tokens ?? 100000,
          ],
        }),
        ...((filters.minTotalCost !== undefined ||
          filters.maxTotalCost !== undefined) && {
          cost: [
            filters.minTotalCost ?? meta?.min_cost ?? 0,
            filters.maxTotalCost ?? meta?.max_cost ?? 100,
          ],
        }),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFilterPopoverOpen, meta]);

  // Update pending filters when meta data is loaded
  useEffect(() => {
    if (meta) {
      setPendingFilters((prev) => ({
        ...prev,
        inputTokens: [
          meta.min_input_tokens ?? 0,
          meta.max_input_tokens ?? 100000,
        ],
        outputTokens: [
          meta.min_output_tokens ?? 0,
          meta.max_output_tokens ?? 100000,
        ],
        cost: [meta.min_cost ?? 0, meta.max_cost ?? 100],
      }));
    }
  }, [meta]);

  // Fetch data with only the applied filters
  const { data: modelsData, isLoading } = useModelsObservability({
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
    minInputTokens: filters.minInputTokens,
    maxInputTokens: filters.maxInputTokens,
    minOutputTokens: filters.minOutputTokens,
    maxOutputTokens: filters.maxOutputTokens,
    minTotalCost: filters.minTotalCost,
    maxTotalCost: filters.maxTotalCost,
  });

  const models = useMemo(() => modelsData?.models || [], [modelsData?.models]);

  // Fetch total cost using the current filters
  const { data: totalCost, isLoading: isTotalCostLoading } =
    useGetModelsTotalCost({
      minInputTokens: filters.minInputTokens,
      maxInputTokens: filters.maxInputTokens,
      minOutputTokens: filters.minOutputTokens,
      maxOutputTokens: filters.maxOutputTokens,
      minTotalCost: filters.minTotalCost,
      maxTotalCost: filters.maxTotalCost,
    });

  // Update context with current data for export
  useEffect(() => {
    setModelsData({
      models,
      totalCost: totalCost || 0,
    });
  }, [models, totalCost, setModelsData]);

  const metaContent = (
    <div className="bg-gray-100/50 dark:bg-background-second rounded-lg shadow-sm p-3 inline-block border">
      <div className="text-sm text-muted-foreground font-medium">
        Total Cost Overview
      </div>
      <div className="text-xl text-text font-bold">
        {isTotalCostLoading || !totalCost ? "..." : totalCost}
      </div>
    </div>
  );

  // Filter popover sections
  const filterSections = [
    {
      title: "Input Tokens",
      options: [],
      selectedOptions: [],
      onSelectionChange: () => {},
      custom: (
        <RangeSlider
          min={meta?.min_input_tokens ?? 0}
          max={meta?.max_input_tokens ?? 100000}
          value={pendingFilters.inputTokens}
          onChange={(val) =>
            setPendingFilters((f) => ({
              ...f,
              inputTokens: val as [number, number],
            }))
          }
          step={100}
          label="Input Tokens"
        />
      ),
    },
    {
      title: "Output Tokens",
      options: [],
      selectedOptions: [],
      onSelectionChange: () => {},
      custom: (
        <RangeSlider
          min={meta?.min_output_tokens ?? 0}
          max={meta?.max_output_tokens ?? 100000}
          value={pendingFilters.outputTokens}
          onChange={(val) =>
            setPendingFilters((f) => ({
              ...f,
              outputTokens: val as [number, number],
            }))
          }
          step={100}
          label="Output Tokens"
        />
      ),
    },
    {
      title: "Cost",
      options: [],
      selectedOptions: [],
      onSelectionChange: () => {},
      custom: (
        <RangeSlider
          min={meta?.min_cost ?? 0}
          max={meta?.max_cost ?? 100}
          value={pendingFilters.cost}
          onChange={(val) =>
            setPendingFilters((f) => ({ ...f, cost: val as [number, number] }))
          }
          step={0.01}
          label="Cost"
        />
      ),
    },
  ];

  const handleApplyFilters = () => {
    const newFilters: typeof filters = {};
    if (pendingFilters.inputTokens[0] !== (meta?.min_input_tokens ?? 0))
      newFilters.minInputTokens = pendingFilters.inputTokens[0];
    if (pendingFilters.inputTokens[1] !== (meta?.max_input_tokens ?? 100000))
      newFilters.maxInputTokens = pendingFilters.inputTokens[1];
    if (pendingFilters.outputTokens[0] !== (meta?.min_output_tokens ?? 0))
      newFilters.minOutputTokens = pendingFilters.outputTokens[0];
    if (pendingFilters.outputTokens[1] !== (meta?.max_output_tokens ?? 100000))
      newFilters.maxOutputTokens = pendingFilters.outputTokens[1];
    if (pendingFilters.cost[0] !== (meta?.min_cost ?? 0))
      newFilters.minTotalCost = pendingFilters.cost[0];
    if (pendingFilters.cost[1] !== (meta?.max_cost ?? 100))
      newFilters.maxTotalCost = pendingFilters.cost[1];
    setFilters(newFilters);
    setIsFilterPopoverOpen(false);
  };

  const handleClearFilters = () => {
    setFilters({});
    setPendingFilters({
      inputTokens: [
        meta?.min_input_tokens ?? 0,
        meta?.max_input_tokens ?? 100000,
      ],
      outputTokens: [
        meta?.min_output_tokens ?? 0,
        meta?.max_output_tokens ?? 100000,
      ],
      cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 100],
    });
  };

  // Utility to compare pendingFilters and filters for changes
  function hasPendingChanges(filters: any, pendingFilters: any, meta: any) {
    if (!meta) return false;
    if (
      (pendingFilters.inputTokens[0] !== (meta.min_input_tokens ?? 0) &&
        pendingFilters.inputTokens[0] !== filters.minInputTokens) ||
      (pendingFilters.inputTokens[1] !== (meta.max_input_tokens ?? 100000) &&
        pendingFilters.inputTokens[1] !== filters.maxInputTokens)
    ) {
      return true;
    }
    if (
      (pendingFilters.outputTokens[0] !== (meta.min_output_tokens ?? 0) &&
        pendingFilters.outputTokens[0] !== filters.minOutputTokens) ||
      (pendingFilters.outputTokens[1] !== (meta.max_output_tokens ?? 100000) &&
        pendingFilters.outputTokens[1] !== filters.maxOutputTokens)
    ) {
      return true;
    }
    if (
      (pendingFilters.cost[0] !== (meta.min_cost ?? 0) &&
        pendingFilters.cost[0] !== filters.minTotalCost) ||
      (pendingFilters.cost[1] !== (meta.max_cost ?? 100) &&
        pendingFilters.cost[1] !== filters.maxTotalCost)
    ) {
      return true;
    }
    return false;
  }

  // No slider filters in filter count
  const filterCount =
    (filters.minInputTokens !== undefined ||
    filters.maxInputTokens !== undefined
      ? 1
      : 0) +
    (filters.minOutputTokens !== undefined ||
    filters.maxOutputTokens !== undefined
      ? 1
      : 0) +
    (filters.minTotalCost !== undefined || filters.maxTotalCost !== undefined
      ? 1
      : 0);

  // Check if any filters are applied
  const hasFilters =
    searchQuery ||
    filters.minInputTokens !== undefined ||
    filters.maxInputTokens !== undefined ||
    filters.minOutputTokens !== undefined ||
    filters.maxOutputTokens !== undefined ||
    filters.minTotalCost !== undefined ||
    filters.maxTotalCost !== undefined;

  // Only show "no data" screen when there's no data and no filters are applied
  if (!isLoading && (!models || models.length === 0) && !hasFilters) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any models added yet.`}</p>
      </div>
    );
  }

  return (
    <div className="w-full py-6">
      <ModelsTable
        models={models}
        isLoading={isLoading}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortingChange={handleSortingChange}
        filterSections={filterSections}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleClearFilters}
        filterCount={filterCount}
        filterPopoverOpen={isFilterPopoverOpen}
        setFilterPopoverOpen={setIsFilterPopoverOpen}
        metaContent={metaContent}
        hasChanges={hasPendingChanges(filters, pendingFilters, meta)}
      />
    </div>
  );
}
