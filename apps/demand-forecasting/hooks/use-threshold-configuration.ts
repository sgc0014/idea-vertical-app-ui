import { RowOp, useAlert } from "@/contexts/alert-context";
import {
  Level,
  useValidateThresholdEntry,
} from "@/hooks/data-fetching/useAlerts";
import { validateField } from "@/utilities/alert-utils";
import { useCallback, useMemo, useState } from "react";
import { toast } from "@/hooks/use-toast";

export const useThresholdConfiguration = () => {
  const {
    alertManifest,
    updateGenericThresholdLevel,
    thresholdCustomerRecommendationLevel,
    thresholdOrangeAlertLevel,
    thresholdRedAlertLevel,
    setGenericThresholdLevel,
  } = useAlert();

  // Validation mutation
  const validateThresholdEntry = useValidateThresholdEntry();

  const alertManifestJson = alertManifest?.manifests?.[0]?.alert_manifest_json;
  const levelThresholdConfig = useMemo(
    () => alertManifestJson?.level_threshold_config,
    [alertManifestJson?.level_threshold_config]
  );

  const [levelMain, setLevelMain] = useState<
    Record<string, Record<string, any>>
  >(() => {
    const initial: Record<string, Record<string, any>> = {};
    levelThresholdConfig?.levels.forEach((stage) => {
      initial[stage.id] = {};
      stage.fields.forEach((f) => {
        initial[stage.id][f.id] = f.default ?? "";
      });
    });
    return initial;
  });

  const [isOverrideEnabled, setIsOverrideEnabled] = useState(
    levelThresholdConfig?.default
  );
  const [validationErrors, setValidationErrors] = useState<
    Record<string, Record<string, string>>
  >({});

  // Get list for specific stage
  const listForLevel = useCallback(
    (stageId: string) => {
      switch (stageId) {
        default:
          return [];
        case "customer_recommendation_alert":
          return thresholdCustomerRecommendationLevel;
        case "orange_alert":
          return thresholdOrangeAlertLevel;
        case "red_alert":
          return thresholdRedAlertLevel;
      }
    },
    [
      thresholdCustomerRecommendationLevel,
      thresholdOrangeAlertLevel,
      thresholdRedAlertLevel,
    ]
  );

  // Handle field changes - optimized to prevent unnecessary state updates
  const handleFieldChange = useCallback(
    (stageId: string, fieldId: string, rawValue: any) => {
      const stage = levelThresholdConfig?.levels.find((s) => s.id === stageId);
      const field = stage?.fields.find((f) => f.id === fieldId);

      // Cast numbers
      let value: any = rawValue;
      if (field?.inputType === "number") {
        const n = Number(rawValue);
        value = Number.isFinite(n) ? n : rawValue;
      }

      // Check if value actually changed to prevent unnecessary updates
      const currentValue = levelMain[stageId]?.[fieldId];
      if (currentValue === value) return;

      // Validate field immediately for better UX
      if (field) {
        const { isValid, error } = validateField(field, value);
        const newError = isValid ? "" : error || "";
        const currentError = validationErrors[stageId]?.[fieldId] || "";

        // Always update validation errors for immediate feedback
        if (newError !== currentError) {
          setValidationErrors((prev) => ({
            ...prev,
            [stageId]: {
              ...(prev[stageId] || {}),
              [fieldId]: newError,
            },
          }));
        }
      }

      // Relational validation for grading stage
      if (fieldId === "min_count" || fieldId === "max_count") {
        const nextMin =
          fieldId === "min_count" ? value : levelMain[stageId]?.min_count;
        const nextMax =
          fieldId === "max_count" ? value : levelMain[stageId]?.max_count;

        if (
          nextMin !== undefined &&
          nextMax !== undefined &&
          nextMin !== "" &&
          nextMax !== "" &&
          Number.isFinite(Number(nextMin)) &&
          Number.isFinite(Number(nextMax))
        ) {
          const ok = Number(nextMin) < Number(nextMax);
          const newCountRangeError = ok
            ? ""
            : "Minimum count must be less than maximum count";
          const currentCountRangeError =
            validationErrors[stageId]?.count_range || "";

          // Only update if count range error changed
          if (newCountRangeError !== currentCountRangeError) {
            setValidationErrors((prev) => ({
              ...prev,
              [stageId]: {
                ...(prev[stageId] || {}),
                count_range: newCountRangeError,
              },
            }));
          }
        } else {
          const currentCountRangeError =
            validationErrors[stageId]?.count_range || "";
          if (currentCountRangeError !== "") {
            setValidationErrors((prev) => ({
              ...prev,
              [stageId]: { ...(prev[stageId] || {}), count_range: "" },
            }));
          }
        }
      }
      setLevelMain((prev) => ({
        ...prev,
        [stageId]: { ...(prev[stageId] || {}), [fieldId]: value },
      }));
    },
    [levelThresholdConfig, levelMain, validationErrors]
  );

  // Update dynamic entry - optimized to prevent unnecessary updates
  const updateDynamicEntry = useCallback(
    (stageId: string, entryId: string, fieldId: string, rawValue: any) => {
      const stage = levelThresholdConfig?.levels.find(
        (s: Level) => s.id === stageId
      );
      const sectionField = stage?.sections
        ?.find((sec) => sec.fields?.some((f) => f.id === fieldId))
        ?.fields?.find((f) => f.id === fieldId);

      // Coerce numbers first
      let value = rawValue;
      if (sectionField?.inputType === "number") {
        if (rawValue === "" || rawValue === null || rawValue === undefined)
          return;
        const n = Number(rawValue);
        if (!Number.isFinite(n)) return;
        value = n;
      }

      // Get current entry to check if value actually changed
      const raw = listForLevel(stageId);
      const current: any = raw.find((r: any) => r.id === entryId);
      if (!current) return;

      // Check if value actually changed to prevent unnecessary updates
      if (current[fieldId] === value) return;

      // Validate only if value changed
      if (sectionField) {
        const { isValid, error } = validateField(sectionField, value);
        const newError = isValid ? "" : error || "";
        const currentError =
          validationErrors[stageId]?.[`${entryId}:${fieldId}`] || "";

        // Only update validation errors if they actually changed
        if (newError !== currentError) {
          setValidationErrors((prev) => ({
            ...prev,
            [stageId]: {
              ...(prev[stageId] || {}),
              [`${entryId}:${fieldId}`]: newError,
            },
          }));
        }
      }

      const updated = {
        ...current,
        [fieldId]: value,
        operation: current.operation ?? ("update" as const),
      };
      updateGenericThresholdLevel(updated, stageId);
    },
    [
      levelThresholdConfig,
      updateGenericThresholdLevel,
      listForLevel,
      validationErrors,
    ]
  );

  // Validate all fields for a level
  const validateLevelFields = useCallback(
    (levelId: string) => {
      const stage = levelThresholdConfig?.levels.find((s) => s.id === levelId);
      if (!stage) return { isValid: true, errors: {} };

      const levelData = levelMain[levelId] || {};
      const errors: Record<string, string> = {};
      let hasErrors = false;

      // Validate main fields
      stage.fields.forEach((field) => {
        const value = levelData[field.id];
        const { isValid, error } = validateField(field, value);
        if (!isValid && error) {
          errors[field.id] = error;
          hasErrors = true;
        }
      });

      // Update validation errors
      if (hasErrors) {
        setValidationErrors((prev) => ({
          ...prev,
          [levelId]: {
            ...(prev[levelId] || {}),
            ...errors,
          },
        }));
      }

      return { isValid: !hasErrors, errors };
    },
    [levelThresholdConfig, levelMain]
  );

  // Add dynamic entry
  const addDynamicEntry = useCallback(
    async (levelId: string) => {
      const stage = levelThresholdConfig?.levels.find((s) => s.id === levelId);
      if (!stage) return;

      // Validate all fields before adding
      const validation = validateLevelFields(levelId);
      if (!validation.isValid) {
        toast({
          title: "Validation Error",
          description: "Please fix all required fields before adding an entry.",
          variant: "destructive",
        });
        return;
      }

      const entries = listForLevel(levelId);

      const nextIndex = entries.length;
      const base: Record<string, any> = {};
      stage.sections?.forEach((sec) =>
        sec.fields?.forEach((f) => {
          base[f.id] =
            base[f.id] ?? f.default ?? (f.inputType === "number" ? 0 : "");
        })
      );

      const genericNewItem = levelMain[levelId] || {};

      // Prepare the item for validation
      const itemToValidate: any = {
        ...genericNewItem,
      };
      try {
        // Call validation API to check if entry already exists
        const validationResponse = await validateThresholdEntry.mutateAsync({
          stageId: levelId,
          itemData: itemToValidate,
        });
        if (
          validationResponse?.data?.items &&
          validationResponse?.data?.items?.length > 0 &&
          validationResponse.data.items[0]?.isExist
        ) {
          // Use existing entry if found
          const existingEntry = validationResponse.data.items[0]?.[`data`];
          updateGenericThresholdLevel(existingEntry, levelId);
          toast({
            title: "Entry Found",
            description: "An existing entry was found and added to the list.",
            variant: "default",
          });
        } else {
          // STATIC LOGIC: Prevent duplicate temp entries with same values
          const hasDuplicateTempEntry = entries.find((entry: any) => {
            if (
              entry?.item_number === itemToValidate?.item_number &&
              entry?.selected_customer === itemToValidate?.selected_customer
            ) {
              return true;
            }
            return false;
          });

          if (hasDuplicateTempEntry) {
            toast({
              title: "Duplicate Entry",
              description:
                "A temporary entry with the same values already exists.",
              variant: "destructive",
            });
            return;
          }
          // Add new entry with temp_id if not found
          const genericNewItemWithId: any = {
            ...itemToValidate,
            id: `temp_id_${levelId}_${nextIndex}`,
          };
          updateGenericThresholdLevel(genericNewItemWithId, levelId);

          toast({
            title: "New Entry Added",
            description: "A new entry has been added to the list.",
            variant: "default",
          });
        }
      } catch (error) {
        console.error(`Validation API error for ${levelId}:`, error);
        const genericNewItemWithId: any = {
          ...itemToValidate,
          id: `temp_id_${levelId}_${nextIndex}`,
        };
        updateGenericThresholdLevel(genericNewItemWithId, levelId);

        toast({
          title: "Entry Added",
          description: "Entry added successfully (validation unavailable).",
          variant: "default",
        });
      }
    },
    [
      levelThresholdConfig,
      levelMain,
      listForLevel,
      updateGenericThresholdLevel,
      validateThresholdEntry,
    ]
  );

  // Remove dynamic entry
  const removeDynamicEntry = useCallback(
    (levelId: string, entryId: string) => {
      const raw = listForLevel(levelId);
      const idx = raw.findIndex((r: any) => r.id === entryId);
      if (idx < 0) return;

      // Locally newly added entry should be removed from the list
      if (raw[idx].id.includes("temp_id")) {
        const filtered = raw.filter((r: any) => r.id !== entryId);

        setGenericThresholdLevel(filtered, levelId);
      } else {
        //dont delete but update the operation to delete
        const toDelete = { ...raw[idx], operation: RowOp.Delete as RowOp };
        updateGenericThresholdLevel(toDelete, levelId);
      }
      // Clear validation for this entry
      setValidationErrors((prev) => {
        const next = { ...prev };
        if (next[levelId]) {
          const kept: Record<string, string> = {};
          Object.entries(next[levelId]).forEach(([k, v]) => {
            if (!k.startsWith(`${entryId}:`)) kept[k] = v;
          });
          next[levelId] = kept;
        }
        return next;
      });
    },
    [updateGenericThresholdLevel, listForLevel, setGenericThresholdLevel]
  );

  return {
    levelMain,
    isOverrideEnabled,
    setIsOverrideEnabled,
    validationErrors,
    levelThresholdConfig,
    handleFieldChange,
    updateDynamicEntry,
    addDynamicEntry,
    removeDynamicEntry,
    listForLevel,
    validateLevelFields,
    isValidationLoading: validateThresholdEntry.isPending,
  };
};
