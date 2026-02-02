"use client";

import { RowOp, useAlert } from "@/contexts/alert-context";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import { toast } from "@/hooks/use-toast";
import { Switch } from "@workspace/ui/components/switch";
import { memo, useCallback, useMemo, useState } from "react";
import StageRenderer from "./components/stage-renderer";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

function ThresholdConfiguration() {
  const { t } = useTranslation();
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
    isValidationLoading,
    hasChanges,
    resetOriginalState,
  } = useThresholdConfiguration();

  const { saveStageConfig, stageSavingStates } = useAlert();

  const [savingSection, setSavingSection] = useState<string | null>(null);
  // Save function for individual stage thresholds
  const saveStageThresholds = useCallback(
    async (stageId: string) => {
      setSavingSection(stageId);
      try {
        await saveStageConfig(stageId as any);
        resetOriginalState(stageId);
        toast({
          title: t("Success"),
          description: `${t(stageId.charAt(0).toUpperCase() + stageId.slice(1))} threshold settings saved successfully`,
        });
      } catch (error) {
        console.error(error);
        toast({
          title: t("Error"),
          description: `Failed to save ${stageId} threshold settings`,
          variant: "destructive",
        });
      } finally {
        setSavingSection(null);
      }
    },
    [saveStageConfig, resetOriginalState]
  );

  // Memoize filtered entries for each stage
  const getFilteredEntries = useCallback(
    (stageId: string) => {
      return (
        listForStage(stageId)?.filter(
          (row: any) => row?.operation !== RowOp.Delete
        ) ?? []
      );
    },
    [listForStage]
  );

  // Memoized entries map for better performance
  const entriesMap = useMemo(() => {
    const map: Record<string, Array<any>> = {};
    if (stageThresholdConfig?.stages) {
      stageThresholdConfig.stages.forEach((stage) => {
        map[stage.id] = getFilteredEntries(stage.id);
      });
    }
    return map;
  }, [stageThresholdConfig?.stages, getFilteredEntries]);

  // Memoize the rendered stages to prevent re-computation
  const renderedStages = useMemo(() => {
    if (!isOverrideEnabled || !stageThresholdConfig?.stages) {
      return null;
    }
    return stageThresholdConfig.stages.map((stage) => (
      <StageRenderer
        key={stage.id}
        stage={stage}
        entries={entriesMap[stage.id] || []}
        stageMain={stageMain}
        validationErrors={validationErrors}
        isOverrideEnabled={isOverrideEnabled}
        stageSavingStates={stageSavingStates}
        savingSection={savingSection}
        handleFieldChange={handleFieldChange}
        addDynamicEntry={addDynamicEntry}
        removeDynamicEntry={removeDynamicEntry}
        updateDynamicEntry={updateDynamicEntry}
        saveStageThresholds={saveStageThresholds}
        isValidationLoading={isValidationLoading}
        hasChanges={hasChanges(stage.id)}
      />
    ));
  }, [
    isOverrideEnabled,
    stageThresholdConfig?.stages,
    entriesMap,
    stageMain,
    validationErrors,
    stageSavingStates,
    savingSection,
    handleFieldChange,
    addDynamicEntry,
    removeDynamicEntry,
    updateDynamicEntry,
    saveStageThresholds,
    isValidationLoading,
    hasChanges,
  ]);

  return (
    <div className="px-4 py-4 border-b-0 bg-sidebar rounded-lg dark:bg-gray-50 ">
      {/* Toggle */}
      <div className="flex items-center justify-between  ">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-base font-semibold text-text">
              {t(stageThresholdConfig?.title || "")}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 font-medium">
            {isOverrideEnabled ? t("Override") : t("Override")}
          </span>
          <Switch
            checked={isOverrideEnabled}
            onCheckedChange={setIsOverrideEnabled}
          />
        </div>
      </div>

      {/* Stages */}
      <div className={isOverrideEnabled ? "mt-4" : ""}>{renderedStages}</div>
    </div>
  );
}

// Wrap with memo to prevent re-renders when props haven't changed
export default memo(ThresholdConfiguration);
