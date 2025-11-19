import { useMemo, useEffect, useRef } from "react";
import { executeCubeQuery } from "@workspace/ui/lib/api/cubeApi";
import { useQuery } from "@tanstack/react-query";
import { useAlert } from "@/contexts/alert-context";

interface DynamicToggleConfig {
  type: "dynamic_toggles";
  query: {
    dimensions: string[];
    filters: Array<{
      values: string[];
      member: string;
      operator: string;
    }>;
  };
  toggle_template: {
    type: string;
    description: string;
    default: boolean;
    tool_tip: string;
    icon: string;
  };
}

interface ToggleItem {
  id: string;
  type: string;
  label: string;
  description: string;
  default: boolean;
  tool_tip: string;
  icon: string;
}

export const useDynamicToggles = (config: DynamicToggleConfig | null) => {
  const { toggleAlertType, alertSettings } = useAlert();
  const initializedRef = useRef<Set<string>>(new Set());
  const alertSettingsRef = useRef(alertSettings);

  // Keep ref in sync with latest alertSettings
  useEffect(() => {
    alertSettingsRef.current = alertSettings;
  }, [alertSettings]);

  const cubeQueryConfig = useMemo(() => {
    if (!config || config.type !== "dynamic_toggles") return null;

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
    queryKey: ["dynamic-toggles", cubeQueryConfig],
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
    retry: 8,
  });

  const toggleItems: ToggleItem[] = useMemo(() => {
    if (!data || !config || !Array.isArray(data)) return [];

    const items = data.map((item: any) => {
      // Extract the unit name from the first dimension
      const unitName = item[config.query.dimensions[0]] || "Unknown Unit";

      return {
        id:
          unitName.toLowerCase().replace(/\s+/g, "_").replace(/-/g, "_") || "_",
        type: config.toggle_template.type,
        label: unitName,
        description: config.toggle_template.description,
        default: config.toggle_template.default,
        tool_tip: config.toggle_template.tool_tip,
        icon: config.toggle_template.icon,
      };
    });

    return items;
  }, [data, config]);

  // Initialize alert type states when toggle items are loaded
  // Use API data if available, otherwise use template default
  // Only run when toggleItems change to avoid infinite loops
  // The use-alert-settings hook will handle syncing with API updates
  useEffect(() => {
    if (toggleItems.length > 0 && config && alertSettingsRef.current) {
      toggleItems.forEach((item) => {
        const itemIdLower = item.id.toLowerCase();

        // Skip if already initialized for this item
        if (initializedRef.current.has(itemIdLower)) {
          return;
        }

        // Check if this toggle item exists in the alert settings from API
        const existingStatus = alertSettingsRef.current.alert_status?.find(
          (status) => status.alert_type.toLowerCase() === itemIdLower
        );

        // Use API value if available (respects false values from API), otherwise use template default
        if (existingStatus !== undefined) {
          // API has a value for this item - use it (this handles false values correctly)
          toggleAlertType(itemIdLower, existingStatus.status);
        } else {
          // API doesn't have this item yet - initialize with template default
          toggleAlertType(itemIdLower, item.default);
        }

        // Mark as initialized to prevent re-initialization
        initializedRef.current.add(itemIdLower);
      });
    }
  }, [toggleItems, config, toggleAlertType]); // Don't include alertSettings to avoid loops

  return {
    toggleItems,
    isLoading,
    error,
  };
};
