import {
  RowOp,
  useAlert,
  GradingStage,
  CookingStage,
  PackingStage,
  SoakingStage,
} from "@/contexts/alert-context";
import {
  Stage,
  useValidateThresholdEntry,
} from "@/hooks/data-fetching/useAlerts";
import { validateField } from "@/utilities/alert-utils";
import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import { toast } from "@/hooks/use-toast";

export const useThresholdConfiguration = () => {
  const {
    alertManifest,
    updateGenericThresholdStage,
    thresholdGradingStage,
    thresholdCookingStage,
    thresholdPackingStage,
    thresholdSoakingStage,
    setGenericThresholdStage,
  } = useAlert();

  // Validation mutation
  const validateThresholdEntry = useValidateThresholdEntry();

  const alertManifestJson = alertManifest?.manifests?.[0]?.alert_manifest_json;
  const stageThresholdConfig = useMemo(
    () => alertManifestJson?.stage_threshold_config,
    [alertManifestJson?.stage_threshold_config]
  );

  const [stageMain, setStageMain] = useState<
    Record<string, Record<string, any>>
  >(() => {
    const initial: Record<string, Record<string, any>> = {};
    stageThresholdConfig?.stages.forEach((stage) => {
      initial[stage.id] = {};
      stage.fields.forEach((f) => {
        initial[stage.id][f.id] =
          f.default ?? (f.inputType === "number" ? 0 : "");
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

  // Get list for specific stage (must be defined before useEffects that use it)
  const listForStage = useCallback(
    (stageId: string) => {
      switch (stageId) {
        default:
          return [];
        case "grading":
          return thresholdGradingStage;
        case "cooking":
          return thresholdCookingStage;
        case "packing":
          return thresholdPackingStage;
        case "soaking":
          return thresholdSoakingStage;
      }
    },
    [
      thresholdGradingStage,
      thresholdCookingStage,
      thresholdPackingStage,
      thresholdSoakingStage,
    ]
  );

  // Track original state for change detection
  const originalStageMainRef = useRef<Record<string, Record<string, any>>>({});
  const originalEntriesRef = useRef<
    Record<
      string,
      Array<GradingStage | CookingStage | PackingStage | SoakingStage>
    >
  >({});

  // Initialize original state when data is first loaded
  useEffect(() => {
    if (stageThresholdConfig?.stages) {
      // Store original stageMain state
      const initial: Record<string, Record<string, any>> = {};
      stageThresholdConfig.stages.forEach((stage) => {
        initial[stage.id] = {};
        stage.fields.forEach((f) => {
          initial[stage.id][f.id] = f.default ?? "";
        });
      });
      originalStageMainRef.current = JSON.parse(JSON.stringify(initial));
    }
  }, [stageThresholdConfig?.stages]);

  // Track original entries when they're loaded (initialize once when data arrives)
  useEffect(() => {
    if (stageThresholdConfig?.stages) {
      stageThresholdConfig.stages.forEach((stage) => {
        const entries = listForStage(stage.id);
        // Only initialize original state if we haven't set it yet
        if (!originalEntriesRef.current[stage.id] && entries) {
          // Deep clone to avoid reference issues, filter out entries with operations
          const cleanEntries = entries.filter(
            (e: any) => !e.operation && !e.id?.toString().includes("temp_id")
          );
          // Store original state (even if empty)
          originalEntriesRef.current[stage.id] = JSON.parse(
            JSON.stringify(cleanEntries)
          );
        }
      });
    }
  }, [
    thresholdGradingStage,
    thresholdCookingStage,
    thresholdPackingStage,
    thresholdSoakingStage,
    stageThresholdConfig?.stages,
    listForStage,
  ]);

  // Check if there are changes for a specific stage
  const hasChanges = useCallback(
    (stageId: string): boolean => {
      // Check if stageMain has changed
      const originalMain = originalStageMainRef.current[stageId] || {};
      const currentMain = stageMain[stageId] || {};

      // Compare stageMain fields
      const mainChanged =
        Object.keys(currentMain).some(
          (key) => originalMain[key] !== currentMain[key]
        ) ||
        Object.keys(originalMain).some(
          (key) => originalMain[key] !== currentMain[key]
        );

      if (mainChanged) return true;

      // Check if entries have changed
      const originalEntries =
        originalEntriesRef.current[stageId]?.map((e) => {
          const { operation, ...rest } = e as any;
          return rest;
        }) || [];
      const currentEntries = listForStage(stageId) || [];

      // Check for new entries (temp_id entries)
      const hasNewEntries = currentEntries.some((e: any) =>
        e.id?.toString().includes("temp_id")
      );
      if (hasNewEntries) return true;

      // Check for deleted entries
      const hasDeletedEntries = currentEntries.some(
        (e: any) => e.operation === RowOp.Delete
      );
      if (hasDeletedEntries) return true;

      // Check for updated entries
      const hasUpdatedEntries = currentEntries.some((current: any) => {
        if (current.id?.toString().includes("temp_id")) return false;
        if (current.operation === RowOp.Delete) return false;

        const original = originalEntries.find((o: any) => o.id === current.id);
        if (!original) return false;

        // Compare all fields except operation
        const { operation: _, ...currentWithoutOp } = current;
        const originalWithoutOp = original;

        return (
          JSON.stringify(currentWithoutOp) !== JSON.stringify(originalWithoutOp)
        );
      });

      return hasUpdatedEntries;
    },
    [stageMain, listForStage]
  );

  // Reset original state after save (to be called after successful save)
  const resetOriginalState = useCallback(
    (stageId: string) => {
      // Reset stageMain to current values
      originalStageMainRef.current[stageId] = JSON.parse(
        JSON.stringify(stageMain[stageId] || {})
      );

      // Reset entries to current values (excluding temp entries and deleted entries)
      const currentEntries = listForStage(stageId) || [];
      originalEntriesRef.current[stageId] = JSON.parse(
        JSON.stringify(
          currentEntries.filter(
            (e: any) =>
              !e.id?.toString().includes("temp_id") &&
              e.operation !== RowOp.Delete
          )
        )
      );
    },
    [stageMain, listForStage]
  );

  // Handle field changes - optimized to prevent unnecessary state updates
  const handleFieldChange = useCallback(
    (stageId: string, fieldId: string, rawValue: any) => {
      const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
      const field = stage?.fields.find((f) => f.id === fieldId);

      // Cast numbers
      let value: any = rawValue;
      if (field?.inputType === "number") {
        const n = Number(rawValue);
        value = Number.isFinite(n) ? n : rawValue;
      }

      // Check if value actually changed to prevent unnecessary updates
      const currentValue = stageMain[stageId]?.[fieldId];
      if (currentValue === value) return;

      // Validate field
      if (field) {
        const { isValid, error } = validateField(field, value);
        const newError = isValid ? "" : error || "";
        const currentError = validationErrors[stageId]?.[fieldId] || "";

        // Only update validation errors if they actually changed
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
      setStageMain((prev) => ({
        ...prev,
        [stageId]: { ...(prev[stageId] || {}), [fieldId]: value },
      }));
    },
    [stageThresholdConfig, stageMain, validationErrors]
  );

  // Update dynamic entry - optimized to prevent unnecessary updates
  const updateDynamicEntry = useCallback(
    (stageId: string, entryId: string, fieldId: string, rawValue: any) => {
      const stage = stageThresholdConfig?.stages.find(
        (s: Stage) => s.id === stageId
      );
      const sectionField = stage?.sections
        .find((sec) => sec.fields.some((f) => f.id === fieldId))
        ?.fields.find((f) => f.id === fieldId);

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
      const raw = listForStage(stageId);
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
      updateGenericThresholdStage(updated, stageId);
    },
    [
      stageThresholdConfig,
      updateGenericThresholdStage,
      listForStage,
      validationErrors,
    ]
  );

  // Add dynamic entry
  const addDynamicEntry = useCallback(
    async (stageId: string) => {
      const stage = stageThresholdConfig?.stages.find((s) => s.id === stageId);
      if (!stage) return;

      const entries = listForStage(stageId);
      const nextIndex = entries.length;
      const base: Record<string, any> = {};
      stage.sections.forEach((sec) =>
        sec.fields.forEach((f) => {
          base[f.id] =
            base[f.id] ?? f.default ?? (f.inputType === "number" ? 0 : "");
        })
      );

      const genericNewItem = stageMain[stageId] || {};

      // Prepare the item for validation
      const itemToValidate: any = {
        ...genericNewItem,
      };

      //BAD PRACTICE: Convert min_count and max_count to grading_count for now
      if (stageId.includes("grading")) {
        itemToValidate["grading_count"] =
          `${itemToValidate?.min_count}-${itemToValidate?.max_count}`;
      }

      try {
        // Call validation API to check if entry already exists
        const validationResponse = await validateThresholdEntry.mutateAsync({
          stageId,
          itemData: itemToValidate,
        });

        if (
          validationResponse?.data?.items &&
          validationResponse?.data?.items?.length > 0 &&
          validationResponse.data.items[0]?.isExist
        ) {
          // Use existing entry if found
          const existingEntry =
            validationResponse.data.items[0]?.[`${stageId}Threshold`];
          updateGenericThresholdStage(existingEntry, stageId);

          toast({
            title: "Entry Found",
            description: "An existing entry was found and added to the list.",
            variant: "default",
          });
        } else {
          // STATIC LOGIC: Prevent duplicate temp entries with same values for grading
          const hasDuplicateTempEntry = entries.find((entry: any) => {
            if (
              stageId.includes("grading") &&
              entry?.grading_count === itemToValidate?.grading_count &&
              entry?.species_name === itemToValidate?.species_name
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
            id: `temp_id_${stageId}_${nextIndex}`,
          };
          updateGenericThresholdStage(genericNewItemWithId, stageId);

          toast({
            title: "New Entry Added",
            description: "A new entry has been added to the list.",
            variant: "default",
          });
        }
      } catch (error) {
        console.error(`Validation API error for ${stageId}:`, error);
        // Fallback: Add with temp_id if validation fails
        const genericNewItemWithId: any = {
          ...itemToValidate,
          id: `temp_id_${stageId}_${nextIndex}`,
        };
        updateGenericThresholdStage(genericNewItemWithId, stageId);

        toast({
          title: "Entry Added",
          description: "Entry added successfully (validation unavailable).",
          variant: "default",
        });
      }
    },
    [
      stageThresholdConfig,
      stageMain,
      listForStage,
      updateGenericThresholdStage,
      validateThresholdEntry,
    ]
  );

  // Remove dynamic entry
  const removeDynamicEntry = useCallback(
    (stageId: string, entryId: string) => {
      const raw = listForStage(stageId);
      const idx = raw.findIndex((r: any) => r.id === entryId);
      if (idx < 0) return;

      // Locally newly added entry should be removed from the list
      if (raw[idx].id.includes("temp_id")) {
        const filtered = raw.filter((r: any) => r.id !== entryId);

        setGenericThresholdStage(filtered, stageId);
      } else {
        //dont delete but update the operation to delete
        const toDelete = { ...raw[idx], operation: RowOp.Delete as RowOp };
        updateGenericThresholdStage(toDelete, stageId);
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
    },
    [updateGenericThresholdStage, listForStage, setGenericThresholdStage]
  );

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
    isValidationLoading: validateThresholdEntry.isPending,
    hasChanges,
    resetOriginalState,
  };
};
