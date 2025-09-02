"use client";

import { Button } from "@workspace/ui/components/button";
import { Switch } from "@workspace/ui/components/switch";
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
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { Plus, X } from "lucide-react";
import { useCallback, useMemo, useState, memo } from "react";

export default function ThresholdConfiguration() {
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

  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();
  const [savingSection, setSavingSection] = useState<string | null>(null);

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
            const dimensionKey = field.query?.dimensions?.[0];
            const value = dimensionKey
              ? item[dimensionKey]
              : Object.values(item)[0];
            return {
              label: String(value),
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

  DynamicFieldWithOptions.displayName = "DynamicFieldWithOptions";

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

      // Use standard component for non-dropdown fields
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
    [DynamicFieldWithOptions]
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
  console.log("rerender check");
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
              alertSettings.stages.grading.threshold,
              "grading"
            ) as any,
            recipients: [],
          },
          cooking: {
            threshold: formatThreshold(
              alertSettings.stages.cooking.threshold,
              "cooking"
            ) as any,
            recipients: [],
          },
          packing: {
            threshold: formatThreshold(
              alertSettings.stages.packing.threshold,
              "packing"
            ) as any,
            recipients: [],
          },
          soaking: {
            threshold: formatThreshold(
              alertSettings.stages.soaking.threshold,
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

  const renderStage = useCallback(
    (stage: Stage) => {
      const entries = listForStage(stage.id).filter(
        (row: GradingStage | CookingStage | PackingStage | SoakingStage) =>
          row?.operation !== RowOp.Delete
      );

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
              {entries.map(
                (
                  entry:
                    | GradingStage
                    | CookingStage
                    | PackingStage
                    | SoakingStage,
                  index: number
                ) => (
                  <div key={entry.id ?? index} className="relative">
                    {stage.sections.map((section) => (
                      <div key={section.id}>
                        {renderSection(section, stage.id, entry, index)}
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDynamicEntry(stage.id, entry.id)}
                      className="absolute top-2 right-2 h-6 w-6 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )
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
      listForStage,
      removeDynamicEntry,
      renderField,
      renderSection,
      validationErrors,
      stageMain,
    ]
  );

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
      <div className={isOverrideEnabled ? "mt-4" : ""}>
        {isOverrideEnabled && stageThresholdConfig?.stages.map(renderStage)}
      </div>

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
