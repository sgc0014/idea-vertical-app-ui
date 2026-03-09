import { DemandSourceFormData } from "@/components/configure-sources/add-source-dialog";

export interface ForecastingModelPayload {
  builder_id?: string;
  algorithm: string;
  parameters: {
    seasonality?: number;
    trend?: "Additive" | "Multiplicative";
    // Additional model-specific parameters (alpha, beta, gamma, window, etc.)
    [key: string]: any;
  };
  evaluation_metrics: Record<string, boolean>;
  action?: "add" | "update" | "delete";
  id?: string; // Original model ID for update/delete operations
}

export interface CreateBuilderPayload {
  display_name: string;
  data_source_ids: string[];
  publish_target_id: string;
  description?: string;
  type: string;
  category: string;
  additional_config: {
    planning_flags: Record<string, any>;
    forecasting_parameters: Record<string, any>;
    adjustment_settings: Record<string, any>;
    table_config?: {
      historical_table: Record<string, string>;
      future_table: Record<string, string>;
    };
  };
  forecasting_models: ForecastingModelPayload[];
}

/**
 * Converts a value to the appropriate type based on the field type
 */
function convertValue(value: any, fieldType?: string, fieldId?: string): any {
  if (value === null || value === undefined || value === "") {
    return undefined;
  }

  // Special handling for dropdown fields that should be numbers
  // e.g., month_from_which_year_starts_from should send month number (1-12)
  if (
    fieldType === "dropdown" &&
    fieldId === "month_from_which_year_starts_from"
  ) {
    const num = typeof value === "string" ? parseInt(value, 10) : value;
    return isNaN(num) ? undefined : num;
  }

  if (fieldType === "number") {
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? undefined : num;
  }

  if (fieldType === "toggle") {
    return Boolean(value);
  }

  return value;
}

/**
 * Maps section titles to payload paths
 */
const SECTION_TO_PATH_MAP: Record<string, string> = {
  "Demand Source Setup": "root",
  "Planning Flags": "additional_config.planning_flags",
  "Forecasting Parameters": "additional_config.forecasting_parameters",
  "Adjustment Settings": "additional_config.adjustment_settings",
  "Table Configuration": "additional_config.table_config",
};

/**
 * Special field mappings that don't follow the standard pattern
 */
const SPECIAL_FIELD_MAPPINGS: Record<
  string,
  (value: any, formData: DemandSourceFormData) => any
> = {
  // New snake_case field IDs - use directly
  data_source_ids: (value) => ({
    path: "data_source_ids",
    value: value ? value : [],
  }),
  publish_target_id: (value) => ({
    path: "publish_target_id",
    value: value ? value : "",
  }),
  type: (value) => ({ path: "type", value: value || "customer" }),
  category: () => ({ path: "category", value: "time_series_forecasting" }),
  forecasting_models: () => ({ path: "forecasting_models", value: null }), // Handled separately
  model_configurations: () => ({ path: null, value: null }), // Handled separately
  accuracy_metrics: () => ({ path: null, value: null }), // Handled separately
  table_config: (value) => ({
    path: "additional_config.table_config",
    value: value && typeof value === "object" ? value : undefined,
  }),
};

/**
 * Dynamically transforms form data to API payload structure based on manifest
 */
export interface ManifestSection {
  title: string;
  fields?: Array<{
    id: string;
    type?: string;
    payload_key?: string; // Optional explicit payload key mapping
  }>;
}

/**
 * Deep comparison helper for objects
 */
function deepEqual(obj1: any, obj2: any): boolean {
  if (obj1 === obj2) return true;
  if (obj1 == null || obj2 == null) return false;
  if (typeof obj1 !== "object" || typeof obj2 !== "object") return false;

  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) return false;

  for (const key of keys1) {
    if (!keys2.includes(key)) return false;
    if (!deepEqual(obj1[key], obj2[key])) return false;
  }

  return true;
}

export function transformFormDataToPayload(
  formData: DemandSourceFormData,
  manifestSections?: ManifestSection[],
  originalDemandSource?: {
    forecasting_models?: Array<{
      id?: string;
      algorithm?: string;
      parameters?: Record<string, any>;
      evaluation_metrics?: Record<string, boolean>;
    }>;
  }
): CreateBuilderPayload {
  const payload: any = {
    display_name: "",
    data_source_ids: [],
    publish_target_id: "",
    description: "",
    type: "customer",
    category: "time_series_forecasting",
    additional_config: {
      planning_flags: {},
      forecasting_parameters: {},
      adjustment_settings: {},
    },
    forecasting_models: [],
  };

  // Process special fields first
  Object.keys(SPECIAL_FIELD_MAPPINGS).forEach((fieldId) => {
    if (formData[fieldId] !== undefined) {
      const mapping = SPECIAL_FIELD_MAPPINGS[fieldId](
        formData[fieldId],
        formData
      );
      if (mapping.path) {
        setNestedValue(payload, mapping.path, mapping.value);
      }
    }
  });

  // Process regular fields from manifest sections
  if (manifestSections) {
    manifestSections.forEach((section) => {
      const sectionPath = SECTION_TO_PATH_MAP[section.title];

      section.fields?.forEach((field) => {
        // Skip special fields that are already handled
        if (SPECIAL_FIELD_MAPPINGS[field.id]) {
          return;
        }

        // Skip complex field types
        if (
          field.type === "forecasting_models_selector" ||
          field.type === "model_configuration" ||
          field.type === "multi_select" ||
          field.type === "table_config"
        ) {
          return;
        }

        const value = formData[field.id];
        if (value === undefined) {
          return;
        }

        const convertedValue = convertValue(value, field.type, field.id);
        // Use explicit payload_key if provided, otherwise use field.id directly (already in snake_case)
        const payloadKey = field.payload_key || field.id;

        if (sectionPath === "root") {
          // Root level fields (already handled by special mappings, but handle any extras)
          if (!SPECIAL_FIELD_MAPPINGS[field.id]) {
            payload[payloadKey] = convertedValue;
          }
        } else if (sectionPath) {
          // Nested fields
          setNestedValue(
            payload,
            `${sectionPath}.${payloadKey}`,
            convertedValue
          );
        }
      });
    });
  } else {
    // Fallback: process all fields dynamically if manifest not provided
    Object.keys(formData).forEach((fieldId) => {
      if (SPECIAL_FIELD_MAPPINGS[fieldId]) {
        return; // Already handled
      }

      // Skip complex field types
      if (
        fieldId === "forecasting_models" ||
        fieldId === "forecastingModels" ||
        fieldId === "model_configurations" ||
        fieldId === "urations" ||
        fieldId === "accuracy_metrics" ||
        fieldId === "accuracyMetrics"
      ) {
        return;
      }

      const value = formData[fieldId];
      if (value === undefined) {
        return;
      }

      // Field IDs are now in snake_case, use directly
      const payloadKey = fieldId;

      // Try to determine path based on field name patterns
      if (
        (fieldId.includes("planning") && fieldId.includes("bucket")) ||
        fieldId.includes("consolidate") ||
        fieldId.includes("generate") ||
        fieldId.includes("use_seasonality") ||
        fieldId.includes("include_for_demand")
      ) {
        setNestedValue(
          payload,
          `additional_config.planning_flags.${payloadKey}`,
          convertValue(value)
        );
      } else if (
        fieldId.includes("window") ||
        fieldId.includes("horizon") ||
        fieldId.includes("period") ||
        fieldId.includes("freeze")
      ) {
        setNestedValue(
          payload,
          `additional_config.forecasting_parameters.${payloadKey}`,
          convertValue(value, "number")
        );
      } else if (fieldId.includes("holiday") || fieldId.includes("safety")) {
        setNestedValue(
          payload,
          `additional_config.adjustment_settings.${payloadKey}`,
          convertValue(value, "number")
        );
      } else {
        // Default to root level
        payload[payloadKey] = convertValue(value);
      }
    });
  }

  // Handle forecasting models (special case)
  // forecasting_models now contains model names instead of IDs
  const selectedModelNames = Array.isArray(formData.forecasting_models)
    ? (formData.forecasting_models as string[])
    : Array.isArray(formData.forecastingModels) // Backward compatibility
      ? (formData.forecastingModels as string[])
      : [];

  const accuracyMetrics = Array.isArray(formData.accuracy_metrics)
    ? (formData.accuracy_metrics as string[])
    : Array.isArray(formData.accuracyMetrics) // Backward compatibility
      ? (formData.accuracyMetrics as string[])
      : [];

  // Create a map of original models by algorithm name for quick lookup
  const originalModelsMap = new Map<
    string,
    {
      id?: string;
      algorithm?: string;
      parameters?: Record<string, any>;
      evaluation_metrics?: Record<string, boolean>;
    }
  >();

  if (originalDemandSource?.forecasting_models) {
    originalDemandSource.forecasting_models.forEach((model) => {
      if (model.algorithm) {
        originalModelsMap.set(model.algorithm, model);
      }
    });
  }

  // Get model_configurations from form data (keyed by model name/algorithm)
  const modelConfigurations =
    (formData.model_configurations as Record<string, Record<string, any>>) ||
    {};

  // Keys to exclude when extracting parameters from model config
  const CONFIG_META_KEYS = new Set([
    "modelId",
    "modelName",
    "category",
    "_parameterMetadata",
  ]);

  function extractParametersFromConfig(
    config: Record<string, any> | undefined
  ): Record<string, any> {
    if (!config || typeof config !== "object") return {};
    const params: Record<string, any> = {};
    Object.keys(config).forEach((key) => {
      if (!CONFIG_META_KEYS.has(key) && config[key] !== undefined) {
        params[key] = config[key];
      }
    });
    return params;
  }

  // Process selected models (create or update)
  const processedModels: ForecastingModelPayload[] = selectedModelNames.map(
    (modelName) => {
      const modelConfig = modelConfigurations[modelName];
      const parameters = extractParametersFromConfig(modelConfig);

      const newEvaluationMetrics: Record<string, boolean> = {};
      accuracyMetrics.forEach((metric) => {
        newEvaluationMetrics[metric] = true;
      });

      // Check if this model exists in original data
      const originalModel = originalModelsMap.get(modelName);

      let action: "add" | "update" | "delete" | undefined;
      let modelId: string | undefined;

      if (originalModel) {
        // Model exists - check if it changed
        const originalParams = originalModel.parameters || {};
        const originalMetrics = originalModel.evaluation_metrics || {};

        const paramsChanged = !deepEqual(parameters, originalParams);
        const metricsChanged = !deepEqual(
          newEvaluationMetrics,
          originalMetrics
        );

        if (paramsChanged || metricsChanged) {
          action = "update";
          modelId = originalModel.id;
        } else {
          // No changes, but still mark as update to ensure it's preserved
          action = "update";
          modelId = originalModel.id;
        }
      } else {
        // New model
        action = "add";
      }

      return {
        algorithm: modelName,
        parameters: parameters,
        evaluation_metrics: newEvaluationMetrics,
        action: action,
        id: modelId,
      };
    }
  );

  // Add deleted models (models in original but not in selected)
  if (originalDemandSource?.forecasting_models) {
    originalDemandSource.forecasting_models.forEach((originalModel) => {
      if (
        originalModel.algorithm &&
        !selectedModelNames.includes(originalModel.algorithm)
      ) {
        // This model was removed
        processedModels.push({
          algorithm: originalModel.algorithm,
          parameters: originalModel.parameters || {},
          evaluation_metrics: originalModel.evaluation_metrics || {},
          action: "delete",
          id: originalModel.id,
        });
      }
    });
  }

  payload.forecasting_models = processedModels;

  return payload as CreateBuilderPayload;
}

/**
 * Sets a nested value in an object using dot notation path
 */
function setNestedValue(obj: any, path: string, value: any): void {
  const keys = path.split(".");
  let current = obj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!(key in current) || typeof current[key] !== "object") {
      current[key] = {};
    }
    current = current[key];
  }

  const lastKey = keys[keys.length - 1];
  if (value !== undefined) {
    current[lastKey] = value;
  }
}
