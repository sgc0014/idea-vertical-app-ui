"use client";

import { useRBAC } from "@/contexts/rbac-context";
import { MainResponse } from "@/hooks/data-fetching/types";
import {
  DataQualityCheck,
  DataQualityInsightItem,
  useDataQualityChecks,
} from "@/hooks/data-fetching/useDataQualityChecks";
import { useMLModels } from "@/hooks/data-fetching/useMLModels";
import {
  Field,
  useSourceManifest,
} from "@/hooks/data-fetching/useSourceManifest";
import { get, post } from "@/lib/http-client";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/utils/rbac-utils";
import { useQueries } from "@tanstack/react-query";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Input } from "@workspace/ui/components/input";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { Tooltip } from "@workspace/ui/components/tooltip";
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  HelpCircle,
  Save,
} from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ForecastingModelsSelector, {
  ModelConfig,
  generateDefaultWeights,
} from "./forecasting-models-selector";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

const SECTION_DOC_IDS: Record<string, string> = {
  "demand source setup": "demand-source-setup",
  "planning flags": "planning-flags",
  "forecasting parameters": "forecasting-parameters",
  "adjustment settings": "adjustment-settings",
  "select forecasting models": "select-forecasting-models",
  "select accuracy metrics": "select-accuracy-metrics",
  "table configuration": "table-configuration",
};

export interface TableConfigMapping {
  historical_table: Record<string, string>;
  future_table: Record<string, string>;
}

export interface DemandSourceFormData {
  [key: string]:
    | string
    | boolean
    | string[]
    | Record<string, ModelConfig>
    | TableConfigMapping;
}

export interface ManifestSection {
  title: string;
  fields?: Array<{
    id: string;
    type?: string;
    payload_key?: string; // Optional explicit payload key mapping
    re_execution?: boolean; // Whether changing this field requires re-execution
  }>;
}

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: DemandSourceFormData,
    manifestSections?: ManifestSection[],
  ) => void;
  initialData?: DemandSourceFormData;
  isEditing?: boolean;
  /** Demand source ID (ml_builder_id) - required for data quality checks in edit mode */
  demandSourceId?: string;
}

// Helper function to check if a section is editable when editing
const isSectionEditable = (sectionTitle: string): boolean => {
  const titleLower = sectionTitle.toLowerCase();
  return (
    titleLower.includes("forecasting parameter") ||
    titleLower.includes("adjustment setting") ||
    titleLower.includes("forecasting model") ||
    titleLower.includes("model configuration") ||
    titleLower.includes("accuracy metrics") ||
    titleLower.includes("demand source name") ||
    titleLower.includes("table configuration")
  );
};

const EDITABLE_FIELD_IDS = new Set(["display_name", "table_config"]);
const NON_EDITABLE_FIELD_IDS = new Set(["adjustment_count"]);

/**
 * Deep value comparison that handles all form-data shapes:
 *  - null / undefined / "" are all treated as "empty" and equal to each other
 *  - Arrays of primitives are compared order-insensitively (multi-selects, etc.)
 *  - Arrays of objects are compared element-by-element after sorting by JSON key
 *  - Objects are compared recursively over the union of both key-sets
 *  - Numbers are coerced so "1" and 1 are treated as equal
 */
function hasValueChanged(oldVal: any, newVal: any): boolean {
  const isEmpty = (v: any) => v === null || v === undefined || v === "";

  // Both empty → no change
  if (isEmpty(oldVal) && isEmpty(newVal)) return false;
  // One empty, one not → changed
  if (isEmpty(oldVal) || isEmpty(newVal)) return true;

  // ── Arrays ──────────────────────────────────────────────────────────────
  const oldIsArray = Array.isArray(oldVal);
  const newIsArray = Array.isArray(newVal);

  if (oldIsArray !== newIsArray) return true; // one is array, other is not

  if (oldIsArray && newIsArray) {
    if (oldVal.length !== newVal.length) return true;

    // Arrays of primitives → order-insensitive (e.g. multi-select, accuracy metrics)
    const allPrimitives = (arr: any[]) =>
      arr.every((x) => x === null || typeof x !== "object");

    if (allPrimitives(oldVal) && allPrimitives(newVal)) {
      const sort = (arr: any[]) => [...arr].map(String).sort();
      const a = sort(oldVal);
      const b = sort(newVal);
      return a.some((v, i) => v !== b[i]);
    }

    // Arrays of objects → stable-sort by JSON then recurse
    const stableSort = (arr: any[]) =>
      [...arr].sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
    const sortedOld = stableSort(oldVal);
    const sortedNew = stableSort(newVal);
    return sortedOld.some((item, i) => hasValueChanged(item, sortedNew[i]));
  }

  // ── Plain objects ────────────────────────────────────────────────────────
  const oldIsObj = typeof oldVal === "object";
  const newIsObj = typeof newVal === "object";

  if (oldIsObj !== newIsObj) return true;

  if (oldIsObj && newIsObj) {
    const allKeys = new Set([
      ...Object.keys(oldVal as object),
      ...Object.keys(newVal as object),
    ]);
    for (const key of allKeys) {
      if (hasValueChanged((oldVal as any)[key], (newVal as any)[key]))
        return true;
    }
    return false;
  }

  // ── Primitives ───────────────────────────────────────────────────────────
  // Coerce numbers so "1" === 1
  const numOld = Number(oldVal);
  const numNew = Number(newVal);
  if (!isNaN(numOld) && !isNaN(numNew)) return numOld !== numNew;

  return String(oldVal) !== String(newVal);
}

// Helper function to get default form data from manifest
const getDefaultFormData = (sections: any[]): DemandSourceFormData => {
  const defaults: DemandSourceFormData = {};
  sections.forEach((section) => {
    section.fields?.forEach((field: any) => {
      if (field.default !== undefined) {
        defaults[field.id] = field.default;
      } else if (field.type === "toggle") {
        defaults[field.id] = false;
      } else if (field.type === "number" || field.type === "text") {
        defaults[field.id] = "";
      } else if (field.type === "forecasting_models_selector") {
        defaults[field.id] = [];
      } else if (field.type === "model_configuration") {
        defaults[field.id] = {};
      } else if (field.type === "multi_select") {
        defaults[field.id] = field.default || [];
      } else if (field.type === "table_config") {
        defaults[field.id] = field.default || {
          historical_table: {},
          future_table: {},
        };
      }
    });
  });
  return defaults;
};

// Debounced field component for text and number inputs
const DebouncedField: React.FC<{
  field: Field;
  value: any;
  onChange: (value: any) => void;
  isDisabled?: boolean;
  error?: string;
}> = ({ field, value, onChange, isDisabled = false, error }) => {
  const [localValue, setLocalValue] = useState(value || "");
  const [inputString, setInputString] = useState<string>(
    value !== undefined && value !== null && value !== "" ? String(value) : "",
  );
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
    setInputString(
      value !== undefined && value !== null && value !== ""
        ? String(value)
        : "",
    );
  }, [value]);

  const handleLocalChange = useCallback(
    (newValue: any) => {
      setLocalValue(newValue);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        onChange(newValue);
      }, 500);
    },
    [onChange],
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const inputType: InputType = field.type === "number" ? "number" : "text";

  // For number inputs, use a regular Input to allow empty values
  // NumberInput component converts empty to 0, which prevents clearing
  if (field.type === "number") {
    return (
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
          {field.tool_tip && (
            <Tooltip message={field.tool_tip}>
              <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
            </Tooltip>
          )}
        </label>
        <Input
          type="number"
          placeholder={field.placeholder}
          className={error ? "bg-transparent border-red-500" : "bg-transparent"}
          required={field.required}
          value={inputString}
          min={field.min}
          max={field.max}
          disabled={isDisabled}
          onChange={(e) => {
            const val = e.target.value;
            setInputString(val);
            if (val === "" || val.trim() === "") {
              // Allow empty string for number fields
              if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
              }
              timeoutRef.current = setTimeout(() => {
                onChange("");
              }, 500);
            } else {
              const numValue = parseFloat(val);
              if (!isNaN(numValue)) {
                if (timeoutRef.current) {
                  clearTimeout(timeoutRef.current);
                }
                timeoutRef.current = setTimeout(() => {
                  onChange(numValue);
                }, 500);
              }
            }
          }}
        />
        {error && (
          <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <InputWithLabel
        label={field.label}
        type={inputType}
        isRequired={field.required}
        tooltip={field.tool_tip}
        placeholder={field.placeholder}
        value={localValue}
        onChange={handleLocalChange}
        className={error ? "bg-transparent border-red-500" : "bg-transparent"}
        showLabel={true}
        min={field.min}
        max={field.max}
        isDisabled={isDisabled}
      />
      {error && (
        <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};

// Format check_type for display (e.g., FORECAST_VALIDATION -> "Forecast Validation")
const formatCheckType = (checkType: string): string => {
  return checkType
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

// Render insight items based on check type
const DataQualityInsightsSection = ({
  checks,
  isLoading,
  error,
}: {
  checks: DataQualityCheck[];
  isLoading: boolean;
  error: Error | null;
}) => {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/30 p-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Loading data quality insights...
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/20 p-4">
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Could not load data quality insights. Please try again later.
        </p>
      </div>
    );
  }
  if (!checks || checks.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Insights for this demand source
      </p>
      {checks.map((check) => (
        <div
          key={check.id}
          className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden"
        >
          <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-700">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {formatCheckType(check.check_type)}
            </h4>
          </div>
          <div className="p-4 max-h-48 overflow-y-auto">
            <ul className="space-y-2">
              {check.insight_data?.map(
                (item: DataQualityInsightItem, idx: number) => (
                  <InsightItem key={`${check.id}-${idx}`} item={item} />
                ),
              )}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
};

const INSIGHTS_SECTION_TITLE = "Data Quality Insights";
const INSIGHTS_SECTION_ID = "data-quality-insights";

const InsightItem = ({ item }: { item: DataQualityInsightItem }) => {
  const isOk = item.status === "OK" || item.status?.toUpperCase() === "OK";
  const Icon = isOk ? CheckCircle2 : AlertCircle;
  const iconColor = isOk
    ? "text-green-600 dark:text-green-400"
    : "text-amber-600 dark:text-amber-400";

  return (
    <li className="flex gap-2 text-sm">
      <Icon className={cn("h-4 w-4 flex-shrink-0 mt-0.5", iconColor)} />
      <span className="text-gray-700 dark:text-gray-300">
        {item.description}
      </span>
    </li>
  );
};

export default function AddSourceDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isEditing = false,
  demandSourceId,
}: AddSourceDialogProps) {
  const { data: manifestData, isLoading: isManifestLoading } =
    useSourceManifest();
  const { roles } = useRBAC();

  // Fetch data quality checks when editing
  const {
    data: dataQualityResponse,
    isLoading: isLoadingDataQuality,
    error: dataQualityError,
  } = useDataQualityChecks({
    mlBuilderId: isEditing && open ? (demandSourceId ?? null) : null,
    enabled: isEditing && open && !!demandSourceId,
  });
  const showDataQualityInsights =
    isEditing &&
    !!demandSourceId &&
    !!dataQualityResponse?.data &&
    dataQualityResponse.data.length > 0;
  const hasUpdateDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "update",
  );
  const hasCreateDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "create",
  );

  const manifest = useMemo(() => {
    return manifestData?.data?.manifest_json?.source_manifest_json
      ?.source_setup_screen;
  }, [manifestData]);

  // Sidebar navigation state
  const [activeSection, setActiveSection] = useState<string>("");
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const contentRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticUpdate = useRef<boolean>(false);
  const isInitialized = useRef<boolean>(false);

  // Validation state
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Find all fields with apiConfig (for dropdown and multi_select types)
  const fieldsWithApiConfig = useMemo(() => {
    if (!manifest?.sections) return [];
    return manifest.sections
      .flatMap((section) => section.fields || [])
      .filter(
        (field) =>
          field.apiConfig &&
          (field.type === "dropdown" || field.type === "multi_select"),
      );
  }, [manifest]);

  // Find forecasting_models field to get apiConfig (special handling)
  const forecastingModelsField = useMemo(() => {
    return manifest?.sections
      ?.flatMap((section) => section.fields || [])
      .find(
        (field) =>
          field.id === "forecasting_models" &&
          field.type === "forecasting_models_selector",
      );
  }, [manifest]);

  // Fetch ML models from API if apiConfig is present
  const { data: mlModels = [] } = useMLModels(
    forecastingModelsField?.apiConfig,
    { enabled: !!forecastingModelsField?.apiConfig },
  );

  // Fetch options for all fields with apiConfig using useQueries
  const dynamicOptionsQueries = useQueries({
    queries: fieldsWithApiConfig.map((field) => ({
      queryKey: [
        "dynamic-options",
        field.id,
        field.apiConfig?.apiEndpoint,
        field.apiConfig?.requestBody,
      ],
      queryFn: async () => {
        if (!field.apiConfig) return [];

        const method = field.apiConfig.method || "GET";
        const response = await (method === "POST"
          ? post<MainResponse<any[]>>(
              field.apiConfig.apiEndpoint,
              field.apiConfig.requestBody,
              {
                headers: field.apiConfig.headers,
                useHorizonUrl: true,
              },
            )
          : get<MainResponse<any[]>>(field.apiConfig.apiEndpoint, {
              headers: field.apiConfig.headers,
              useHorizonUrl: true,
            }));

        // Transform response data to options format
        const data = response.data || [];
        return data.map((item: any) => {
          // If it's already in the correct format
          if (item.value && item.label) {
            return { value: String(item.value), label: String(item.label) };
          }
          // If it's a string, use it as both value and label
          if (typeof item === "string") {
            return { value: item, label: item };
          }
          // If it's an object with id and name/label
          if (item.id) {
            return {
              value: String(item.id),
              label: String(item.name || item.label || item.id),
            };
          }
          // Fallback
          return {
            value: String(item.id || JSON.stringify(item)),
            label: String(
              item.name || item.label || item.id || JSON.stringify(item),
            ),
          };
        });
      },
      enabled: !!field.apiConfig,
      staleTime: 5 * 60 * 1000, // 5 minutes
    })),
  });

  // Build a map of fieldId -> options from the queries
  const allDynamicOptions = useMemo(() => {
    const optionsMap: Record<string, { value: string; label: string }[]> = {};

    fieldsWithApiConfig.forEach((field, index) => {
      const queryResult = dynamicOptionsQueries[index];
      if (queryResult.data) {
        optionsMap[field.id] = queryResult.data;
      }
    });

    return optionsMap;
  }, [fieldsWithApiConfig, dynamicOptionsQueries]);

  const defaultFormData = useMemo(() => {
    if (!manifest?.sections) return {};
    return getDefaultFormData(manifest.sections);
  }, [manifest]);

  const [formData, setFormData] = useState<DemandSourceFormData>(() => {
    if (initialData) return { ...defaultFormData, ...initialData };
    return defaultFormData;
  });
  // Update form data when manifest loads or initialData changes
  useEffect(() => {
    if (initialData) {
      setFormData({ ...defaultFormData, ...initialData });
      setValidationErrors({}); // Clear validation errors when initial data changes
    } else if (Object.keys(defaultFormData).length > 0) {
      setFormData(defaultFormData);
      setValidationErrors({}); // Clear validation errors when default data is set
    }
  }, [initialData, defaultFormData]);

  // Auto-create or enhance model configurations when models are loaded and selected
  // This effect should NOT run when initialData changes to avoid overwriting user edits
  useEffect(() => {
    const availableModels =
      forecastingModelsField?.apiConfig && mlModels.length > 0 ? mlModels : [];

    if (availableModels.length === 0) return;

    setFormData((prev) => {
      const selectedModelNames = Array.isArray(prev.forecasting_models)
        ? (prev.forecasting_models as string[])
        : [];
      if (selectedModelNames.length === 0) return prev;

      const existingConfigs =
        (prev.model_configurations as Record<string, ModelConfig>) || {};
      const newConfigs: Record<string, ModelConfig> = { ...existingConfigs };
      let hasChanges = false;

      selectedModelNames.forEach((modelName: string) => {
        const model = availableModels.find((m) => m.name === modelName);
        if (model) {
          const existingConfig = existingConfigs[model.name];
          const paramDefinitions = model.default_parameters || [];

          // If config exists (edit case), enhance it with metadata while preserving saved parameters
          if (existingConfig) {
            // Only update if metadata is missing or modelId/category need updating
            // DO NOT overwrite parameter values that user may have changed
            const needsUpdate =
              existingConfig.modelId !== model.id ||
              existingConfig.category !==
                (model.type || existingConfig.category) ||
              !existingConfig._parameterMetadata;

            if (needsUpdate) {
              const updatedConfig: ModelConfig = {
                ...existingConfig, // Preserve all existing parameter values
                // Update modelId and category from mlModels (in case they were missing)
                modelId: model.id,
                category: model.type || existingConfig.category,
                // Preserve existing parameter values, but add metadata if missing
                _parameterMetadata:
                  existingConfig._parameterMetadata || paramDefinitions,
              };
              newConfigs[model.name] = updatedConfig;
              hasChanges = true;
            }
          } else {
            // New model selected - create default config
            const defaultParams: Record<string, any> = {};
            paramDefinitions.forEach((param: any) => {
              const key = param.id ?? param.label;
              defaultParams[key] = param.default;
            });

            if (model.name.toLowerCase() === "wma") {
              const ws = defaultParams["window_size"] ?? 3;
              defaultParams["weights"] = generateDefaultWeights(ws);
            }

            newConfigs[model.name] = {
              modelId: model.id,
              modelName: model.name,
              category: model.type,
              ...defaultParams,
              _parameterMetadata: paramDefinitions,
            };
            hasChanges = true;
          }
        }
      });

      // Remove configs for models that are no longer selected
      Object.keys(newConfigs).forEach((key) => {
        if (!selectedModelNames.includes(key)) {
          delete newConfigs[key];
          hasChanges = true;
        }
      });

      // Normalize is_primary: ensure only one model can be primary at a time
      let foundPrimary = false;
      const configEntries = Object.entries(newConfigs);

      // First pass: find the first primary model
      for (const [modelName, config] of configEntries) {
        const isPrimary = config["is_primary"] === true;
        if (isPrimary) {
          if (foundPrimary) {
            // This is a duplicate primary, set it to false
            newConfigs[modelName] = { ...config, is_primary: false };
            hasChanges = true;
          } else {
            foundPrimary = true;
          }
        }
      }

      if (
        hasChanges ||
        Object.keys(newConfigs).length !== Object.keys(existingConfigs).length
      ) {
        return {
          ...prev,
          model_configurations: newConfigs,
        };
      }

      return prev;
    });
  }, [mlModels, forecastingModelsField]); // Removed initialData from dependencies

  // Validate form data
  const validateForm = useCallback((): {
    isValid: boolean;
    firstErrorFieldId: string | null;
  } => {
    if (!manifest?.sections) return { isValid: true, firstErrorFieldId: null };

    const errors: Record<string, string> = {};

    manifest.sections.forEach((section) => {
      section.fields?.forEach((field) => {
        if (field.required) {
          const fieldValue = formData[field.id];
          const fieldId = field.id;

          // Check if field is editable (for edit mode)
          const isFieldEditable = isEditing
            ? (isSectionEditable(section.title) ||
                EDITABLE_FIELD_IDS.has(field.id)) &&
              !NON_EDITABLE_FIELD_IDS.has(field.id)
            : true;

          // Skip validation for non-editable fields in edit mode
          if (!isFieldEditable) return;

          // Validate based on field type
          if (field.type === "forecasting_models_selector") {
            if (!Array.isArray(fieldValue) || fieldValue.length === 0) {
              errors[fieldId] =
                `At least one forecasting model must be selected`;
            }
          } else if (field.type === "multi_select") {
            // For multi_select, check if it's a non-empty array
            if (!Array.isArray(fieldValue) || fieldValue.length === 0) {
              errors[fieldId] = `${field.label} is required`;
            }
          } else if (field.type === "dropdown") {
            // For dropdown, check if value is not empty
            if (
              !fieldValue ||
              fieldValue === "" ||
              fieldValue === null ||
              fieldValue === undefined
            ) {
              errors[fieldId] = `${field.label} is required`;
            }
          } else if (field.type === "text" || field.type === "number") {
            // For text and number, check if value is not empty
            if (
              fieldValue === "" ||
              fieldValue === null ||
              fieldValue === undefined
            ) {
              errors[fieldId] = `${field.label} is required`;
            }
            // For number fields, also check if it's a valid number when not empty
            if (
              field.type === "number" &&
              fieldValue !== "" &&
              fieldValue !== null &&
              fieldValue !== undefined
            ) {
              const numValue =
                typeof fieldValue === "string"
                  ? parseFloat(fieldValue)
                  : typeof fieldValue === "number"
                    ? fieldValue
                    : NaN;
              if (isNaN(numValue)) {
                errors[fieldId] = `${field.label} must be a valid number`;
              }
            }
          } else if (field.type === "toggle") {
            // Toggle fields are boolean, so they're always valid
            // But if required, we might want to check if it's explicitly set
            // For now, toggles are optional even if marked required
          }
        }
      });
    });

    setValidationErrors(errors);

    return {
      isValid: Object.keys(errors).length === 0,
      firstErrorFieldId:
        Object.keys(errors).length > 0 ? Object.keys(errors)[0] : null,
    };
  }, [formData, manifest, isEditing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form before submitting
    const validationResult = validateForm();
    if (!validationResult.isValid) {
      // Scroll to the first error field
      if (validationResult.firstErrorFieldId && manifest?.sections) {
        const firstErrorField = manifest.sections
          .flatMap((section) => section.fields || [])
          .find((field) => field.id === validationResult.firstErrorFieldId);

        if (firstErrorField) {
          const section = manifest.sections.find((s) =>
            s.fields?.some((f) => f.id === validationResult.firstErrorFieldId),
          );
          if (section) {
            scrollToSection(section.title, true);
          }
        }
      }
      return;
    }

    // Clear validation errors on successful validation
    setValidationErrors({});

    // Pass manifest sections to help with dynamic transformation
    const manifestSections = manifest?.sections?.map((section) => ({
      title: section.title,
      fields: section.fields?.map((field) => ({
        id: field.id,
        type: field.type,
        payload_key: (field as any).payload_key, // Include payload_key if present in manifest
        re_execution: (field as any).re_execution,
      })),
    }));

    // Compute re_execution flag:
    // - New sources always require re-execution (true)
    // - In edit mode, re_execution is true only if a field that has re_execution !== false was changed
    let reExecution = true;
    if (isEditing && initialData && manifest?.sections) {
      // Build a map of fieldId -> re_execution from the manifest
      const fieldReExecutionMap: Record<string, boolean> = {};
      manifest.sections.forEach((section) => {
        section.fields?.forEach((field) => {
          fieldReExecutionMap[field.id] = (field as any).re_execution !== false;
        });
      });

      reExecution = false;
      for (const key of Object.keys(formData)) {
        // If the field changed and is not marked re_execution: false, trigger re-execution
        if (
          hasValueChanged(initialData[key], formData[key]) &&
          fieldReExecutionMap[key] !== false
        ) {
          reExecution = true;
          break;
        }
      }
    }

    onSubmit({ ...formData, re_execution: reExecution }, manifestSections);
    // Dialog will be closed by parent component after successful submit
    // Form data will be reset when dialog closes (handled in useEffect)
    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const handleFieldChange = useCallback(
    (fieldId: string, value: any) => {
      // Clear validation error for this field when user changes it
      if (validationErrors[fieldId]) {
        setValidationErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors[fieldId];
          return newErrors;
        });
      }

      setFormData((prev) => {
        const prevValue = prev[fieldId];

        // For arrays, compare by content, not reference
        if (Array.isArray(prevValue) && Array.isArray(value)) {
          if (
            prevValue.length === value.length &&
            prevValue.every((item, index) => item === value[index])
          ) {
            return prev;
          }
        }
        // For objects (like model_configurations), do a shallow comparison
        else if (
          typeof prevValue === "object" &&
          prevValue !== null &&
          typeof value === "object" &&
          value !== null &&
          !Array.isArray(prevValue) &&
          !Array.isArray(value)
        ) {
          const prevObj = prevValue as Record<string, any>;
          const valObj = value as Record<string, any>;
          const prevKeys = Object.keys(prevObj);
          const valueKeys = Object.keys(valObj);
          if (
            prevKeys.length === valueKeys.length &&
            prevKeys.every((key) => prevObj[key] === valObj[key])
          ) {
            return prev;
          }
        }
        // For primitives, use strict equality
        else if (prevValue === value) {
          return prev;
        }

        // Auto-create default model configurations when forecasting_models changes
        if (fieldId === "forecasting_models" && Array.isArray(value)) {
          // Get available models (from API or hardcoded)
          const availableModels =
            forecastingModelsField?.apiConfig && mlModels.length > 0
              ? mlModels
              : [];

          // Get existing model configurations
          const existingConfigs =
            (prev.model_configurations as Record<string, ModelConfig>) || {};

          // Create default configs for newly selected models
          const newConfigs: Record<string, ModelConfig> = {
            ...existingConfigs,
          };

          value.forEach((modelName: string) => {
            const model = availableModels.find((m) => m.name === modelName);
            // Only create default config if it doesn't exist
            if (model && !newConfigs[model.name]) {
              // Convert default_parameters array to object format
              const paramDefinitions = model.default_parameters || [];
              const defaultParams: Record<string, any> = {};
              paramDefinitions.forEach((param: any) => {
                const key = param.id ?? param.label;
                defaultParams[key] = param.default;
              });

              if (model.name.toLowerCase() === "wma") {
                const ws = defaultParams["window_size"] ?? 3;
                defaultParams["weights"] = generateDefaultWeights(ws);
              }

              newConfigs[model.name] = {
                modelId: model.id,
                modelName: model.name,
                category: model.type,
                ...defaultParams,
                // Store metadata for UI rendering
                _parameterMetadata: paramDefinitions,
              };
            }
          });

          return {
            ...prev,
            [fieldId]: value,
            model_configurations: newConfigs,
          };
        }

        // Sync table_config adjustment keys when adjustment_count changes
        if (fieldId === "adjustment_count") {
          const count =
            typeof value === "number"
              ? value
              : typeof value === "string"
                ? parseInt(value, 10) || 0
                : 0;

          const currentConfig = (prev.table_config || {}) as TableConfigMapping;
          const updated = { ...currentConfig };

          (["historical_table", "future_table"] as const).forEach((tblKey) => {
            const cols = { ...(updated[tblKey] || {}) };

            // Remove numbered keys beyond the new count
            Object.keys(cols).forEach((k) => {
              if (/^adjustment_\d+$/.test(k)) {
                const idx = parseInt(k.split("_").pop()!, 10);
                if (idx >= count) delete cols[k];
              }
            });

            // Add missing numbered keys up to count
            for (let i = 0; i < count; i++) {
              const key = `adjustment_${i}`;
              if (!(key in cols)) cols[key] = "Adjustment";
            }

            updated[tblKey] = cols;
          });

          return {
            ...prev,
            [fieldId]: value,
            table_config: updated,
          };
        }

        return {
          ...prev,
          [fieldId]: value,
        };
      });
    },
    [forecastingModelsField, mlModels, validationErrors],
  );

  // Initialize expanded sections - expand first section by default (only once when dialog opens)
  useEffect(() => {
    if (open && manifest?.sections && !isInitialized.current) {
      const firstSection = manifest.sections[0]?.title;
      if (firstSection) {
        isInitialized.current = true;
        setExpandedSections([firstSection]);
        setActiveSection(firstSection);
      }
    }

    // Reset initialization when dialog closes
    if (!open) {
      isInitialized.current = false;
      setExpandedSections([]);
      setActiveSection("");
      setValidationErrors({}); // Clear validation errors when dialog closes
      // Reset form data to default when dialog closes and not editing (new form)
      if (!isEditing && Object.keys(defaultFormData).length > 0) {
        setFormData(defaultFormData);
      }
    }
  }, [open, manifest?.sections, isEditing, defaultFormData]);

  // Scroll to section when clicking sidebar item
  const scrollToSection = useCallback(
    (sectionTitle: string, shouldExpand: boolean = true) => {
      const sectionId = sectionTitle.toLowerCase().replace(/\s+/g, "-");
      const element = sectionRefs.current[sectionId];
      if (element && contentRef.current) {
        // Calculate offset for header
        const headerOffset = 30;
        const elementPosition = element.offsetTop;
        const offsetPosition = elementPosition - headerOffset;

        contentRef.current.scrollTo({
          top: offsetPosition,
          behavior: "smooth",
        });
        setActiveSection(sectionTitle);
        // Only expand the section if explicitly requested (e.g., from sidebar click)
        if (shouldExpand && !expandedSections.includes(sectionTitle)) {
          isProgrammaticUpdate.current = true;
          setExpandedSections((prev) => [...prev, sectionTitle]);
          // Reset flag after state update
          setTimeout(() => {
            isProgrammaticUpdate.current = false;
          }, 0);
        }
      }
    },
    [expandedSections],
  );

  // Handle scroll to detect active section and show/hide back to top
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;

      const scrollTop = contentRef.current.scrollTop;
      const scrollPosition = scrollTop + 100; // Offset for header

      // Show back to top button if scrolled down more than 200px
      setShowBackToTop(scrollTop > 200);

      Object.entries(sectionRefs.current).forEach(([, element]) => {
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (
            scrollPosition >= offsetTop &&
            scrollPosition < offsetTop + offsetHeight
          ) {
            const sectionTitle = Object.keys(sectionRefs.current).find(
              (key) => sectionRefs.current[key] === element,
            );
            if (sectionTitle) {
              const title =
                sectionTitle === INSIGHTS_SECTION_ID
                  ? INSIGHTS_SECTION_TITLE
                  : manifest?.sections?.find(
                      (s) =>
                        s.title.toLowerCase().replace(/\s+/g, "-") ===
                        sectionTitle,
                    )?.title;
              if (title && title !== activeSection) {
                setActiveSection(title);
              }
            }
          }
        }
      });
    };

    const contentElement = contentRef.current;
    if (contentElement) {
      contentElement.addEventListener("scroll", handleScroll);
      // Check initial scroll position
      handleScroll();
      return () => contentElement.removeEventListener("scroll", handleScroll);
    }
  }, [activeSection, manifest?.sections]);

  const handleAccordionChange = useCallback((value: string | string[]) => {
    // Ignore if this is a programmatic update (from scrollToSection)
    if (isProgrammaticUpdate.current) {
      return;
    }

    const values = Array.isArray(value) ? value : value ? [value] : [];

    // Simply update the state - no scrolling needed
    // The accordion is already visible when user clicks the trigger
    setExpandedSections(values);
  }, []);

  const scrollToTop = () => {
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: "smooth" });
      setActiveSection("");
    }
  };

  const renderField = useCallback(
    (field: any, sectionTitle: string) => {
      const fieldValue = formData[field.id];
      const isFieldEditable = isEditing
        ? (isSectionEditable(sectionTitle) ||
            EDITABLE_FIELD_IDS.has(field.id)) &&
          !NON_EDITABLE_FIELD_IDS.has(field.id)
        : true;

      // For text and number fields
      if (field.type === "text" || field.type === "number") {
        const error = validationErrors[field.id];
        return (
          <DebouncedField
            key={field.id}
            field={field}
            value={fieldValue}
            onChange={(value) => handleFieldChange(field.id, value)}
            isDisabled={!isFieldEditable}
            error={error}
          />
        );
      }

      // For dropdown fields
      if (field.type === "dropdown") {
        // Convert value to string to ensure it matches dropdown option values
        // This handles the case where API returns numbers (e.g., month_from_which_year_starts_from: 1)
        // but dropdown options use string values (e.g., "1")
        const stringValue =
          fieldValue !== undefined && fieldValue !== null
            ? String(fieldValue)
            : "";
        const error = validationErrors[field.id];
        // Use dynamic options if available, otherwise fallback to static options
        const dropdownOptions =
          allDynamicOptions[field.id] || field.options || [];
        return (
          <div key={field.id} className="space-y-2">
            <InputWithLabel
              label={field.label}
              type="dropdown"
              isRequired={field.required}
              tooltip={field.tool_tip}
              placeholder={field.placeholder}
              options={dropdownOptions}
              value={stringValue}
              onChange={(value) => handleFieldChange(field.id, value)}
              className={
                error ? "bg-transparent border-red-500" : "bg-transparent"
              }
              showLabel={true}
              isDisabled={!isFieldEditable}
            />
            {error && (
              <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
            )}
          </div>
        );
      }

      // For toggle fields
      if (field.type === "toggle") {
        return (
          <InputWithLabel
            key={field.id}
            label={field.label}
            type="toggle"
            tooltip={field.tool_tip}
            value={fieldValue ?? field.default ?? false}
            onChange={(value) => handleFieldChange(field.id, value)}
            showLabel={true}
            isDisabled={!isFieldEditable}
          />
        );
      }

      // For forecasting models selector
      if (field.type === "forecasting_models_selector") {
        const selectedModels = Array.isArray(formData[field.id])
          ? (formData[field.id] as string[])
          : [];
        const fieldWithModels = field as Field & {
          models?: Array<{
            id: string;
            name: string;
            category: "Statistical" | "ML" | "Hybrid";
          }>;
          apiConfig?: {
            apiEndpoint: string;
            method?: "GET" | "POST";
            headers?: Record<string, string>;
            requestBody?: Record<string, any>;
          };
        };
        const modelsToUse =
          fieldWithModels.apiConfig && mlModels.length > 0 ? mlModels : [];

        // Find model_configuration field to get configurations
        // Use manifest field id if available, otherwise fallback to hardcoded "model_configurations"
        const modelConfigFieldId =
          manifest?.sections
            ?.find((s) =>
              s.fields?.some((f) => f.type === "model_configuration"),
            )
            ?.fields?.find((f) => f.type === "model_configuration")?.id ||
          "model_configurations";
        const configurations = Array.isArray(formData[modelConfigFieldId])
          ? {}
          : (formData[modelConfigFieldId] as Record<string, ModelConfig>) || {};

        const modelError = validationErrors[field.id];
        return (
          <div key={field.id} className="space-y-2">
            <ForecastingModelsSelector
              modelError={modelError}
              models={modelsToUse}
              value={selectedModels}
              onChange={(value) => {
                handleFieldChange(field.id, value);
              }}
              description={field.description}
              disabled={!isFieldEditable}
              configurations={configurations}
              onConfigurationChange={(configs) => {
                handleFieldChange(modelConfigFieldId, configs);
              }}
              customLogicConfigEndpoint="/type-configs"
              customItemsConfigEndpoint="/items"
            />
          </div>
        );
      }

      // For model configuration - now handled inline in forecasting_models_selector
      // This field is kept for data structure but not rendered separately
      if (field.type === "model_configuration") {
        // Configuration is now integrated into the forecasting_models_selector
        // This field still exists in formData for saving, but UI is handled in selector
        return null;
      }

      // For table config fields
      if (field.type === "table_config") {
        const isValidTableConfig = (v: any): v is TableConfigMapping =>
          v != null &&
          typeof v === "object" &&
          !Array.isArray(v) &&
          (v.historical_table !== undefined || v.future_table !== undefined);

        const manifestDefault = (field.default || {
          historical_table: {},
          future_table: {},
        }) as TableConfigMapping;

        // Merge manifest default with saved value so that new keys added to the
        // manifest are backfilled for existing records while preserving saved labels.
        const tableConfig: TableConfigMapping = isValidTableConfig(fieldValue)
          ? {
              historical_table: {
                ...manifestDefault.historical_table,
                ...fieldValue.historical_table,
              },
              future_table: {
                ...manifestDefault.future_table,
                ...fieldValue.future_table,
              },
            }
          : manifestDefault;
        const adjCfg =
          field.adjustment_config ||
          ({} as Partial<NonNullable<Field["adjustment_config"]>>);
        const adjSectionLabel = adjCfg.section_label || "Adjustment Columns";
        const adjDefaultNewLabel = adjCfg.default_new_label || "Adjustment";

        const TABLE_LABELS: Record<string, string> = {
          historical_table: "Historical Table",
          future_table: "Future Table",
        };

        const isNumberedAdjustmentKey = (key: string) =>
          /^adjustment_\d+$/.test(key);

        const handleTableFieldChange = (
          tableKey: string,
          columnKey: string,
          newLabel: string,
        ) => {
          const updated = { ...tableConfig };
          updated[tableKey as keyof TableConfigMapping] = {
            ...updated[tableKey as keyof TableConfigMapping],
            [columnKey]: newLabel,
          };
          handleFieldChange(field.id, updated);
        };

        // Derive adjustment count from the form data field
        const adjCount =
          typeof formData.adjustment_count === "number"
            ? formData.adjustment_count
            : typeof formData.adjustment_count === "string"
              ? parseInt(formData.adjustment_count, 10) || 0
              : 0;

        return (
          <div key={field.id} className="space-y-5">
            {Object.entries(TABLE_LABELS).map(([tableKey, tableLabel]) => {
              const columns =
                tableConfig[tableKey as keyof TableConfigMapping] || {};
              const staticEntries = Object.entries(columns).filter(
                ([key]) =>
                  key !== "adjustments" && !isNumberedAdjustmentKey(key),
              );

              // Build ordered list of adjustment entries: "adjustments" first, then adjustment_0..N-1
              const adjustmentEntries: [string, string][] = [
                [
                  "adjustments",
                  columns["adjustments"] ?? "Adjustment / Coverage",
                ],
              ];
              for (let i = 0; i < adjCount; i++) {
                const key = `adjustment_${i}`;
                adjustmentEntries.push([
                  key,
                  columns[key] ?? adjDefaultNewLabel,
                ]);
              }

              return (
                <div key={tableKey} className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {tableLabel}
                  </h4>

                  {/* Static columns */}
                  <div className="grid grid-cols-2 gap-3">
                    {staticEntries.map(([columnKey, columnLabel]) => (
                      <div key={columnKey} className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          {columnKey.replace(/_/g, " ")}
                        </label>
                        <Input
                          type="text"
                          value={columnLabel}
                          className="bg-transparent text-sm"
                          disabled={!isFieldEditable}
                          onChange={(e) =>
                            handleTableFieldChange(
                              tableKey,
                              columnKey,
                              e.target.value,
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {/* Adjustment columns */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      {adjSectionLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {adjustmentEntries.map(([columnKey, columnLabel]) => (
                        <div key={columnKey} className="space-y-1">
                          <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {columnKey.replace(/_/g, " ")}
                          </label>
                          <Input
                            type="text"
                            value={columnLabel}
                            className="bg-transparent text-sm"
                            disabled={!isFieldEditable}
                            onChange={(e) =>
                              handleTableFieldChange(
                                tableKey,
                                columnKey,
                                e.target.value,
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      }

      // For multi-select fields
      if (field.type === "multi_select") {
        const selectedValues = Array.isArray(fieldValue)
          ? fieldValue
          : field.default || [];
        const error = validationErrors[field.id];
        // Use dynamic options if available, otherwise fallback to static options from manifest
        const multiSelectOptions =
          allDynamicOptions[field.id] || field.options || [];
        return (
          <div key={field.id} className="space-y-2">
            <InputWithLabel
              label={field.label}
              type="multi_select"
              isRequired={field.required}
              tooltip={field.tool_tip}
              placeholder={field.placeholder}
              options={multiSelectOptions}
              value={selectedValues}
              onChange={(value) => handleFieldChange(field.id, value)}
              className={
                error ? "bg-transparent border-red-500" : "bg-transparent"
              }
              showLabel={true}
              isDisabled={!isFieldEditable}
            />
            {error && (
              <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
            )}
          </div>
        );
      }

      return null;
    },
    [
      formData,
      isEditing,
      handleFieldChange,
      mlModels,
      manifest,
      validationErrors,
      allDynamicOptions,
    ],
  );

  if (isManifestLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="lg"
          className="max-h-[90vh] overflow-y-auto"
          closeOnClickOutside={false}
        >
          <DialogHeader className=" border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing
                ? hasUpdateDemandSourcePermission
                  ? "Edit Demand Source"
                  : "View Demand Source"
                : "Add Demand Source"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">Loading form configuration...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!manifest) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="lg"
          className="max-h-[90vh] overflow-y-auto pb-0"
          closeOnClickOutside={false}
        >
          <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing
                ? hasUpdateDemandSourcePermission
                  ? "Edit Demand Source"
                  : "View Demand Source"
                : "Add Demand Source"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">
              Form configuration not available. Please try again later.
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        className="max-h-[90vh] p-0 flex flex-col overflow-hidden"
        closeOnClickOutside={false}
      >
        <DialogHeader className="pb-4 px-6 pt-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <DialogTitle className="text-xl font-semibold">
            {isEditing
              ? hasUpdateDemandSourcePermission
                ? "Edit Demand Source"
                : "View Demand Source"
              : "Add Demand Source"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Sidebar Navigation */}
          <div className="w-64 border-r border-gray-200 dark:border-gray-700 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto min-h-0">
              <nav className="space-y-1 ">
                {/* Data Quality Insights - only when response has data */}
                {showDataQualityInsights && (
                  <button
                    type="button"
                    onClick={() =>
                      scrollToSection(INSIGHTS_SECTION_TITLE, true)
                    }
                    className={cn(
                      "w-full text-left py-2.5 text-sm font-medium rounded-md transition-colors",
                      activeSection === INSIGHTS_SECTION_TITLE
                        ? "text-blue-600 dark:text-blue-400"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {activeSection === INSIGHTS_SECTION_TITLE && (
                        <span className="text-blue-600 dark:text-blue-400">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}

                      <span className="uppercase tracking-wide">
                        {INSIGHTS_SECTION_TITLE}
                      </span>
                    </div>
                  </button>
                )}
                {manifest.sections?.map((section, index) => {
                  const isActive = activeSection === section.title;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => scrollToSection(section.title, true)}
                      className={cn(
                        "w-full text-left  py-2.5 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? " text-blue-600 dark:text-blue-400  "
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {isActive && (
                          <span className="text-blue-600 dark:text-blue-400">
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        )}
                        <span className="uppercase tracking-wide">
                          {section.title}
                        </span>
                        <InfoIcon
                          infoTag={SECTION_DOC_IDS[section.title.toLowerCase()]}
                          size={12}
                        />
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
            {/* Back to Top Link - only show when scrolled down */}
            {showBackToTop && (
              <div className=" px-3 py-4">
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="w-full text-left text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 flex items-center gap-2 transition-colors"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span> Back to the Top</span>
                </button>
              </div>
            )}
          </div>

          {/* Main Content Area with Accordion */}
          <div
            ref={contentRef}
            className="flex-1 overflow-y-auto px-6 py-4 min-h-0"
          >
            <form onSubmit={handleSubmit} className="space-y-4 pb-0">
              <Accordion
                type="multiple"
                value={expandedSections}
                onValueChange={handleAccordionChange}
                className="w-full"
              >
                {/* Data Quality Insights - only when response has data */}
                {showDataQualityInsights && (
                  <div
                    ref={(el) => {
                      sectionRefs.current[INSIGHTS_SECTION_ID] = el;
                    }}
                    className="mb-2"
                  >
                    <AccordionItem
                      value={INSIGHTS_SECTION_TITLE}
                      className="border bg-sidebar p-1 px-3 border-sidebar-border rounded-lg dark:border-gray-700"
                    >
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                            {INSIGHTS_SECTION_TITLE}
                          </h3>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="pt-2">
                          <DataQualityInsightsSection
                            checks={dataQualityResponse?.data ?? []}
                            isLoading={isLoadingDataQuality}
                            error={dataQualityError ?? null}
                          />
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </div>
                )}
                {manifest.sections?.map((section, sectionIndex) => {
                  const sectionId = section.title
                    .toLowerCase()
                    .replace(/\s+/g, "-");
                  const isLastSection =
                    sectionIndex === (manifest.sections?.length ?? 0) - 1;

                  return (
                    <div
                      key={sectionIndex}
                      ref={(el) => {
                        sectionRefs.current[sectionId] = el;
                      }}
                    >
                      <AccordionItem
                        value={section.title}
                        className={cn(
                          "border bg-sidebar p-1 px-3 border-sidebar-border rounded-lg dark:border-gray-700",
                          !isLastSection && "mb-2",
                        )}
                      >
                        <AccordionTrigger className=" hover:no-underline">
                          <div className="flex items-center gap-2 ">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                              {section.title}
                            </h3>
                            <InfoIcon
                              infoTag={
                                SECTION_DOC_IDS[section.title.toLowerCase()]
                              }
                              size={12}
                            />
                          </div>
                        </AccordionTrigger>
                        <AccordionContent
                          className={isLastSection ? "[&>div]:pb-0" : ""}
                        >
                          <div className="space-y-4 pt-2">
                            {section.fields?.map((field) =>
                              renderField(field, section.title),
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </div>
                  );
                })}
              </Accordion>
            </form>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 justify-end flex-shrink-0 border-t border-gray-200 dark:border-gray-700">
          <Button
            type="button"
            variant="ghost"
            onClick={handleCancel}
            className="min-w-[100px]"
          >
            Cancel
          </Button>
          {(hasUpdateDemandSourcePermission ||
            hasCreateDemandSourcePermission) && (
            <Button
              type="button"
              className="min-w-[140px] shadow-sm"
              onClick={handleSubmit}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
