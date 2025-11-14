"use client";

import { RowOp, useAlert } from "@/contexts/alert-context";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import { toast } from "@/hooks/use-toast";
import { Switch } from "@workspace/ui/components/switch";
import { memo, useCallback, useMemo, useState } from "react";
import LevelRenderer from "./components/level-renderer";

function ThresholdConfiguration() {
  const {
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
    isValidationLoading,
  } = useThresholdConfiguration();

  const { saveLevelConfig, levelSavingStates } = useAlert();

  const [savingSection, setSavingSection] = useState<string | null>(null);
  // Save function for individual level thresholds
  const saveLevelThresholds = useCallback(
    async (levelId: string) => {
      setSavingSection(levelId);
      try {
        await saveLevelConfig(levelId as any);

        console.log("levelId", levelId);
        toast({
          title: "Success",
          description: `${levelId.replace("_", " ")} threshold settings saved successfully`,
        });
      } catch (error) {
        console.error(error);
        toast({
          title: "Error",
          description: `Failed to save ${levelId} threshold settings`,
          variant: "destructive",
        });
      } finally {
        setSavingSection(null);
      }
    },
    [saveLevelConfig]
  );

  // Memoize filtered entries for each level
  const getFilteredEntries = useCallback(
    (levelId: string) => {
      return (
        listForLevel(levelId)?.filter(
          (row: any) => row?.operation !== RowOp.Delete
        ) ?? []
      );
    },
    [listForLevel]
  );

  // Memoized entries map for better performance
  const entriesMap = useMemo(() => {
    const map: Record<string, Array<any>> = {};
    if (levelThresholdConfig?.levels) {
      levelThresholdConfig.levels.forEach((level) => {
        map[level.id] = getFilteredEntries(level.id);
      });
    }
    return map;
  }, [levelThresholdConfig?.levels, getFilteredEntries]);

  // Memoize the rendered levels to prevent re-computation
  const renderedLevels = useMemo(() => {
    if (!isOverrideEnabled || !levelThresholdConfig?.levels) {
      return null;
    }
    return levelThresholdConfig.levels.map((level) => (
      <LevelRenderer
        key={level.id}
        level={level}
        entries={entriesMap[level.id] || []}
        levelMain={levelMain}
        validationErrors={validationErrors}
        isOverrideEnabled={isOverrideEnabled}
        levelSavingStates={levelSavingStates}
        savingSection={savingSection}
        handleFieldChange={handleFieldChange}
        addDynamicEntry={addDynamicEntry}
        removeDynamicEntry={removeDynamicEntry}
        updateDynamicEntry={updateDynamicEntry}
        saveLevelThresholds={saveLevelThresholds}
        isValidationLoading={isValidationLoading}
      />
    ));
  }, [
    isOverrideEnabled,
    levelThresholdConfig?.levels,
    entriesMap,
    levelMain,
    validationErrors,
    levelSavingStates,
    savingSection,
    handleFieldChange,
    addDynamicEntry,
    removeDynamicEntry,
    updateDynamicEntry,
    saveLevelThresholds,
    isValidationLoading,
  ]);

  return (
    <div className="px-4 py-4 border-b-0 bg-sidebar rounded-lg dark:bg-gray-50 ">
      {/* Toggle */}
      <div className="flex items-center justify-between  ">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-base font-semibold text-text">
              {levelThresholdConfig?.title}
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

      {/* Levels */}
      <div className={isOverrideEnabled ? "mt-4" : ""}>{renderedLevels}</div>
    </div>
  );
}

// Wrap with memo to prevent re-renders when props haven't changed
export default memo(ThresholdConfiguration);
