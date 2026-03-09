"use client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import InputWithLabel from "@workspace/ui/components/input-with-label";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { Info, Settings2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CustomItemsConfiguration from "./custom-items-configuration";
import CustomLogicConfiguration from "./custom-logic-configuration";

export function generateDefaultWeights(windowSize: number): number[] {
  if (windowSize <= 0) return [];
  const equalWeight = Math.round((1 / windowSize) * 10000) / 10000;
  const weights = Array(windowSize).fill(equalWeight);
  const sum = weights.reduce((a: number, b: number) => a + b, 0);
  weights[weights.length - 1] =
    Math.round((weights[weights.length - 1] + (1 - sum)) * 10000) / 10000;
  return weights;
}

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
  [key: string]: any;
  _parameterMetadata?: ParameterDefinition[];
}

export interface ForecastingModel {
  id: string;
  name: string;
  type: string | "STATISTICAL" | "ML" | "HYBRID";
  default_parameters?: ParameterDefinition[] | null;
  customConfigEndpoint?: string;
}

interface ForecastingModelsSelectorProps {
  modelError?: string;
  models: ForecastingModel[];
  value?: string[];
  onChange: (selectedModels: string[]) => void;
  description?: string;
  disabled?: boolean;
  // Configuration props
  configurations?: Record<string, ModelConfig>;
  onConfigurationChange?: (configurations: Record<string, ModelConfig>) => void;
  customLogicConfigEndpoint?: string;
  customItemsConfigEndpoint?: string;
}

type FilterType = "All" | "STATISTICAL" | "ML" | "HYBRID" | string;

export default function ForecastingModelsSelector({
  models,
  value = [],
  onChange,
  description,
  disabled = false,
  configurations = {},
  onConfigurationChange,
  customLogicConfigEndpoint,
  customItemsConfigEndpoint,
  modelError,
}: ForecastingModelsSelectorProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("All");
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set());
  // Use ref to store the latest onChange callback to avoid dependency issues
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Use ref to store latest configurations to avoid dependency issues
  const configurationsRef = useRef(configurations);
  useEffect(() => {
    configurationsRef.current = configurations;
  }, [configurations]);

  // Auto-expand selected models in edit case (when configurations exist)
  useEffect(() => {
    // Expand selected models when configurations exist (indicating edit mode)
    // This handles both initial load and when configurations are loaded later
    if (
      value.length > 0 &&
      models.length > 0 &&
      Object.keys(configurations).length > 0
    ) {
      setExpandedModels((prev) => {
        const newSet = new Set(prev);
        let hasChanges = false;

        value.forEach((modelName) => {
          const model = models.find((m) => m.name === modelName);
          if (model && !newSet.has(model.id)) {
            // Expand all selected models that have configurations (edit mode)
            newSet.add(model.id);
            hasChanges = true;
          }
        });

        // Only return new set if there were changes
        return hasChanges ? newSet : prev;
      });
    }
  }, [value, configurations, models]);

  // Initialize weights for WMA models when they're first selected
  useEffect(() => {
    if (!onConfigurationChange) return;

    let hasChanges = false;
    const updatedConfigs = { ...configurations };

    value.forEach((modelName) => {
      const model = models.find((m) => m.name === modelName);
      if (model && model.name.toLowerCase() === "wma") {
        const config = updatedConfigs[modelName];
        if (config) {
          const windowSize =
            typeof config["window_size"] === "number"
              ? config["window_size"]
              : 3;
          if (
            !Array.isArray(config["weights"]) ||
            config["weights"].length !== windowSize
          ) {
            updatedConfigs[modelName] = {
              ...config,
              weights: generateDefaultWeights(windowSize),
            };
            hasChanges = true;
          }
        }
      }
    });

    if (hasChanges) {
      onConfigurationChange(updatedConfigs);
    }
  }, [value, configurations, models, onConfigurationChange]);

  // Extract unique types from models and format them for display
  const availableFilterTypes = useMemo(() => {
    const uniqueTypes = new Set<string>();
    models.forEach((model) => {
      if (model.type) {
        uniqueTypes.add(model.type.toString().toUpperCase());
      }
    });

    // Convert to array and format: "STATISTICAL" -> "Statistical"
    return Array.from(uniqueTypes)
      .sort()
      .map((type) => {
        return type.charAt(0) + type.slice(1).toLowerCase();
      });
  }, [models]);

  const filteredModels = useMemo(() => {
    if (activeFilter === "All") {
      return models;
    }
    // Compare model types (which are uppercase like "STATISTICAL")
    // with filter (which is formatted like "Statistical")
    // Convert both to uppercase for comparison
    return models.filter(
      (model) =>
        model.type.toString().toUpperCase() ===
        activeFilter.toString().toUpperCase(),
    );
  }, [models, activeFilter]);

  const handleModelToggle = useCallback(
    (modelName: string) => {
      const currentValue = value;
      const isCurrentlySelected = currentValue.includes(modelName);
      const newSelection = isCurrentlySelected
        ? currentValue.filter((name) => name !== modelName)
        : [...currentValue, modelName];

      // Compare arrays to prevent unnecessary updates
      const arraysEqual =
        newSelection.length === currentValue.length &&
        newSelection.every((name) => currentValue.includes(name)) &&
        currentValue.every((name) => newSelection.includes(name));

      if (!arraysEqual) {
        onChangeRef.current(newSelection);

        // Auto-expand when selecting a model
        if (!isCurrentlySelected) {
          const model = models.find((m) => m.name === modelName);
          if (model) {
            setExpandedModels((prev) => new Set(prev).add(model.id));
          }
        }
      }
    },
    [value, models],
  );

  const toggleExpanded = (modelId: string) => {
    setExpandedModels((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(modelId)) {
        newSet.delete(modelId);
      } else {
        newSet.add(modelId);
      }
      return newSet;
    });
  };

  const updateModelConfig = useCallback(
    (modelId: string, field: string, fieldValue: any) => {
      if (!onConfigurationChange) return;

      const model = models.find((m) => m.id === modelId);
      if (!model) return;

      const paramDefinitions = model.default_parameters || [];
      const defaultParams: Record<string, any> = {};
      // Use consistent key: param.id ?? param.label (same as in renderParameter)
      paramDefinitions.forEach((param) => {
        const key = param.id ?? param.label;
        defaultParams[key] = param.default;
      });

      const defaultConfig: ModelConfig = {
        modelId,
        modelName: model.name,
        category: model.type,
        ...defaultParams,
        _parameterMetadata: paramDefinitions,
      };

      // Use current configurations prop, not ref, to get latest state
      const currentConfig = configurations[model.name] || defaultConfig;

      // Deep comparison for objects/arrays, shallow for primitives
      const currentValue = currentConfig[field];
      if (currentValue === fieldValue) {
        // Also check if both are falsy (null, undefined, empty string, false, 0)
        if (!currentValue && !fieldValue) {
          return;
        }
        return;
      }

      // Handle is_primary constraint: only one model can be primary at a time
      if (field === "is_primary" && fieldValue === true) {
        const updatedConfigs = { ...configurations };
        // Set all other selected models' is_primary to false
        const selectedModelNames = value; // value prop from component
        selectedModelNames.forEach((modelName: string) => {
          if (modelName !== model.name) {
            const otherModel = models.find((m) => m.name === modelName);
            if (otherModel) {
              const otherParamDefinitions = otherModel.default_parameters || [];
              const otherDefaultParams: Record<string, any> = {};
              otherParamDefinitions.forEach((param) => {
                const key = param.id ?? param.label;
                otherDefaultParams[key] = param.default;
              });

              const otherConfig = updatedConfigs[modelName] || {
                modelId: otherModel.id,
                modelName: otherModel.name,
                category: otherModel.type,
                ...otherDefaultParams,
              };
              updatedConfigs[modelName] = { ...otherConfig, is_primary: false };
            }
          }
        });
        // Update the current model's config
        updatedConfigs[model.name] = {
          ...currentConfig,
          [field]: fieldValue,
          _parameterMetadata: currentConfig._parameterMetadata,
        };
        onConfigurationChange(updatedConfigs);
        return;
      }

      const updatedConfig: ModelConfig = {
        ...currentConfig,
        [field]: fieldValue,
        _parameterMetadata:
          currentConfig._parameterMetadata || paramDefinitions,
      };

      if (model.name.toLowerCase() === "wma" && field === "window_size") {
        const windowSize =
          typeof fieldValue === "number"
            ? fieldValue
            : parseInt(String(fieldValue), 10);
        if (!isNaN(windowSize) && windowSize > 0 && windowSize <= 52) {
          updatedConfig.weights = generateDefaultWeights(windowSize);
        }
      }

      const updatedConfigs = {
        ...configurations,
        [model.name]: updatedConfig,
      };

      onConfigurationChange(updatedConfigs);
    },
    [models, onConfigurationChange, value, configurations],
  );

  const handleSelectAll = () => {
    const allModelNames = filteredModels.map((m) => m.name);
    const newSelection = [...new Set([...value, ...allModelNames])];
    onChange(newSelection);
  };

  const handleDeselectAll = () => {
    const filteredModelNames = filteredModels.map((m) => m.name);
    const newSelection = value.filter(
      (name) =>
        !filteredModelNames
          .toString()
          .toLowerCase()
          .includes(name.toString().toLowerCase()),
    );
    onChange(newSelection);
  };

  const allFilteredSelected = useMemo(() => {
    return filteredModels.every((model) => value.includes(model.name));
  }, [filteredModels, value]);

  const someFilteredSelected = useMemo(() => {
    return filteredModels.some((model) => value.includes(model.name));
  }, [filteredModels, value]);

  const renderParameter = (
    paramDef: ParameterDefinition,
    paramKey: string,
    paramValue: any,
    modelId: string,
    isDisabled: boolean,
  ) => {
    // Handle dropdown type
    if (paramDef.type === "dropdown") {
      if (paramKey.toLowerCase() === "trend") {
        return (
          <InputWithLabel
            key={paramKey}
            label={paramDef.label}
            type="dropdown"
            value={paramValue || "Additive"}
            onChange={(value) => {
              if (!isDisabled) {
                updateModelConfig(
                  modelId,
                  paramKey,
                  value as "Additive" | "Multiplicative",
                );
              }
            }}
            options={[
              { value: "Additive", label: "Additive" },
              { value: "Multiplicative", label: "Multiplicative" },
            ]}
            className="bg-transparent"
            showLabel={true}
            isDisabled={isDisabled}
          />
        );
      }
    }

    // Handle number type
    if (paramDef.type === "number") {
      const defaultValue =
        typeof paramValue === "number" ? paramValue : paramDef.default;
      const isDecimal =
        (typeof defaultValue === "number" && defaultValue % 1 !== 0) ||
        (typeof paramDef.default === "number" && paramDef.default % 1 !== 0) ||
        (paramDef.min !== undefined && paramDef.min % 1 !== 0) ||
        (paramDef.max !== undefined && paramDef.max % 1 !== 0) ||
        (paramDef.max !== undefined &&
          paramDef.min !== undefined &&
          paramDef.max - paramDef.min < 1 &&
          paramDef.max <= 1);

      let step: number;
      if (isDecimal) {
        if (paramDef.min !== undefined && paramDef.max !== undefined) {
          const range = paramDef.max - paramDef.min;
          step = range <= 0.01 ? 0.001 : 0.01;
        } else {
          const defaultStr = paramDef.default?.toString() || "0";
          const decimalPlaces = defaultStr.includes(".")
            ? defaultStr.split(".")[1].length
            : 0;
          const currentValueStr = paramValue?.toString() || "";
          const currentDecimalPlaces = currentValueStr.includes(".")
            ? currentValueStr.split(".")[1].length
            : 0;
          const maxDecimalPlaces = Math.max(
            decimalPlaces,
            currentDecimalPlaces,
          );
          step =
            maxDecimalPlaces > 2 ? 0.001 : maxDecimalPlaces >= 1 ? 0.01 : 0.1;
        }
      } else {
        step = 1;
      }

      return (
        <div key={paramKey} className="space-y-2">
          <Label className="text-sm font-medium text-text">
            {paramDef.label}
          </Label>
          <Input
            type="number"
            value={paramValue?.toString() || paramDef.default?.toString() || ""}
            onChange={(e) => {
              if (!isDisabled) {
                const raw = e.target.value;
                const numValue =
                  step >= 1 ? parseInt(raw, 10) : parseFloat(raw);
                const finalValue = isNaN(numValue)
                  ? paramDef.default
                  : numValue;
                // Avoid overwriting with undefined when user clears and no default exists
                if (finalValue === undefined && raw === "") return;
                updateModelConfig(modelId, paramKey, finalValue);
              }
            }}
            min={paramDef.min}
            max={paramDef.max}
            step={step}
            className="bg-transparent"
            placeholder={paramDef.default?.toString() || ""}
          />
        </div>
      );
    }

    // Handle boolean/toggle type
    if (paramDef.type === "boolean" || paramDef.type === "toggle") {
      return (
        <InputWithLabel
          key={paramKey}
          label={paramDef.label}
          type="toggle"
          value={paramValue ?? paramDef.default ?? false}
          onChange={(value) => {
            if (!isDisabled) {
              updateModelConfig(modelId, paramKey, value);
            }
          }}
          showLabel={true}
          isDisabled={isDisabled}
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
          if (!isDisabled) {
            updateModelConfig(modelId, paramKey, value);
          }
        }}
        className="bg-transparent"
        showLabel={true}
        isDisabled={isDisabled}
      />
    );
  };

  return (
    <div className="space-y-4">
    
      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {description}
        </p>
      )}
        {modelError && (
        <p className="text-sm text-red-500 dark:text-red-400">{modelError}</p>
      )}

      {/* Filter Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Always show "All" first */}
          <Button
            key="All"
            type="button"
            variant={activeFilter === "All" ? "default" : "outline"}
            size="sm"
            onClick={() => !disabled && setActiveFilter("All")}
            disabled={disabled}
            className={cn(
              "text-sm",
              activeFilter === "All"
                ? "bg-blue-600 text-white hover:bg-blue-700"
                : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700",
            )}
          >
            All
          </Button>
          {/* Dynamic filter buttons based on available model types */}
          {availableFilterTypes.map((filterType) => (
            <Button
              key={filterType}
              type="button"
              variant={activeFilter === filterType ? "default" : "outline"}
              size="sm"
              onClick={() => !disabled && setActiveFilter(filterType)}
              disabled={disabled}
              className={cn(
                "text-sm",
                activeFilter === filterType
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700",
              )}
            >
              {filterType}
            </Button>
          ))}
        </div>

        {/* Select All / Deselect All */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSelectAll}
            disabled={disabled || allFilteredSelected}
            className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
          >
            Select All
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleDeselectAll}
            disabled={disabled || !someFilteredSelected}
            className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
          >
            Deselect All
          </Button>
        </div>
      </div>

      {/* Models List */}
      <div className="space-y-3">
        {filteredModels.map((model) => {
          const isSelected = value.includes(model.name);
          const isExpanded = expandedModels.has(model.id);
          const paramDefinitions = model.default_parameters || [];

          // Create default config - use consistent key: param.id ?? param.label
          const defaultParams: Record<string, any> = {};
          paramDefinitions.forEach((param) => {
            const key = param.id ?? param.label;
            defaultParams[key] = param.default;
          });

          const defaultConfig: ModelConfig = {
            modelId: model.id,
            modelName: model.name,
            category: model.type,
            ...defaultParams,
            _parameterMetadata: paramDefinitions,
          };
          const config = configurations[model.name] || defaultConfig;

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

          return (
            <div
              key={model.id}
              className={cn(
                "border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden",
                isSelected && "border-blue-500",
              )}
            >
              {/* Header */}
              <div className="bg-white dark:bg-gray-900">
                <div className="flex items-center gap-3 p-4">
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => {
                      if (!disabled) {
                        handleModelToggle(model.name);
                      }
                    }}
                    disabled={disabled}
                    className="mt-0.5"
                  />
                  <div
                    className={cn(
                      "flex-1 min-w-0",
                      disabled
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer",
                    )}
                    onClick={() => {
                      if (!disabled) {
                        handleModelToggle(model.name);
                      }
                    }}
                  >
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {model.name.charAt(0).toUpperCase() +
                        model.name.toLowerCase().slice(1)}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {model.type.charAt(0).toUpperCase() +
                        model.type.toLowerCase().slice(1)}
                    </div>
                  </div>
                  {isSelected && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!disabled) {
                          toggleExpanded(model.id);
                        }
                      }}
                      disabled={disabled}
                      className={cn(
                        "flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100",
                        disabled && "cursor-not-allowed opacity-60",
                      )}
                    >
                      <span>Configure parameters</span>
                      <Settings2
                        className={cn("h-5 w-5", isExpanded && "text-primary")}
                      />
                    </button>
                  )}
                </div>
              </div>

              {/* Configuration Fields */}
              {isSelected && isExpanded && (
                <div className="p-4 space-y-4 bg-white dark:bg-gray-900 ">
                  {(() => {
                    const paramDefs =
                      config._parameterMetadata || paramDefinitions;

                    if (isCustomType && customConfigEndpoint) {
                      return (
                        <div className="space-y-6">
                          {paramDefs.length > 0 ? (
                            <div className="space-y-4 ">
                              <div className=" grid grid-cols-2 gap-4">
                                {paramDefs
                                  .filter(
                                    (paramDef) => paramDef.type === "number",
                                  )
                                  .map((paramDef) => {
                                    const paramKey =
                                      paramDef.id ?? paramDef.label;
                                    const paramValue =
                                      config[paramKey] ?? paramDef.default;
                                    return renderParameter(
                                      paramDef,
                                      paramKey,
                                      paramValue,
                                      model.id,
                                      disabled,
                                    );
                                  })}
                              </div>
                              <div className=" grid grid-cols-2 gap-4">
                                {paramDefs
                                  .filter(
                                    (paramDef) => paramDef.type !== "number",
                                  )
                                  .map((paramDef) => {
                                    const paramKey =
                                      paramDef.id ?? paramDef.label;
                                    const paramValue =
                                      config[paramKey] ?? paramDef.default;
                                    return renderParameter(
                                      paramDef,
                                      paramKey,
                                      paramValue,
                                      model.id,
                                      disabled,
                                    );
                                  })}
                              </div>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                              No parameters to configure for this model.
                            </p>
                          )}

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

                    if (paramDefs.length === 0) {
                      return (
                        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                          No parameters to configure for this model.
                        </p>
                      );
                    }

                    const isWMA = model.name.toLowerCase() === "wma";
                    let wmaWeights: number[] = [];
                    let wmaWeightSum = 0;
                    let wmaWeightsValid = true;

                    if (isWMA) {
                      const windowSize =
                        typeof config["window_size"] === "number"
                          ? config["window_size"]
                          : 3;
                      if (
                        Array.isArray(config["weights"]) &&
                        config["weights"].length === windowSize
                      ) {
                        wmaWeights = config["weights"] as number[];
                      } else {
                        wmaWeights = generateDefaultWeights(windowSize);
                      }
                      wmaWeightSum =
                        Math.round(
                          wmaWeights.reduce(
                            (a: number, b: number) => a + b,
                            0,
                          ) * 10000,
                        ) / 10000;
                      wmaWeightsValid = wmaWeightSum === 1;
                    }

                    return (
                      <>
                        <div className=" grid grid-cols-2 gap-4">
                          {paramDefs
                            .filter((paramDef) => paramDef.type === "number")
                            .map((paramDef) => {
                              const paramKey = paramDef.id ?? paramDef.label;
                              const paramValue =
                                config[paramKey] ?? paramDef.default;
                              return renderParameter(
                                paramDef,
                                paramKey,
                                paramValue,
                                model.id,
                                disabled,
                              );
                            })}
                        </div>
                        {isWMA && wmaWeights.length > 0 && (
                          <div className="space-y-3 border-t border-gray-200 dark:border-gray-700 pt-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <Label className="text-sm font-medium text-text">
                                  Weights
                                </Label>
                                <Tooltip
                                  message="Weight 1 must correspond to the most recent week (t). The highest weight should typically be assigned to the most recent week (Weight 1) for trend responsiveness"
                                >
                                  <Info className="h-3.5 w-3.5 text-gray-400 cursor-help" />
                                </Tooltip>
                              </div>
                              <span
                                className={cn(
                                  "text-xs",
                                  wmaWeightsValid
                                    ? "text-green-600 dark:text-green-400"
                                    : "text-red-500 dark:text-red-400",
                                )}
                              >
                                Sum: {wmaWeightSum}
                                {!wmaWeightsValid && " (must equal 1)"}
                              </span>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              {wmaWeights.map(
                                (weight: number, index: number) => (
                                  <div key={index} className="space-y-1">
                                    <Label className="text-xs text-gray-500 dark:text-gray-400">
                                      Weight {index + 1}
                                    </Label>
                                    <Input
                                      type="number"
                                      value={weight.toString()}
                                      onChange={(e) => {
                                        if (!disabled) {
                                          const raw = e.target.value;
                                          const newValue = parseFloat(raw);
                                          if (!isNaN(newValue)) {
                                            const newWeights = [...wmaWeights];
                                            newWeights[index] = newValue;
                                            updateModelConfig(
                                              model.id,
                                              "weights",
                                              newWeights,
                                            );
                                          }
                                        }
                                      }}
                                      step={0.01}
                                      min={0}
                                      max={1}
                                      className={cn(
                                        "bg-transparent",
                                        !wmaWeightsValid &&
                                          "border-red-300 dark:border-red-700",
                                      )}
                                      disabled={disabled}
                                    />
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}
                        <div className=" grid grid-cols-2 gap-4">
                          {paramDefs
                            .filter((paramDef) => paramDef.type !== "number")
                            .map((paramDef) => {
                              const paramKey = paramDef.id ?? paramDef.label;
                              const paramValue =
                                config[paramKey] ?? paramDef.default;
                              return renderParameter(
                                paramDef,
                                paramKey,
                                paramValue,
                                model.id,
                                disabled,
                              );
                            })}
                        </div>
                      </>
                    );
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
