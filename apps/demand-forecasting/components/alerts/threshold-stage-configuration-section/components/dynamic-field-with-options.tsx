"use client";

import { Field } from "@/hooks/data-fetching/useAlerts";
import { extractIfArrayString } from "@/utilities/filter-utils";
import { useCubeQuery } from "@workspace/ui/hooks/data-fetching/useCubeQuery";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { memo, useMemo } from "react";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

interface DynamicFieldWithOptionsProps {
  field: Field;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  showLabel?: boolean;
  shouldShowAllOption?: boolean;
}

const DynamicFieldWithOptions = memo(
  ({
    field,
    value,
    onChange,
    error,
    showLabel = false,
    shouldShowAllOption = false,
  }: DynamicFieldWithOptionsProps) => {
    const shouldFetch = !!field.query && field.inputType === "dropdown";
    const { globalFilterValues, globalFilterConfigs } = useDashboardStore();

    const cubeQueryConfig = useMemo(() => {
      if (!shouldFetch || !field.query) return null;

      const dimensions = field.query.dimensions || [];
      const timeDimensions = field.query.timeDimensions || [];
      let filters = [...(field.query.filters || [])];

      // Apply global filters (e.g. Demand Source / customer_name) to dropdown queries
      const cubeName = dimensions[0]?.split(".")[0] || "CUSTOMER_ITEM_MAPPING";
      Object.entries(globalFilterValues).forEach(
        ([filterLabel, filterValue]) => {
          if (!filterValue || filterValue.toString().toLowerCase() === "all")
            return;
          const filterConfig = globalFilterConfigs.find(
            (f) => f.label === filterLabel
          );
          const dataItem = filterConfig?.data?.[0] as
            | { cubeQuery?: { dimensions?: string[] }; filterMember?: string }
            | undefined;
          const dim =
            dataItem?.cubeQuery?.dimensions?.[0] ?? dataItem?.filterMember;
          if (!dim) return;
          const fieldName = dim.split(".")[1];
          const member = `${cubeName}.${fieldName}`;
          const existingIdx = filters.findIndex((f) => f.member === member);
          const newFilter = {
            member,
            operator: "equals" as const,
            values: [String(extractIfArrayString(filterValue))],
          };
          if (existingIdx >= 0) {
            filters[existingIdx] = newFilter;
          } else {
            filters = [...filters, newFilter];
          }
        }
      );

      // Ensure we have at least one dimension or timeDimension
      if (dimensions.length === 0 && timeDimensions.length === 0) {
        console.warn(
          `Field ${field.id} has no dimensions or timeDimensions in query`,
          field.query
        );
        return null;
      }

      return {
        measures: [],
        dimensions: dimensions,
        filters,
        timeDimensions: timeDimensions.map((td: any) => ({
          dimension: td,
          dateRange: undefined,
          granularity: "day", // Add default granularity for timeDimensions
        })),
        order: (field.query.order || {}) as Record<string, "asc" | "desc">,
        limit: 1000,
      };
    }, [
      shouldFetch,
      field.query,
      field.id,
      globalFilterValues,
      globalFilterConfigs,
    ]);

    const { data, loading } = useCubeQuery(
      cubeQueryConfig,
      undefined,
      !!cubeQueryConfig
    );

    const options = useMemo(() => {
      if (!shouldFetch || !cubeQueryConfig) {
        // Return empty options for fields without valid query
        return [];
      }

      // Transform Cube.js data to dropdown options
      return (
        data?.map((item) => {
          const dimensionLabelKey = field.query?.dimensions?.find((d: any) =>
            d.toLowerCase().includes("name")
          );

          const label = dimensionLabelKey
            ? item[dimensionLabelKey]
            : Object.values(item)[0];
          return {
            label: String(label),
            value: String(label),
          };
        }) || []
      );
    }, [shouldFetch, cubeQueryConfig, data, field.query]);
    return (
      <div className="space-y-2">
        <InputWithLabel
          label={field.label.replace("Select", " ")}
          type={field.inputType as InputType}
          isRequired={field.required}
          options={
            shouldShowAllOption
              ? [{ label: "All", value: "**ALL**" }, ...options]
              : options
          }
          value={value}
          onChange={onChange}
          className={error ? "border-red-500" : ""}
          isDisabled={loading && !!cubeQueryConfig}
          showLabel={showLabel}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}

        {loading && cubeQueryConfig && (
          <p className="text-sm text-gray-500">Loading options...</p>
        )}
      </div>
    );
  }
);

DynamicFieldWithOptions.displayName = "DynamicFieldWithOptions";

export default DynamicFieldWithOptions;
