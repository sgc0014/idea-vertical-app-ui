import { useMemo, useState, useEffect } from "react";
import { AgentsTable } from "./agents-observability-table";
import {
  useAgentsObservability,
  useGetAgentsMeta,
  useGetAgentsTotalCost,
} from "@/hooks/data-fetching/useAgentsObservability";
import { useTableFilter } from "@/hooks/use-table-filter";
import { RangeSlider } from "@/components/ui/range-slider";
import { useObservability } from "@/contexts/observability-context";

export default function Agents() {
  const { setAgentsData } = useObservability();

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
    urlParamPrefix: "agents",
  });

  // Popover open state
  const [isFilterPopoverOpen, setIsFilterPopoverOpen] = useState(false);

  // Fetch meta for filter options and min/max
  const { data: meta } = useGetAgentsMeta();

  // Main filter state: only stores actual applied filter params
  const [filters, setFilters] = useState<{
    createdBy: string[];
    visibility: string[];
    minInputTokens?: number;
    maxInputTokens?: number;
    minOutputTokens?: number;
    maxOutputTokens?: number;
    minCost?: number;
    maxCost?: number;
  }>({
    createdBy: [],
    visibility: [],
  });

  // Local popover state for pending filters
  const [pendingFilters, setPendingFilters] = useState<{
    createdBy: string[];
    visibility: string[];
    inputTokens: [number, number];
    outputTokens: [number, number];
    cost: [number, number];
  }>(() => ({
    createdBy: [],
    visibility: [],
    inputTokens: [meta?.min_input_tokens ?? 0, meta?.max_input_tokens ?? 20000],
    outputTokens: [
      meta?.min_output_tokens ?? 0,
      meta?.max_output_tokens ?? 20000,
    ],
    cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 10],
  }));

  // Sync popover state with applied filters when popover opens
  useEffect(() => {
    if (isFilterPopoverOpen) {
      setPendingFilters(() => ({
        ...filters,
        inputTokens: [
          meta?.min_input_tokens ?? 0,
          meta?.max_input_tokens ?? 20000,
        ],
        outputTokens: [
          meta?.min_output_tokens ?? 0,
          meta?.max_output_tokens ?? 20000,
        ],
        cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 10],
        ...((filters.minInputTokens !== undefined ||
          filters.maxInputTokens !== undefined) && {
          inputTokens: [
            filters.minInputTokens ?? meta?.min_input_tokens ?? 0,
            filters.maxInputTokens ?? meta?.max_input_tokens ?? 20000,
          ],
        }),
        ...((filters.minOutputTokens !== undefined ||
          filters.maxOutputTokens !== undefined) && {
          outputTokens: [
            filters.minOutputTokens ?? meta?.min_output_tokens ?? 0,
            filters.maxOutputTokens ?? meta?.max_output_tokens ?? 20000,
          ],
        }),
        ...((filters.minCost !== undefined ||
          filters.maxCost !== undefined) && {
          cost: [
            filters.minCost ?? meta?.min_cost ?? 0,
            filters.maxCost ?? meta?.max_cost ?? 10,
          ],
        }),
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFilterPopoverOpen, meta]);

  // Fetch data with only the applied filters
  const { data: agentsData, isLoading } = useAgentsObservability({
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
    createdBy: filters.createdBy,
    visibility: filters.visibility,
    minInputTokens: filters.minInputTokens,
    maxInputTokens: filters.maxInputTokens,
    minOutputTokens: filters.minOutputTokens,
    maxOutputTokens: filters.maxOutputTokens,
    minCost: filters.minCost,
    maxCost: filters.maxCost,
  });

  const agents = useMemo(() => agentsData?.agents || [], [agentsData?.agents]);

  // Fetch total cost using the current filters
  const { data: totalCost, isLoading: isTotalCostLoading } =
    useGetAgentsTotalCost({
      createdBy: filters.createdBy,
      visibility: filters.visibility,
    });

  // Update context with current data for export
  useEffect(() => {
    setAgentsData({
      agents,
      totalCost: totalCost || 0,
    });
  }, [agents, totalCost, setAgentsData]);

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
      title: "Created By",
      options: meta?.createdByOptions || [],
      selectedOptions: pendingFilters.createdBy,
      onSelectionChange: (selected: string[]) =>
        setPendingFilters((f) => ({ ...f, createdBy: selected })),
    },
    {
      title: "Visibility",
      options: meta?.visibilityOptions || [],
      selectedOptions: pendingFilters.visibility,
      onSelectionChange: (selected: string[]) =>
        setPendingFilters((f) => ({ ...f, visibility: selected })),
    },
    {
      title: "Input Tokens",
      options: [],
      selectedOptions: [],
      onSelectionChange: () => {},
      custom: (
        <RangeSlider
          min={meta?.min_input_tokens ?? 0}
          max={meta?.max_input_tokens ?? 20000}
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
          max={meta?.max_output_tokens ?? 20000}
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
          max={meta?.max_cost ?? 10}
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
    const newFilters: typeof filters = {
      createdBy: pendingFilters.createdBy,
      visibility: pendingFilters.visibility,
    };
    // Only set min/max if changed from meta
    if (pendingFilters.inputTokens[0] !== (meta?.min_input_tokens ?? 0))
      newFilters.minInputTokens = pendingFilters.inputTokens[0];
    if (pendingFilters.inputTokens[1] !== (meta?.max_input_tokens ?? 20000))
      newFilters.maxInputTokens = pendingFilters.inputTokens[1];
    if (pendingFilters.outputTokens[0] !== (meta?.min_output_tokens ?? 0))
      newFilters.minOutputTokens = pendingFilters.outputTokens[0];
    if (pendingFilters.outputTokens[1] !== (meta?.max_output_tokens ?? 20000))
      newFilters.maxOutputTokens = pendingFilters.outputTokens[1];
    if (pendingFilters.cost[0] !== (meta?.min_cost ?? 0))
      newFilters.minCost = pendingFilters.cost[0];
    if (pendingFilters.cost[1] !== (meta?.max_cost ?? 10))
      newFilters.maxCost = pendingFilters.cost[1];
    setFilters(newFilters);
    setIsFilterPopoverOpen(false);
  };

  const handleClearFilters = () => {
    setFilters({ createdBy: [], visibility: [] });
    setPendingFilters({
      createdBy: [],
      visibility: [],
      inputTokens: [
        meta?.min_input_tokens ?? 0,
        meta?.max_input_tokens ?? 20000,
      ],
      outputTokens: [
        meta?.min_output_tokens ?? 0,
        meta?.max_output_tokens ?? 20000,
      ],
      cost: [meta?.min_cost ?? 0, meta?.max_cost ?? 10],
    });
  };

  // Count all active filters for the counter
  const filterCount =
    (filters.createdBy?.length || 0) +
    (filters.visibility?.length || 0) +
    (filters.minInputTokens !== undefined ||
    filters.maxInputTokens !== undefined
      ? 1
      : 0) +
    (filters.minOutputTokens !== undefined ||
    filters.maxOutputTokens !== undefined
      ? 1
      : 0) +
    (filters.minCost !== undefined || filters.maxCost !== undefined ? 1 : 0);

  // Check if any filters are applied
  const hasFilters =
    searchQuery ||
    filters.createdBy.length > 0 ||
    filters.visibility.length > 0 ||
    filters.minInputTokens !== undefined ||
    filters.maxInputTokens !== undefined ||
    filters.minOutputTokens !== undefined ||
    filters.maxOutputTokens !== undefined ||
    filters.minCost !== undefined ||
    filters.maxCost !== undefined;

  // Only show "no data" screen when there's no data and no filters are applied
  if (!isLoading && (!agents || agents.length === 0) && !hasFilters) {
    return (
      <div className="w-full h-[calc(100vh-250px)] flex flex-col items-center justify-center">
        <p className="text-muted-foreground mb-4">{`You don't have any agents added yet.`}</p>
      </div>
    );
  }

  // Utility to compare pendingFilters and filters for changes
  function hasPendingChanges(filters: any, pendingFilters: any, meta: any) {
    if (!meta) return false;
    // Multi-selects
    if (
      filters.createdBy.join(",") !== pendingFilters.createdBy.join(",") ||
      filters.visibility.join(",") !== pendingFilters.visibility.join(",")
    ) {
      return true;
    }
    // Sliders: check if the pending value would result in a filter being set/unset
    if (
      (pendingFilters.inputTokens[0] !== (meta.min_input_tokens ?? 0) &&
        pendingFilters.inputTokens[0] !== filters.minInputTokens) ||
      (pendingFilters.inputTokens[1] !== (meta.max_input_tokens ?? 20000) &&
        pendingFilters.inputTokens[1] !== filters.maxInputTokens)
    ) {
      return true;
    }
    if (
      (pendingFilters.outputTokens[0] !== (meta.min_output_tokens ?? 0) &&
        pendingFilters.outputTokens[0] !== filters.minOutputTokens) ||
      (pendingFilters.outputTokens[1] !== (meta.max_output_tokens ?? 20000) &&
        pendingFilters.outputTokens[1] !== filters.maxOutputTokens)
    ) {
      return true;
    }
    if (
      (pendingFilters.cost[0] !== (meta.min_cost ?? 0) &&
        pendingFilters.cost[0] !== filters.minCost) ||
      (pendingFilters.cost[1] !== (meta.max_cost ?? 10) &&
        pendingFilters.cost[1] !== filters.maxCost)
    ) {
      return true;
    }
    return false;
  }

  return (
    <div className="w-full py-6">
      <AgentsTable
        agents={agents}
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
