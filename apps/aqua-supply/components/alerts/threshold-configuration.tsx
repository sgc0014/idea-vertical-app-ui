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
import {
  CookingStage,
  GradingStage,
  PackingStage,
  RowOp,
  SoakingStage,
  useAlert,
} from "@/contexts/alert-context";
import { Field, Section, Stage } from "@/hooks/data-fetching/useAlerts";
import { Plus, X } from "lucide-react";
import { useCallback, useState } from "react";

// Validation functions
const validateField = (
  field: Field,
  value: any
): { isValid: boolean; error?: string } => {
  if (field.required && (!value || value === "")) {
    return { isValid: false, error: `${field.label} is required` };
  }

  if (
    field.inputType === "number" &&
    value !== "" &&
    value !== null &&
    value !== undefined
  ) {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return { isValid: false, error: `${field.label} must be a valid number` };
    }

    if (field.minLimit !== undefined && numValue < field.minLimit) {
      return {
        isValid: false,
        error: `${field.label} must be at least ${field.minLimit}`,
      };
    }

    if (field.maxLimit !== undefined && numValue > field.maxLimit) {
      return {
        isValid: false,
        error: `${field.label} must be at most ${field.maxLimit}`,
      };
    }
  }

  return { isValid: true };
};

// Mock data for dropdowns (in real app, this would come from API)
const mockSKUOptions = [
  "3-5/SSOP1/S2S2/3-5/120Min",
  "4-6/SSOP1/S2S2/4-6/90Min",
  "5-7/SSOP1/S2S2/5-7/60Min",
];
const mockSpeciesOptions = ["Vannamei", "Black Tiger", "Other"];

export default function ThresholdConfiguration() {
  const {
    alertSettings,
    updateGradingStage,
    updateCookingStage,
    updatePackingStage,
    updateSoakingStage,
    alertManifest,
    recipients: contextRecipients,
    updateAlertSettings,
  } = useAlert();

  const stageThresholdConfig =
    alertManifest?.manifests?.[0]?.alert_manifest_json?.stage_threshold_config;

  const [stageMain, setStageMain] = useState<
    Record<string, Record<string, any>>
  >(() => {
    const initial: Record<string, Record<string, any>> = {};
    stageThresholdConfig?.stages.forEach((stage) => {
      initial[stage.id] = {};
      stage.fields.forEach((f) => {
        initial[stage.id][f.id] = f.default ?? ""; // or ""/0 per type
      });
    });
    return initial;
  });

  const [isOverrideEnabled, setIsOverrideEnabled] = useState(
    stageThresholdConfig?.default
  );
  const [validationErrors, setValidationErrors] = useState<
    Record<string, Record<string, string>>
  >({});

  const listForStage = useCallback(
    (stageId: string) => {
      switch (stageId) {
        case "grading_stage":
          return alertSettings.stages.grading.threshold;
        case "cooking_stage":
          return alertSettings.stages.cooking.threshold;
        case "packing_stage":
          return alertSettings.stages.packing.threshold;
        case "soaking_stage":
          return alertSettings.stages.soaking.threshold;
        default:
          return [];
      }
    },
    [alertSettings.stages]
  );

  const handleFieldChange = useCallback(
    (stageId: string, fieldId: string, rawValue: any) => {
      const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
      const field = stage?.fields.find((f) => f.id === fieldId);

      // cast numbers
      let value: any = rawValue;
      if (field?.inputType === "number") {
        const n = Number(rawValue);
        value = Number.isFinite(n) ? n : rawValue;
      }

      // validate field
      if (field) {
        const { isValid, error } = validateField(field, value);
        setValidationErrors((prev) => ({
          ...prev,
          [stageId]: {
            ...(prev[stageId] || {}),
            [fieldId]: isValid ? "" : error || "",
          },
        }));
      }

      // relational validation (example: min < max for grading)
      if (
        stageId === "grading_stage" &&
        (fieldId === "min_count" || fieldId === "max_count")
      ) {
        const nextMin =
          fieldId === "min_count" ? value : stageMain[stageId]?.min_count;
        const nextMax =
          fieldId === "max_count" ? value : stageMain[stageId]?.max_count;

        if (
          nextMin !== undefined &&
          nextMax !== undefined &&
          nextMin !== "" &&
          nextMax !== "" &&
          Number.isFinite(Number(nextMin)) &&
          Number.isFinite(Number(nextMax))
        ) {
          const ok = Number(nextMin) < Number(nextMax);
          setValidationErrors((prev) => ({
            ...prev,
            [stageId]: {
              ...(prev[stageId] || {}),
              count_range: ok
                ? ""
                : "Minimum count must be less than maximum count",
            },
          }));
        } else {
          setValidationErrors((prev) => ({
            ...prev,
            [stageId]: { ...(prev[stageId] || {}), count_range: "" },
          }));
        }
      }

      // local-only write
      setStageMain((prev) => ({
        ...prev,
        [stageId]: { ...(prev[stageId] || {}), [fieldId]: value },
      }));
    },
    [stageThresholdConfig, stageMain]
  );

  console.log(alertSettings, contextRecipients);

  const updateDynamicEntry = useCallback(
    (stageId: string, entryId: string, fieldId: string, rawValue: any) => {
      const stage = stageThresholdConfig?.stages.find(
        (s: Stage) => s.id === stageId
      );
      const sectionField = stage?.sections
        .find((sec) => sec.fields.some((f) => f.id === fieldId))
        ?.fields.find((f) => f.id === fieldId);

      // validate
      if (sectionField) {
        const { isValid, error } = validateField(sectionField, rawValue);
        setValidationErrors((prev) => ({
          ...prev,
          [stageId]: {
            ...(prev[stageId] || {}),
            [`${entryId}:${fieldId}`]: isValid ? "" : error || "",
          },
        }));
      }

      // coerce numbers
      let value = rawValue;
      if (sectionField?.inputType === "number") {
        if (rawValue === "" || rawValue === null || rawValue === undefined)
          return;
        const n = Number(rawValue);
        if (!Number.isFinite(n)) return;
        value = n;
      }

      // update by id
      const raw = listForStage(stageId);
      const current = raw.find((r: any) => r.id === entryId);
      if (!current) return;

      const updated = {
        ...current,
        [fieldId]: value,
        operation: current.operation ?? ("update" as const),
      };

      if (stageId === "grading_stage")
        updateGradingStage(updated as GradingStage);
      else if (stageId === "cooking_stage")
        updateCookingStage(updated as CookingStage);
      else if (stageId === "packing_stage")
        updatePackingStage(updated as PackingStage);
      else if (stageId === "soaking_stage")
        updateSoakingStage(updated as SoakingStage);
    },
    [
      stageThresholdConfig,
      updateGradingStage,
      updateCookingStage,
      updatePackingStage,
      updateSoakingStage,
      listForStage,
    ]
  );

  const addDynamicEntry = useCallback(
    (stageId: string) => {
      const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
      if (!stage) return;

      const entries =
        stageId === "grading_stage"
          ? alertSettings.stages.grading.threshold
          : stageId === "cooking_stage"
            ? alertSettings.stages.cooking.threshold
            : stageId === "packing_stage"
              ? alertSettings.stages.packing.threshold
              : alertSettings.stages.soaking.threshold;

      const nextIndex = entries.length;
      const base: Record<string, any> = {};
      stage.sections.forEach((sec) =>
        sec.fields.forEach((f) => {
          base[f.id] = f.default ?? (f.inputType === "number" ? 0 : "");
        })
      );

      const m = stageMain[stageId] || {};

      if (stageId === "grading_stage") {
        const newItem = {
          id: `temp_id_grading_${nextIndex}`,
          grading_count:
            m.grading_count ?? `${m.min_count ?? ""}-${m.max_count ?? ""}`,
          species_name: m.species_name ?? "",
          yield_loss_threshold: Number(base.yield_loss_threshold) || 0,
          accepted_yield: Number(base.accepted_yield) || 0,
          operation: RowOp.Add as RowOp,
        };
        updateGradingStage(newItem);
      } else if (stageId === "cooking_stage") {
        const newItem = {
          id: `temp_id_cooking_${nextIndex}`,
          cooking_sku: m.cooking_sku ?? base.cooking_sku ?? "",
          min_time: Number(base.min_time) || 0,
          max_time: Number(base.max_time) || 0,
          min_temp: Number(base.min_temp) || 0,
          max_temp: Number(base.max_temp) || 0,
          operation: RowOp.Add as RowOp,
        };
        updateCookingStage(newItem);
      } else if (stageId === "packing_stage") {
        const newItem = {
          id: `temp_id_packing_${nextIndex}`,
          packing_sku: m.packing_sku ?? base.packing_sku ?? "",
          yield_loss_threshold: Number(base.yield_loss_threshold) || 0,
          accepted_yield: Number(base.accepted_yield) || 0,
          operation: RowOp.Add as RowOp,
        };
        updatePackingStage(newItem);
      } else if (stageId === "soaking_stage") {
        const newItem = {
          id: `temp_id_soaking_${nextIndex}`,
          soaking_sku: m.soaking_sku ?? base.soaking_sku ?? "",
          min_time: Number(base.min_time) || 0,
          max_time: Number(base.max_time) || 0,
          min_temp: Number(base.min_temp) || 0,
          max_temp: Number(base.max_temp) || 0,
          yield_loss_threshold: Number(base.yield_loss_threshold) || 0,
          accepted_yield: Number(base.accepted_yield) || 0,
          operation: RowOp.Add as RowOp,
        };
        updateSoakingStage(newItem);
      }
    },
    [
      alertSettings.stages,
      stageThresholdConfig,
      stageMain,
      updateGradingStage,
      updateCookingStage,
      updatePackingStage,
      updateSoakingStage,
    ]
  );

  const removeDynamicEntry = useCallback(
    (stageId: string, entryId: string) => {
      const raw = listForStage(stageId);
      const idx = raw.findIndex((r: any) => r.id === entryId);
      if (idx < 0) return;
      //locally newly added entry should be removed from the list
      if (raw[idx].id.includes("temp_id")) {
        const filtered = raw.filter((r: any) => r.id !== entryId);
        if (stageId === "grading_stage") {
          updateAlertSettings({
            stages: {
              ...alertSettings.stages,
              grading: {
                ...alertSettings.stages.grading,
                threshold: filtered as GradingStage[],
              },
            },
          });
        } else if (stageId === "cooking_stage") {
          updateAlertSettings({
            stages: {
              ...alertSettings.stages,
              cooking: {
                ...alertSettings.stages.cooking,
                threshold: filtered as CookingStage[],
              },
            },
          });
        } else if (stageId === "packing_stage") {
          updateAlertSettings({
            stages: {
              ...alertSettings.stages,
              packing: {
                ...alertSettings.stages.packing,
                threshold: filtered as PackingStage[],
              },
            },
          });
        } else if (stageId === "soaking_stage") {
          updateAlertSettings({
            stages: {
              ...alertSettings.stages,
              soaking: {
                ...alertSettings.stages.soaking,
                threshold: filtered as SoakingStage[],
              },
            },
          });
        }
      } else {
        const toDelete = { ...raw[idx], operation: RowOp.Delete as RowOp };
        // Write back using your stage updaters (updates by id)
        if (stageId === "grading_stage")
          updateGradingStage(toDelete as GradingStage);
        else if (stageId === "cooking_stage")
          updateCookingStage(toDelete as CookingStage);
        else if (stageId === "packing_stage")
          updatePackingStage(toDelete as PackingStage);
        else if (stageId === "soaking_stage")
          updateSoakingStage(toDelete as SoakingStage);
      }

      // clear validation for this entry (if you keyed by index, you can either
      // wipe all for stage or migrate to id-based keys; here we wipe by id-based key)
      setValidationErrors((prev) => {
        const next = { ...prev };
        if (next[stageId]) {
          const kept: Record<string, string> = {};
          Object.entries(next[stageId]).forEach(([k, v]) => {
            // if you store errors as `${entryId}:${fieldId}`, skip those matching this id
            if (!k.startsWith(`${entryId}:`)) kept[k] = v;
          });
          next[stageId] = kept;
        }
        return next;
      });
    },
    [
      updateGradingStage,
      updateCookingStage,
      updatePackingStage,
      updateSoakingStage,
      listForStage,
      updateAlertSettings,
      alertSettings,
    ]
  );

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
