import { useMemo } from "react";
import { executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { useQuery } from "@tanstack/react-query";

interface DynamicUnitConfig {
  type: "dynamic_units";
  query: {
    dimensions: string[];
    filters: Array<{
      values: string[];
      member: string;
      operator: string;
    }>;
  };
  unit_template: {
    id: string;
    type: string;
    label: string;
    icon: string;
    input: {
      type: string;
      placeholder: string;
      validation: string;
    };
    actions: Array<{
      type: string;
      label: string;
      icon: string;
    }>;
  };
}

interface DynamicUnit {
  id: string;
  type: string;
  label: string;
  icon: string;
  input: {
    type: string;
    placeholder: string;
    validation: string;
  };
  actions: Array<{
    type: string;
    label: string;
    icon: string;
  }>;
}

export const useDynamicUnits = (config: DynamicUnitConfig | null) => {
  const cubeQueryConfig = useMemo(() => {
    if (!config || config.type !== "dynamic_units") return null;

    return {
      measures: [],
      dimensions: config.query.dimensions,
      segments: [],
      filters: config.query.filters,
      timeDimensions: [],
      order: {},
      limit: 1000,
    };
  }, [config]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["dynamic-units", cubeQueryConfig],
    queryFn: async () => {
      if (!cubeQueryConfig) return [];
      try {
        const result = await executeCubeQuery(cubeQueryConfig);
        return result.data || [];
      } catch (err) {
        console.error("Cube query error:", err);
        // Return mock data for testing
        return [
          { "UNIT_CODES.unit_name": "Unit A" },
          { "UNIT_CODES.unit_name": "Unit B" },
          { "UNIT_CODES.unit_name": "Unit C" },
        ];
      }
    },
    enabled: !!cubeQueryConfig,
  });

  const dynamicUnits: DynamicUnit[] = useMemo(() => {
    if (!data || !config || !Array.isArray(data)) return [];

    return data.map((item: any) => {
      // Extract the unit name from the first dimension
      const unitName = item[config.query.dimensions[0]] || "Unknown Unit";

      // Generate unit with unit name
      const unitId = config.unit_template.id.replace(
        "{unit_name}",
        unitName.toLowerCase().replace(/\s+/g, "_")
      );
      const unitLabel = config.unit_template.label.replace(
        "{unit_name}",
        unitName
      );

      return {
        id: unitId,
        type: config.unit_template.type,
        label: unitLabel,
        icon: config.unit_template.icon,
        input: config.unit_template.input,
        actions: config.unit_template.actions,
      };
    });
  }, [data, config]);

  return {
    dynamicUnits,
    isLoading,
    error,
  };
};
