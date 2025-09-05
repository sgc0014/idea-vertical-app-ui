"use client";

import {
  CookingStage,
  GradingStage,
  PackingStage,
  RowOp,
  SoakingStage,
  useAlert,
} from "@/contexts/alert-context";
import {
  Field,
  Section,
  Stage,
  useSaveAlertSettings,
} from "@/hooks/data-fetching/useAlerts";
import { useCubeQuery } from "@/hooks/data-fetching/useCubeQuery";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import { toast } from "@/hooks/use-toast";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { Switch } from "@workspace/ui/components/switch";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";

// Custom hook for debounced onChange
const useDebouncedCallback = (
  callback: (value: any) => void,
  delay: number = 500
) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const debouncedCallback = useCallback(
    (value: any) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callback(value);
      }, delay);
    },
    [callback, delay]
  );

  // Cleanup function
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return debouncedCallback;
};

// Simple pagination component for UI only (moved outside main component)
const PaginationComponent = memo(
  ({
    currentPage,
    totalPages,
  }: {
    currentPage: number;
    totalPages: number;
  }) => (
    <div className="flex items-center justify-center space-x-2 py-4">
      <Button
        className="hover:bg-transparent"
        variant="ghost"
        size="sm"
        disabled={currentPage === 1}
      >
        <ChevronLeft className="text-text" />
        Previous
      </Button>
      <div className="border border-input bg-background-first py-1 px-3.5 rounded text-text">
        {currentPage} of {totalPages}
      </div>
      <Button
        className="hover:bg-transparent"
        variant="ghost"
        size="sm"
        disabled={currentPage === totalPages}
      >
        Next
        <ChevronRight className="text-text" />
      </Button>
    </div>
  )
);

PaginationComponent.displayName = "PaginationComponent";

function ThresholdConfiguration() {
  const {
    stageMain,
    isOverrideEnabled,
    setIsOverrideEnabled,
    validationErrors,
    stageThresholdConfig,
    handleFieldChange,
    updateDynamicEntry,
    addDynamicEntry,
    removeDynamicEntry,
    listForStage,
  } = useThresholdConfiguration();

  const { alertSettings } = useAlert();
  const memoizedAlertSettings = useMemo(() => alertSettings, [alertSettings]);

  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();
  const [savingSection, setSavingSection] = useState<string | null>(null);

  // Component for debounced input handling
  const DebouncedInputField = memo(
    ({
      field,
      value,
      onChange,
      error,
    }: {
      field: Field;
      value: any;
      onChange: (value: any) => void;
      error?: string;
    }) => {
      const [localValue, setLocalValue] = useState(value || "");
      const debouncedOnChange = useDebouncedCallback(onChange, 500);

      // Update local value when external value changes
      useEffect(() => {
        setLocalValue(value);
      }, [value]);

      // Handle local input changes
      const handleLocalChange = useCallback(
        (newValue: any) => {
          setLocalValue(newValue);
          debouncedOnChange(newValue);
        },
        [debouncedOnChange]
      );

      return (
        <div className="space-y-2">
          <InputWithLabel
            label={field.label}
            type={field.inputType as InputType}
            isRequired={field.required}
            value={localValue}
            onChange={handleLocalChange}
            className={error ? "border-red-500" : ""}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      );
    }
  );

  // Component for fields with dynamic options from Cube.js
  const DynamicFieldWithOptions = memo(
    ({
      field,
      value,
      onChange,
      error,
    }: {
      field: Field;
      value: any;
      onChange: (value: any) => void;
      error?: string;
    }) => {
      const shouldFetch = !!field.query && field.inputType === "dropdown";

      const cubeQueryConfig = useMemo(() => {
        if (!shouldFetch || !field.query) return null;

        const dimensions = field.query.dimensions || [];
        const timeDimensions = field.query.timeDimensions || [];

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
          filters: [],
          timeDimensions: timeDimensions.map((td: any) => ({
            dimension: td,
            dateRange: undefined,
            granularity: "day", // Add default granularity for timeDimensions
          })),
          order: (field.query.order || {}) as Record<string, "asc" | "desc">,
          limit: 1000,
        };
      }, [shouldFetch, field.query, field.id]);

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
            const dimensionValueKey = field.query?.dimensions?.find((d: any) =>
              d.toLowerCase().includes("id")
            );
            const dimensionLabelKey = field.query?.dimensions?.find((d: any) =>
              d.toLowerCase().includes("name")
            );
            const value = dimensionValueKey
              ? item[dimensionValueKey]
              : Object.values(item)[0];
            const label = dimensionLabelKey
              ? item[dimensionLabelKey]
              : Object.values(item)[0];
            return {
              label: String(label),
              value: String(value),
            };
          }) || []
        );
      }, [shouldFetch, cubeQueryConfig, data, field.query]);
      return (
        <div className="space-y-2">
          <InputWithLabel
            label={field.label}
            type={field.inputType as InputType}
            isRequired={field.required}
            options={options}
            value={value}
            onChange={onChange}
            className={error ? "border-red-500" : ""}
            isDisabled={loading && !!cubeQueryConfig}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}

          {loading && cubeQueryConfig && (
            <p className="text-sm text-gray-500">Loading options...</p>
          )}
        </div>
      );
    }
  );

  DebouncedInputField.displayName = "DebouncedInputField";
  DynamicFieldWithOptions.displayName = "DynamicFieldWithOptions";

  // Memoized Entry Component to prevent re-renders
  const MemoizedEntry = memo(
    ({
      entry,
      index,
      stage,
      onRemove,
    }: {
      entry: GradingStage | CookingStage | PackingStage | SoakingStage;
      index: number;
      stage: Stage;
      onRemove: (stageId: string, entryId: string) => void;
    }) => {
      const handleRemove = useCallback(() => {
        onRemove(stage.id, entry.id);
      }, [onRemove, stage.id, entry.id]);

      return (
        <div className="relative">
          {stage.sections.map((section) => (
            <div key={section.id}>
              {renderSection(section, stage.id, entry, index)}
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            className="absolute top-2 right-2 h-6 w-6 p-0"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      );
    },
    (prevProps, nextProps) => {
      // Custom comparison to prevent unnecessary re-renders
      return (
        prevProps.entry.id === nextProps.entry.id &&
        prevProps.index === nextProps.index &&
        prevProps.stage.id === nextProps.stage.id &&
        JSON.stringify(prevProps.entry) === JSON.stringify(nextProps.entry)
      );
    }
  );

  MemoizedEntry.displayName = "MemoizedEntry";

  const renderField = useCallback(
    (
      field: Field,
      value: any,
      onChange: (value: any) => void,
      error?: string
    ) => {
      // Use dynamic component for dropdown fields (with or without queries)
      if (field.inputType === "dropdown") {
        return (
          <DynamicFieldWithOptions
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
      }

      // Use debounced component for text inputs that need debouncing
      if (
        field.inputType === "text" ||
        field.inputType === "number" ||
        field.inputType === "textarea"
      ) {
        return (
          <DebouncedInputField
            field={field}
            value={value}
            onChange={onChange}
            error={error}
          />
        );
      }

      // Use standard component for other fields
      return (
        <div className="space-y-2">
          <InputWithLabel
            label={field.label}
            type={field.inputType as InputType}
            isRequired={field.required}
            value={value}
            onChange={onChange}
            className={error ? "border-red-500" : ""}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
      );
    },
    [DynamicFieldWithOptions, DebouncedInputField]
  );

  const renderSection = useCallback(
    (
      section: Section,
      stageId: string,
      entry: Record<string, any>,
      entryIndex: number
    ) => {
      let title = section.title;
      let subtitle = section.subtitle || "";

      const entrySku =
        entry.sku ||
        entry.cooking_sku ||
        entry.packing_sku ||
        entry.soaking_sku ||
        "SKU";
      const range = entry.grading_count || "";
      const [minC, maxC] = range.includes("-") ? range.split("-") : ["", ""];

      title = title
        .replace("{sku}", entrySku)
        .replace("{min_count}-{max_count}", range || "range")
        .replace("{min_count}", minC || "min")
        .replace("{max_count}", maxC || "max");

      subtitle = subtitle.replace(
        "{species_name}",
        entry.species_name || "Species"
      );

      return (
        <div className="bg-sidebar rounded-lg p-4 border ">
          <div className="mb-4">
            <h4 className="text-sm font-medium text-text">{title}</h4>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.fields.map((field) => {
              const val = entry[field.id] ?? "";
              const err =
                validationErrors[stageId]?.[`${entryIndex}_${field.id}`] || "";
              return (
                <div key={field.id} className="col-span-1">
                  {renderField(
                    field,
                    val,
                    (v: any) =>
                      updateDynamicEntry(stageId, entry.id, field.id, v),
                    err
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    },
    [renderField, updateDynamicEntry, validationErrors]
  );
  // Save function for thresholds
  const saveThresholds = async () => {
    setSavingSection("thresholds");
    try {
      const formatThreshold = (thresholds: any[], stageType: string) => {
        return thresholds.map((threshold) => {
          const baseThreshold = {
            operation: threshold.operation || "add",
            id: threshold.id?.includes("temp_id") ? undefined : threshold.id,
          };

          switch (stageType) {
            case "grading":
              return {
                ...baseThreshold,
                grading_count: threshold.grading_count,
                species_name: threshold.species_name,
                yield_loss_threshold: threshold.yield_loss_threshold,
                accepted_yield: threshold.accepted_yield,
              };
            case "cooking":
              return {
                ...baseThreshold,
                cooking_sku: threshold.cooking_sku,
                min_time: threshold.min_time,
                max_time: threshold.max_time,
                min_temp: threshold.min_temp,
                max_temp: threshold.max_temp,
              };
            case "packing":
              return {
                ...baseThreshold,
                packing_sku: threshold.packing_sku,
                yield_loss_threshold: threshold.yield_loss_threshold,
                accepted_yield: threshold.accepted_yield,
              };
            case "soaking":
              return {
                ...baseThreshold,
                soaking_sku: threshold.soaking_sku,
                min_time: threshold.min_time,
                max_time: threshold.max_time,
                min_temp: threshold.min_temp,
                max_temp: threshold.max_temp,
                yield_loss_threshold: threshold.yield_loss_threshold,
                accepted_yield: threshold.accepted_yield,
              };
            default:
              return baseThreshold;
          }
        });
      };

      await saveSettings({
        alert_status: {},
        stages: {
          grading: {
            threshold: formatThreshold(
              memoizedAlertSettings.stages.grading.threshold,
              "grading"
            ) as any,
            recipients: [],
          },
          cooking: {
            threshold: formatThreshold(
              memoizedAlertSettings.stages.cooking.threshold,
              "cooking"
            ) as any,
            recipients: [],
          },
          packing: {
            threshold: formatThreshold(
              memoizedAlertSettings.stages.packing.threshold,
              "packing"
            ) as any,
            recipients: [],
          },
          soaking: {
            threshold: formatThreshold(
              memoizedAlertSettings.stages.soaking.threshold,
              "soaking"
            ) as any,
            recipients: [],
          },
        },
      });
      toast({
        title: "Success",
        description: "Threshold settings saved successfully",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to save threshold settings",
        variant: "destructive",
      });
    } finally {
      setSavingSection(null);
    }
  };

  // Memoize filtered entries for each stage
  const getFilteredEntries = useCallback(
    (stageId: string) => {
      return listForStage(stageId).filter(
        (row: GradingStage | CookingStage | PackingStage | SoakingStage) =>
          row?.operation !== RowOp.Delete
      );
    },
    [listForStage]
  );

  // Memoized entries map for better performance
  const entriesMap = useMemo(() => {
    const map: Record<
      string,
      Array<GradingStage | CookingStage | PackingStage | SoakingStage>
    > = {};
    if (stageThresholdConfig?.stages) {
      stageThresholdConfig.stages.forEach((stage) => {
        map[stage.id] = getFilteredEntries(stage.id);
      });
    }
    return map;
  }, [stageThresholdConfig?.stages, getFilteredEntries]);

  const renderStage = useCallback(
    (stage: Stage) => {
      const entries = entriesMap[stage.id] || [];

      return (
        <div
          key={stage.id}
          className="bg-background-second rounded-lg border border-border px-4 py-3 mb-4"
        >
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-text mb-2">
              {stage.label}
            </h3>
            <p className="text-xs text-muted-foreground">{stage.description}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {stage.fields.map((field) => (
              <div key={field.id} className="col-span-1">
                {renderField(
                  field,
                  stageMain[stage.id]?.[field.id] ?? "",
                  (value) => handleFieldChange(stage.id, field.id, value),
                  validationErrors[stage.id]?.[field.id]
                )}
              </div>
            ))}
          </div>

          {/* Validation errors for main fields */}
          {validationErrors[stage.id]?.main_fields && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-600">
                {validationErrors[stage.id].main_fields}
              </p>
            </div>
          )}

          {/* Dynamic entries */}
          {entries?.length > 0 && (
            <div className="space-y-4 mb-6">
              {entries
                .slice(0, 2)
                .map(
                  (
                    entry:
                      | GradingStage
                      | CookingStage
                      | PackingStage
                      | SoakingStage,
                    index: number
                  ) => (
                    <MemoizedEntry
                      key={entry.id ?? `${stage.id}-${index}`}
                      entry={entry}
                      index={index}
                      stage={stage}
                      onRemove={removeDynamicEntry}
                    />
                  )
                )}

              {/* Show More Button */}
              {entries.length > 2 && (
                <div className="flex justify-center w-full">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        className="w-full bg-white dark:bg-background-second"
                        variant="outline"
                        size="sm"
                      >
                        Show More
                      </Button>
                    </DialogTrigger>
                    <DialogContent
                      size="lg"
                      className="max-h-[80vh] overflow-y-auto"
                    >
                      <DialogHeader>
                        <DialogTitle>{stage.label} - All Entries</DialogTitle>
                      </DialogHeader>

                      <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                        {entries.map(
                          (
                            entry:
                              | GradingStage
                              | CookingStage
                              | PackingStage
                              | SoakingStage,
                            index: number
                          ) => (
                            <MemoizedEntry
                              key={entry.id ?? `${stage.id}-${index}`}
                              entry={entry}
                              index={index}
                              stage={stage}
                              onRemove={removeDynamicEntry}
                            />
                          )
                        )}
                      </div>

                      {/* Pagination UI (static for demo) */}
                      <PaginationComponent
                        currentPage={1}
                        totalPages={Math.ceil(entries.length / 5)}
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          )}
          {/* Action buttons */}
          <div className="flex gap-2">
            {stage.actions.map((action) => (
              <Button
                key={action.id}
                onClick={() => addDynamicEntry(stage.id)}
                className="bg-primary hover:bg-primary/90"
                disabled={!isOverrideEnabled}
              >
                <Plus className="h-4 w-4 mr-2" />
                {action.label}
              </Button>
            ))}
          </div>

          {!isOverrideEnabled && (
            <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
              <p className="text-sm text-gray-600">
                Enable the toggle above to configure threshold settings for this
                stage.
              </p>
            </div>
          )}
        </div>
      );
    },
    [
      addDynamicEntry,
      handleFieldChange,
      isOverrideEnabled,
      removeDynamicEntry,
      renderField,
      validationErrors,
      stageMain,
      entriesMap,
      MemoizedEntry,
    ]
  );

  // Memoize the rendered stages to prevent re-computation
  const renderedStages = useMemo(() => {
    if (!isOverrideEnabled || !stageThresholdConfig?.stages) {
      return null;
    }
    return stageThresholdConfig.stages.map(renderStage);
  }, [isOverrideEnabled, stageThresholdConfig?.stages, renderStage]);

  return (
    <div className="px-4 py-4 border-b-0 bg-sidebar rounded-lg dark:bg-gray-50 ">
      {/* Toggle */}
      <div className="flex items-center justify-between  ">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-base font-semibold text-text">
              {stageThresholdConfig?.title}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 font-medium">
            {isOverrideEnabled ? "Override" : "Override"}
          </span>
          <Switch
            checked={isOverrideEnabled}
            onCheckedChange={setIsOverrideEnabled}
          />
        </div>
      </div>

      {/* Stages */}
      <div className={isOverrideEnabled ? "mt-4" : ""}>{renderedStages}</div>

      {/* Save button for Threshold Configuration */}
      {isOverrideEnabled && (
        <div className="flex justify-end mt-6 pt-4 border-t border-border">
          <Button
            onClick={saveThresholds}
            disabled={isSaving && savingSection === "thresholds"}
            className="bg-primary hover:bg-primary/90"
            size="sm"
          >
            {isSaving && savingSection === "thresholds" ? "Saving..." : "Save"}
          </Button>
        </div>
      )}
    </div>
  );
}

// Wrap with memo to prevent re-renders when props haven't changed
export default memo(ThresholdConfiguration);
