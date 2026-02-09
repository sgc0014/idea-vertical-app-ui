"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import InputWithLabel from "@workspace/ui/components/input-with-label";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import CustomLogicConfiguration from "./custom-logic-configuration";
import CustomItemsConfiguration from "./custom-items-configuration";

export interface ParameterDefinition {
  id?: string;
  label: string;
  min?: number;
  max?: number;
  default: any;
  type: "number" | "string" | "boolean" | "dropdown" | "toggle";
}

export interface ModelConfig {
  modelId: string;
  modelName: string;
  category: string;
  seasonality?: number;
  trend?: "Additive" | "Multiplicative";
  // Additional parameters from default_parameters (alpha, beta, gamma, window, etc.)
  [key: string]: any;
  // Metadata about parameters for UI rendering
  _parameterMetadata?: ParameterDefinition[];
}

interface ModelConfigurationProps {
  selectedModels: Array<{
    id: string;
    name: string;
    type: string;
    default_parameters?: ParameterDefinition[] | null;
    customConfigEndpoint?: string; // Optional endpoint for custom_logic type configurations
  }>;
  configurations: Record<string, ModelConfig>;
  onChange: (configurations: Record<string, ModelConfig>) => void;
  description?: string;
  disabled?: boolean;
  // Optional: Global endpoint pattern for custom_logic configs
  // If provided, will be used as fallback: `${customLogicConfigEndpoint}/${modelId}`
  customLogicConfigEndpoint?: string;
  // Optional: Global endpoint pattern for custom items configs
  customItemsConfigEndpoint?: string;
}

export default function ModelConfiguration({
  selectedModels,
  configurations,
  onChange,
  description,
  disabled = false,
  customLogicConfigEndpoint,
  customItemsConfigEndpoint,
}: ModelConfigurationProps) {
  const [expandedModels, setExpandedModels] = useState<Set<string>>(
    new Set(selectedModels.map((m) => m.id))
  );

  // Use ref to store latest configurations to avoid dependency issues
  const configurationsRef = useRef(configurations);
  useEffect(() => {
    configurationsRef.current = configurations;
  }, [configurations]);

  // Sync expandedModels with selectedModels - only add new models, don't remove
  useEffect(() => {
    setExpandedModels((prev) => {
      const newSet = new Set(prev);
      selectedModels.forEach((model) => {
        if (!newSet.has(model.id)) {
          newSet.add(model.id);
        }
      });
      return newSet;
    });
  }, [selectedModels]);

  const toggleExpanded = (modelId: string) => {
    const newExpanded = new Set(expandedModels);
    if (newExpanded.has(modelId)) {
      newExpanded.delete(modelId);
    } else {
      newExpanded.add(modelId);
    }
    setExpandedModels(newExpanded);
  };

  const updateModelConfig = useCallback(
    (modelId: string, field: string, value: any) => {
      const model = selectedModels.find((m) => m.id === modelId);
      if (!model) return;

      // Create default config using default_parameters array if available
      const paramDefinitions = model.default_parameters || [];
      const defaultParams: Record<string, any> = {};
      paramDefinitions.forEach((param) => {
        defaultParams[param.label] = param.default;
      });

      const defaultConfig: ModelConfig = {
        modelId,
        modelName: model.name,
        category: model.type,
        ...defaultParams,
        _parameterMetadata: paramDefinitions,
      };
      const currentConfig =
        configurationsRef.current[model.name] || defaultConfig;

      // Only update if the value actually changed
      if (currentConfig[field] === value) return;

      // Handle is_primary constraint: only one model can be primary at a time
      const isPrimaryField = field === "is_primary";
      const updatedConfigs = { ...configurationsRef.current };

      if (isPrimaryField && value === true) {
        // Set all other models' is_primary to false
        selectedModels.forEach((m) => {
          if (m.id !== modelId) {
            const otherParamDefinitions = m.default_parameters || [];
            const otherDefaultParams: Record<string, any> = {};
            otherParamDefinitions.forEach((param) => {
              const key = param.id ?? param.label;
              otherDefaultParams[key] = param.default;
            });

            const otherModelConfig = updatedConfigs[m.name] || {
              modelId: m.id,
              modelName: m.name,
              category: m.type,
              ...otherDefaultParams,
            };

            // Set is_primary to false for other models
            const updatedOtherConfig = { ...otherModelConfig };
            updatedOtherConfig["is_primary"] = false;

            updatedConfigs[m.name] = updatedOtherConfig;
          }
        });
      }

      const updatedConfig: ModelConfig = {
        ...currentConfig,
        [field]: value,
        // Preserve metadata if it exists
        _parameterMetadata: currentConfig._parameterMetadata,
      };

      updatedConfigs[model.name] = updatedConfig;

      onChange(updatedConfigs);
    },
    [selectedModels, onChange]
  );

  if (selectedModels.length === 0) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
          No models selected. Please select forecasting models first.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {description}
        </p>
      )}
      <div className="space-y-3">
        {selectedModels.map((model) => {
          const isExpanded = expandedModels.has(model.id);
          // Create default config using default_parameters array if available
          const paramDefinitions = model.default_parameters || [];

          // Convert parameter definitions array to object format
          const defaultParams: Record<string, any> = {};
          paramDefinitions.forEach((param) => {
            defaultParams[param.label] = param.default;
          });

          const defaultConfig: ModelConfig = {
            modelId: model.id,
            modelName: model.name,
            category: model.type,
            ...defaultParams,
            // Store metadata for UI rendering
            _parameterMetadata: paramDefinitions,
          };
          const config = configurations[model.name] || defaultConfig;

          return (
            <div
              key={model.id}
              className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              {/* Header */}
              <button
                type="button"
                onClick={() => !disabled && toggleExpanded(model.id)}
                disabled={disabled}
                className={cn(
                  "w-full flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 transition-colors",
                  disabled
                    ? "cursor-not-allowed opacity-60"
                    : "hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 flex items-center justify-center">
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-gray-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-gray-500" />
                    )}
                  </div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {model.name.charAt(0).toUpperCase() +
                      model.name.toLowerCase().slice(1)}{" "}
                    (
                    {model.type.charAt(0).toUpperCase() +
                      model.type.toLowerCase().slice(1)}
                    )
                  </div>
                </div>
              </button>

              {/* Configuration Fields */}
              {isExpanded && (
                <div className="p-4 space-y-4 bg-white dark:bg-gray-900">
                  {(() => {
                    // Check if this is a CUSTOM type model that needs special configuration
                    const isCustomType = model.type?.toUpperCase() === "CUSTOM";
                    const customConfigEndpoint =
                      model.customConfigEndpoint ||
                      (isCustomType && customLogicConfigEndpoint
                        ? `${customLogicConfigEndpoint}`
                        : undefined);
                    const customItemsEndpoint =
                      isCustomType && customItemsConfigEndpoint
                        ? `${customItemsConfigEndpoint}`
                        : undefined;

                    // Use parameter metadata from config or model
                    const paramDefinitions =
                      config._parameterMetadata ||
                      model.default_parameters ||
                      [];

                    // For CUSTOM type models, show both standard parameters and type configuration
                    if (isCustomType && customConfigEndpoint) {
                      return (
                        <div className="space-y-6">
                          {/* Standard parameters */}
                          {paramDefinitions.length > 0 ? (
                            <div className="space-y-4">
                              {paramDefinitions.map((paramDef) => {
                                const paramKey = paramDef.id ?? paramDef.label;
                                const paramValue = config[paramKey] ?? paramDef.default;

                                // Handle number type
                                if (paramDef.type === "number") {
                                  const defaultValue =
                                    typeof paramValue === "number"
                                      ? paramValue
                                      : paramDef.default;
                                  const isDecimal =
                                    (typeof defaultValue === "number" &&
                                      defaultValue % 1 !== 0) ||
                                    (typeof paramDef.default === "number" &&
                                      paramDef.default % 1 !== 0) ||
                                    (paramDef.min !== undefined &&
                                      paramDef.min % 1 !== 0) ||
                                    (paramDef.max !== undefined &&
                                      paramDef.max % 1 !== 0) ||
                                    (paramDef.max !== undefined &&
                                      paramDef.min !== undefined &&
                                      paramDef.max - paramDef.min < 1 &&
                                      paramDef.max <= 1);

                                  if (isDecimal) {
                                    let step = 0.01;
                                    if (
                                      paramDef.min !== undefined &&
                                      paramDef.max !== undefined
                                    ) {
                                      const range = paramDef.max - paramDef.min;
                                      if (range <= 0.01) {
                                        step = 0.001;
                                      } else if (range <= 0.1) {
                                        step = 0.01;
                                      } else if (range <= 1) {
                                        step = 0.01;
                                      } else {
                                        step = 0.01;
                                      }
                                    } else {
                                      const defaultStr =
                                        paramDef.default?.toString() || "0";
                                      const decimalPlaces = defaultStr.includes(".")
                                        ? defaultStr.split(".")[1].length
                                        : 0;
                                      const currentValueStr =
                                        paramValue?.toString() || "";
                                      const currentDecimalPlaces =
                                        currentValueStr.includes(".")
                                          ? currentValueStr.split(".")[1].length
                                          : 0;
                                      const maxDecimalPlaces = Math.max(
                                        decimalPlaces,
                                        currentDecimalPlaces
                                      );
                                      step =
                                        maxDecimalPlaces > 2
                                          ? 0.001
                                          : maxDecimalPlaces >= 1
                                            ? 0.01
                                            : 0.1;
                                    }

                                    return (
                                      <div key={paramKey} className="space-y-2">
                                        <Label className="text-sm font-medium text-text">
                                          {paramDef.label}
                                        </Label>
                                        <Input
                                          type="number"
                                          value={
                                            paramValue?.toString() ||
                                            paramDef.default?.toString() ||
                                            ""
                                          }
                                          onChange={(e) => {
                                            if (!disabled) {
                                              const numValue = parseFloat(
                                                e.target.value
                                              );
                                              updateModelConfig(
                                                model.id,
                                                paramKey,
                                                isNaN(numValue)
                                                  ? paramDef.default
                                                  : numValue
                                              );
                                            }
                                          }}
                                          min={paramDef.min}
                                          max={paramDef.max}
                                          step={step}
                                          className="bg-transparent"
                                          placeholder={paramDef.default?.toString() || ""}
                                          disabled={disabled}
                                        />
                                      </div>
                                    );
                                  }

                                  return (
                                    <InputWithLabel
                                      key={paramKey}
                                      label={paramDef.label}
                                      type="number"
                                      value={paramValue?.toString() || ""}
                                      onChange={(value) => {
                                        if (!disabled) {
                                          const numValue = parseFloat(value);
                                          updateModelConfig(
                                            model.id,
                                            paramKey,
                                            isNaN(numValue)
                                              ? paramDef.default
                                              : numValue
                                          );
                                        }
                                      }}
                                      min={paramDef.min}
                                      max={paramDef.max}
                                      className="bg-transparent"
                                      showLabel={true}
                                      isDisabled={disabled}
                                    />
                                  );
                                }

                                // Handle other types (boolean, string, dropdown)
                                if (paramDef.type === "boolean" || paramDef.type === "toggle") {
                                  return (
                                    <InputWithLabel
                                      key={paramKey}
                                      label={paramDef.label}
                                      type="toggle"
                                      value={paramValue ?? paramDef.default ?? false}
                                      onChange={(value) => {
                                        if (!disabled) {
                                          updateModelConfig(model.id, paramKey, value);
                                        }
                                      }}
                                      showLabel={true}
                                      isDisabled={disabled}
                                    />
                                  );
                                }

                                if (paramDef.type === "dropdown") {
                                  if (paramKey.toLowerCase() === "trend") {
                                    return (
                                      <InputWithLabel
                                        key={paramKey}
                                        label={paramDef.label}
                                        type="dropdown"
                                        value={paramValue || "Additive"}
                                        onChange={(value) => {
                                          if (!disabled) {
                                            updateModelConfig(
                                              model.id,
                                              paramKey,
                                              value as "Additive" | "Multiplicative"
                                            );
                                          }
                                        }}
                                        options={[
                                          { value: "Additive", label: "Additive" },
                                          {
                                            value: "Multiplicative",
                                            label: "Multiplicative",
                                          },
                                        ]}
                                        className="bg-transparent"
                                        showLabel={true}
                                        isDisabled={disabled}
                                      />
                                    );
                                  }
                                }

                                return (
                                  <InputWithLabel
                                    key={paramKey}
                                    label={paramDef.label}
                                    type="text"
                                    value={paramValue?.toString() || ""}
                                    onChange={(value) => {
                                      if (!disabled) {
                                        updateModelConfig(model.id, paramKey, value);
                                      }
                                    }}
                                    className="bg-transparent"
                                    showLabel={true}
                                    isDisabled={disabled}
                                  />
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                              No parameters to configure for this model.
                            </p>
                          )}

                          {/* Custom Logic Type Configuration */}
                          {customConfigEndpoint && (
                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                              <CustomLogicConfiguration
                                modelId={model.id}
                                endpoint={customConfigEndpoint}
                                disabled={disabled}
                                description="Configure type-specific alpha values for custom logic model."
                              />
                            </div>
                          )}

                          {/* Custom Items Configuration */}
                          {customItemsEndpoint && (
                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                              <CustomItemsConfiguration
                                modelId={model.id}
                                endpoint={customItemsEndpoint}
                                customLogicConfigEndpoint={customConfigEndpoint}
                                disabled={disabled}
                                description="Configure item-specific alpha values for custom logic model."
                              />
                            </div>
                          )}
                        </div>
                      );
                    }

                    // If no parameters exist, show message
                    if (paramDefinitions.length === 0) {
                      return (
                        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                          No parameters to configure for this model.
                        </p>
                      );
                    }

                    // Render parameters based on their definitions
                    return paramDefinitions.map((paramDef) => {
                      const paramKey = paramDef.id ?? paramDef.label;
                      const paramValue = config[paramKey] ?? paramDef.default;

                      // Handle dropdown type
                      if (paramDef.type === "dropdown") {
                        // For trend or other dropdowns, we might need to handle differently
                        // For now, assume it's trend if label is "trend"
                        if (paramKey.toLowerCase() === "trend") {
                          return (
                            <InputWithLabel
                              key={paramKey}
                              label={paramDef.label}
                              type="dropdown"
                              value={paramValue || "Additive"}
                              onChange={(value) => {
                                if (!disabled) {
                                  updateModelConfig(
                                    model.id,
                                    paramKey,
                                    value as "Additive" | "Multiplicative"
                                  );
                                }
                              }}
                              options={[
                                { value: "Additive", label: "Additive" },
                                {
                                  value: "Multiplicative",
                                  label: "Multiplicative",
                                },
                              ]}
                              className="bg-transparent"
                              showLabel={true}
                              isDisabled={disabled}
                            />
                          );
                        }
                        // Handle other dropdown types if needed
                      }

                      // Handle number type
                      if (paramDef.type === "number") {
                        // Check if this is a decimal value (has fractional part or min/max suggests decimals)
                        const defaultValue =
                          typeof paramValue === "number"
                            ? paramValue
                            : paramDef.default;
                        const isDecimal =
                          (typeof defaultValue === "number" &&
                            defaultValue % 1 !== 0) ||
                          (typeof paramDef.default === "number" &&
                            paramDef.default % 1 !== 0) ||
                          (paramDef.min !== undefined &&
                            paramDef.min % 1 !== 0) ||
                          (paramDef.max !== undefined &&
                            paramDef.max % 1 !== 0) ||
                          (paramDef.max !== undefined &&
                            paramDef.min !== undefined &&
                            paramDef.max - paramDef.min < 1 &&
                            paramDef.max <= 1);

                        // For decimal values, use regular Input to preserve precision
                        if (isDecimal) {
                          // Determine appropriate step based on the default value or range
                          // Use a more flexible step calculation that allows finer increments
                          let step = 0.01; // Default to 0.01 for better flexibility with decimal values

                          if (
                            paramDef.min !== undefined &&
                            paramDef.max !== undefined
                          ) {
                            const range = paramDef.max - paramDef.min;
                            if (range <= 0.01) {
                              step = 0.001;
                            } else if (range <= 0.1) {
                              step = 0.01;
                            } else if (range <= 1) {
                              step = 0.01; // Use 0.01 for better precision even for larger ranges
                            } else {
                              step = 0.01; // Default to 0.01 instead of 0.1 for decimal values
                            }
                          } else {
                            // Calculate step based on the precision of the default value
                            const defaultStr =
                              paramDef.default?.toString() || "0";
                            const decimalPlaces = defaultStr.includes(".")
                              ? defaultStr.split(".")[1].length
                              : 0;

                            // Also check the current value for precision
                            const currentValueStr =
                              paramValue?.toString() || "";
                            const currentDecimalPlaces =
                              currentValueStr.includes(".")
                                ? currentValueStr.split(".")[1].length
                                : 0;

                            // Use the higher precision between default and current value
                            const maxDecimalPlaces = Math.max(
                              decimalPlaces,
                              currentDecimalPlaces
                            );

                            step =
                              maxDecimalPlaces > 2
                                ? 0.001
                                : maxDecimalPlaces >= 1
                                  ? 0.01 // Use 0.01 for 1 or 2 decimal places to allow values like 0.25
                                  : 0.1;
                          }

                          return (
                            <div key={paramKey} className="space-y-2">
                              <Label className="text-sm font-medium text-text">
                                {paramDef.label}
                              </Label>
                              <Input
                                type="number"
                                value={
                                  paramValue?.toString() ||
                                  paramDef.default?.toString() ||
                                  ""
                                }
                                onChange={(e) => {
                                  if (!disabled) {
                                    const numValue = parseFloat(e.target.value);
                                    updateModelConfig(
                                      model.id,
                                      paramKey,
                                      isNaN(numValue)
                                        ? paramDef.default
                                        : numValue
                                    );
                                  }
                                }}
                                min={paramDef.min}
                                max={paramDef.max}
                                step={step}
                                className="bg-transparent"
                                placeholder={paramDef.default?.toString() || ""}
                                disabled={disabled}
                              />
                            </div>
                          );
                        }

                        // For integer values, use InputWithLabel with NumberInput
                        return (
                          <InputWithLabel
                            key={paramKey}
                            label={paramDef.label}
                            type="number"
                            value={paramValue?.toString() || ""}
                            onChange={(value) => {
                              if (!disabled) {
                                const numValue = parseFloat(value);
                                updateModelConfig(
                                  model.id,
                                  paramKey,
                                  isNaN(numValue) ? paramDef.default : numValue
                                );
                              }
                            }}
                            min={paramDef.min}
                            max={paramDef.max}
                            className="bg-transparent"
                            showLabel={true}
                            isDisabled={disabled}
                          />
                        );
                      }

                      // Handle boolean type
                      if (paramDef.type === "boolean" || paramDef.type === "toggle") {
                        return (
                          <InputWithLabel
                            key={paramKey}
                            label={paramDef.label}
                            type="toggle"
                            value={paramValue ?? paramDef.default ?? false}
                            onChange={(value) => {
                              if (!disabled) {
                                updateModelConfig(model.id, paramKey, value);
                              }
                            }}
                            showLabel={true}
                            isDisabled={disabled}
                          />
                        );
                      }

                      // Handle string type
                      return (
                        <InputWithLabel
                          key={paramKey}
                          label={paramDef.label}
                          type="text"
                          value={paramValue?.toString() || ""}
                          onChange={(value) => {
                            if (!disabled) {
                              updateModelConfig(model.id, paramKey, value);
                            }
                          }}
                          className="bg-transparent"
                          showLabel={true}
                          isDisabled={disabled}
                        />
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
