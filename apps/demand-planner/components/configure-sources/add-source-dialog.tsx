"use client";

import { MainResponse } from "@/hooks/data-fetching/types";
import { useMLModels } from "@/hooks/data-fetching/useMLModels";
import {
  Field,
  useSourceManifest,
} from "@/hooks/data-fetching/useSourceManifest";
import { get, post } from "@/lib/http-client";
import { cn } from "@/lib/utils";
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
import { ArrowRight, ArrowUp, HelpCircle, Save } from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ForecastingModelsSelector, {
  ModelConfig,
} from "./forecasting-models-selector";

export interface DemandSourceFormData {
  [key: string]: string | boolean | string[] | Record<string, ModelConfig>;
}

export interface ManifestSection {
  title: string;
  fields?: Array<{
    id: string;
    type?: string;
    payload_key?: string; // Optional explicit payload key mapping
  }>;
}

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: DemandSourceFormData,
    manifestSections?: ManifestSection[]
  ) => void;
  initialData?: DemandSourceFormData;
  isEditing?: boolean;
}

// Helper function to check if a section is editable when editing
const isSectionEditable = (sectionTitle: string): boolean => {
  const titleLower = sectionTitle.toLowerCase();
  return (
    titleLower.includes("forecasting parameter") ||
    titleLower.includes("adjustment setting") ||
    titleLower.includes("forecasting model") ||
    titleLower.includes("model configuration") ||
    titleLower.includes("accuracy metrics")
  );
};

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
    value !== undefined && value !== null && value !== "" ? String(value) : ""
  );
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
    setInputString(
      value !== undefined && value !== null && value !== "" ? String(value) : ""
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
    [onChange]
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

export default function AddSourceDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isEditing = false,
}: AddSourceDialogProps) {
  const { data: manifestData, isLoading: isManifestLoading } =
    useSourceManifest();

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
          (field.type === "dropdown" || field.type === "multi_select")
      );
  }, [manifest]);

  // Find forecasting_models field to get apiConfig (special handling)
  const forecastingModelsField = useMemo(() => {
    return manifest?.sections
      ?.flatMap((section) => section.fields || [])
      .find(
        (field) =>
          field.id === "forecasting_models" &&
          field.type === "forecasting_models_selector"
      );
  }, [manifest]);

  // Fetch ML models from API if apiConfig is present
  const { data: mlModels = [] } = useMLModels(
    forecastingModelsField?.apiConfig,
    { enabled: !!forecastingModelsField?.apiConfig }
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
              }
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
              item.name || item.label || item.id || JSON.stringify(item)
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
    if (initialData) return initialData;
    return defaultFormData;
  });
  // Update form data when manifest loads or initialData changes
  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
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
            ? isSectionEditable(section.title)
            : true;

          // Skip validation for non-editable fields in edit mode
          if (!isFieldEditable) return;

          // Validate based on field type
          if (field.type === "multi_select") {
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
            s.fields?.some((f) => f.id === validationResult.firstErrorFieldId)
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
      })),
    }));
    onSubmit(formData, manifestSections);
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
          const prevKeys = Object.keys(prevValue);
          const valueKeys = Object.keys(value);
          if (
            prevKeys.length === valueKeys.length &&
            prevKeys.every((key) => prevValue[key] === value[key])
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

        return {
          ...prev,
          [fieldId]: value,
        };
      });
    },
    [forecastingModelsField, mlModels, validationErrors]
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
    [expandedSections]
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
              (key) => sectionRefs.current[key] === element
            );
            if (sectionTitle) {
              const title = manifest?.sections?.find(
                (s) =>
                  s.title.toLowerCase().replace(/\s+/g, "-") === sectionTitle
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
        ? isSectionEditable(sectionTitle)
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
              s.fields?.some((f) => f.type === "model_configuration")
            )
            ?.fields?.find((f) => f.type === "model_configuration")?.id ||
          "model_configurations";
        const configurations = Array.isArray(formData[modelConfigFieldId])
          ? {}
          : (formData[modelConfigFieldId] as Record<string, ModelConfig>) || {};

        return (
          <div key={field.id} className="space-y-2">
            <ForecastingModelsSelector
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
    ]
  );

  if (isManifestLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto">
          <DialogHeader className=" border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing ? "Edit Demand Source" : "Add Demand Source"}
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
        <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto pb-0">
          <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing ? "Edit Demand Source" : "Add Demand Source"}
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
      >
        <DialogHeader className="pb-4 px-6 pt-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <DialogTitle className="text-xl font-semibold">
            {isEditing ? "View Demand Source" : "Add Demand Source"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Sidebar Navigation */}
          <div className="w-64 border-r border-gray-200 dark:border-gray-700 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto min-h-0">
              <nav className="space-y-1 ">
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
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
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
                          !isLastSection && "mb-2"
                        )}
                      >
                        <AccordionTrigger className=" hover:no-underline">
                          <div className="flex items-center gap-2 ">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                              {section.title}
                            </h3>
                            {section.tool_tip && (
                              <Tooltip message={section.tool_tip}>
                                <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help" />
                              </Tooltip>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent
                          className={isLastSection ? "[&>div]:pb-0" : ""}
                        >
                          <div className="space-y-4 pt-2">
                            {section.fields?.map((field) =>
                              renderField(field, section.title)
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
          <Button
            type="button"
            className="min-w-[140px] shadow-sm"
            onClick={handleSubmit}
          >
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
