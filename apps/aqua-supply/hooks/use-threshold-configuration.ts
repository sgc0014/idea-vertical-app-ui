import { useState, useCallback } from "react";
import { useAlert } from "@/contexts/alert-context";
import { validateField, mockSKUOptions, mockSpeciesOptions } from "@/utilities/alert-utils";
import { Field, Stage } from "@/hooks/data-fetching/useAlerts";
import { GradingStage, CookingStage, PackingStage, SoakingStage, RowOp } from "@/contexts/alert-context";

export const useThresholdConfiguration = () => {
  const {
    alertSettings,
    updateGradingStage,
    updateCookingStage,
    updatePackingStage,
    updateSoakingStage,
    alertManifest,
    updateAlertSettings,
  } = useAlert();

  const stageThresholdConfig = alertManifest?.manifests?.[0]?.alert_manifest_json?.stage_threshold_config;

  const [stageMain, setStageMain] = useState<Record<string, Record<string, any>>>(() => {
    const initial: Record<string, Record<string, any>> = {};
    stageThresholdConfig?.stages.forEach((stage) => {
      initial[stage.id] = {};
      stage.fields.forEach((f) => {
        initial[stage.id][f.id] = f.default ?? "";
      });
    });
    return initial;
  });

  const [isOverrideEnabled, setIsOverrideEnabled] = useState(stageThresholdConfig?.default);
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, string>>>({});

  // Get list for specific stage
  const listForStage = useCallback((stageId: string) => {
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
  }, [alertSettings.stages]);

  // Handle field changes
  const handleFieldChange = useCallback((stageId: string, fieldId: string, rawValue: any) => {
    const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
    const field = stage?.fields.find((f) => f.id === fieldId);

    // Cast numbers
    let value: any = rawValue;
    if (field?.inputType === "number") {
      const n = Number(rawValue);
      value = Number.isFinite(n) ? n : rawValue;
    }

    // Validate field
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

    // Relational validation for grading stage
    if (stageId === "grading_stage" && (fieldId === "min_count" || fieldId === "max_count")) {
      const nextMin = fieldId === "min_count" ? value : stageMain[stageId]?.min_count;
      const nextMax = fieldId === "max_count" ? value : stageMain[stageId]?.max_count;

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
            count_range: ok ? "" : "Minimum count must be less than maximum count",
          },
        }));
      } else {
        setValidationErrors((prev) => ({
          ...prev,
          [stageId]: { ...(prev[stageId] || {}), count_range: "" },
        }));
      }
    }

    setStageMain((prev) => ({
      ...prev,
      [stageId]: { ...(prev[stageId] || {}), [fieldId]: value },
    }));
  }, [stageThresholdConfig, stageMain]);

  // Update dynamic entry
  const updateDynamicEntry = useCallback((stageId: string, entryId: string, fieldId: string, rawValue: any) => {
    const stage = stageThresholdConfig?.stages.find((s: Stage) => s.id === stageId);
    const sectionField = stage?.sections
      .find((sec) => sec.fields.some((f) => f.id === fieldId))
      ?.fields.find((f) => f.id === fieldId);

    // Validate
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

    // Coerce numbers
    let value = rawValue;
    if (sectionField?.inputType === "number") {
      if (rawValue === "" || rawValue === null || rawValue === undefined) return;
      const n = Number(rawValue);
      if (!Number.isFinite(n)) return;
      value = n;
    }

    // Update by id
    const raw = listForStage(stageId);
    const current = raw.find((r: any) => r.id === entryId);
    if (!current) return;

    const updated = {
      ...current,
      [fieldId]: value,
      operation: current.operation ?? ("update" as const),
    };

    if (stageId === "grading_stage") updateGradingStage(updated as GradingStage);
    else if (stageId === "cooking_stage") updateCookingStage(updated as CookingStage);
    else if (stageId === "packing_stage") updatePackingStage(updated as PackingStage);
    else if (stageId === "soaking_stage") updateSoakingStage(updated as SoakingStage);
  }, [stageThresholdConfig, updateGradingStage, updateCookingStage, updatePackingStage, updateSoakingStage, listForStage]);

  // Add dynamic entry
  const addDynamicEntry = useCallback((stageId: string) => {
    const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
    if (!stage) return;

    const entries = listForStage(stageId);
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
        grading_count: m.grading_count ?? `${m.min_count ?? ""}-${m.max_count ?? ""}`,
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
  }, [alertSettings.stages, stageThresholdConfig, stageMain, updateGradingStage, updateCookingStage, updatePackingStage, updateSoakingStage, listForStage]);

  // Remove dynamic entry
  const removeDynamicEntry = useCallback((stageId: string, entryId: string) => {
    const raw = listForStage(stageId);
    const idx = raw.findIndex((r: any) => r.id === entryId);
    if (idx < 0) return;

    // Locally newly added entry should be removed from the list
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
      if (stageId === "grading_stage") updateGradingStage(toDelete as GradingStage);
      else if (stageId === "cooking_stage") updateCookingStage(toDelete as CookingStage);
      else if (stageId === "packing_stage") updatePackingStage(toDelete as PackingStage);
      else if (stageId === "soaking_stage") updateSoakingStage(toDelete as SoakingStage);
    }

    // Clear validation for this entry
    setValidationErrors((prev) => {
      const next = { ...prev };
      if (next[stageId]) {
        const kept: Record<string, string> = {};
        Object.entries(next[stageId]).forEach(([k, v]) => {
          if (!k.startsWith(`${entryId}:`)) kept[k] = v;
        });
        next[stageId] = kept;
      }
      return next;
    });
  }, [updateGradingStage, updateCookingStage, updatePackingStage, updateSoakingStage, listForStage, updateAlertSettings, alertSettings]);

  return {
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
  };
};
