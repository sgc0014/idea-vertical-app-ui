"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/select";
import { Switch } from "@/components/ui/switch";
import { Plus, X } from "lucide-react";
import { useCallback } from "react";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import { validateField, mockSKUOptions, mockSpeciesOptions, renderSectionTitle, renderSectionSubtitle } from "@/utilities/alert-utils";
import { Field, Section, Stage } from "@/hooks/data-fetching/useAlerts";
import { GradingStage, CookingStage, PackingStage, SoakingStage, RowOp } from "@/contexts/alert-context";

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

  const renderField = useCallback(
    (
      field: Field,
      value: any,
      onChange: (value: any) => void,
      error?: string
    ) => {
      switch (field.inputType) {
        case "dropdown":
          const options = field.id.includes("sku")
            ? mockSKUOptions
            : mockSpeciesOptions;
          return (
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger className={error ? "border-red-500" : ""}>
                  <SelectValue
                    placeholder={`Select ${field.label.toLowerCase()}`}
                  />
                </SelectTrigger>
                <SelectContent>
                  {options.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>
          );

        default:
          return (
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              <Input
                type={field.inputType}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                min={field.minLimit}
                max={field.maxLimit}
                placeholder={`Enter ${field.label.toLowerCase()}`}
                className={error ? "border-red-500" : ""}
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>
          );
      }
    },
    []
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
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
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

  const renderStage = useCallback(
    (stage: Stage) => {
      const entries = listForStage(stage.id).filter(
        (row: GradingStage | CookingStage | PackingStage | SoakingStage) =>
          row?.operation !== RowOp.Delete
      );

      return (
        <div
          key={stage.id}
          className="bg-background-second rounded-lg border border-border p-6 mb-6"
        >
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-text mb-2">
              {stage.label}
            </h3>
            <p className="text-sm text-muted-foreground">{stage.description}</p>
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
                      className="absolute top-2 right-2 h-6 w-6 p-0 text-red-500 hover:text-red-700"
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
    <div className="space-y-6 py-8">
      {/* Toggle */}
      <div className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏭</span>
          <div>
            <h2 className="text-xl font-bold text-text">
              {stageThresholdConfig?.title}
            </h2>
            <p className="text-sm text-muted-foreground">
              {stageThresholdConfig?.label}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={isOverrideEnabled}
            onCheckedChange={setIsOverrideEnabled}
          />
          <span className="text-sm font-medium">
            {isOverrideEnabled ? "Enabled" : "Disabled"}
          </span>
        </div>
      </div>

      {/* Stages */}
      {isOverrideEnabled && stageThresholdConfig?.stages.map(renderStage)}
    </div>
  );
}
