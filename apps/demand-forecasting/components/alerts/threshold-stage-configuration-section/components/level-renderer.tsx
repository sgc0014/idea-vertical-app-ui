"use client";

import {
  CustomerRecommendationStage,
  OrangeAlertStage,
  RedAlertStage,
} from "@/contexts/alert-context";
import { Level } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { memo, useState } from "react";
import EntriesTableDialog from "./entries-table-dialog";
import LevelEntry from "./level-entry";
import LevelMainSection from "./level-main-section";

interface LevelRendererProps {
  level: Level;
  entries: Array<
    CustomerRecommendationStage | OrangeAlertStage | RedAlertStage
  >;
  levelMain: Record<string, Record<string, any>>;
  validationErrors: Record<string, Record<string, string>>;
  isOverrideEnabled: boolean;
  levelSavingStates: Record<string, boolean>;
  savingSection: string | null;
  handleFieldChange: (levelId: string, fieldId: string, value: any) => void;
  addDynamicEntry: (levelId: string) => Promise<void>;
  removeDynamicEntry: (levelId: string, entryId: string) => void;
  isValidationLoading: boolean;
  updateDynamicEntry: (
    levelId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  saveLevelThresholds: (levelId: string) => void;
}

const LevelRenderer = memo(
  ({
    level,
    entries,
    validationErrors,
    isOverrideEnabled,
    levelSavingStates,
    savingSection,
    removeDynamicEntry,
    updateDynamicEntry,
    saveLevelThresholds,
  }: LevelRendererProps) => {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    // Separate entries: temp entries (show all) and saved entries (limit to 2)
    const tempEntries = entries.filter(
      (entry) => entry.id && entry.id.toString().includes("temp_id")
    );
    const savedEntries = entries.filter(
      (entry) => !entry.id || !entry.id.toString().includes("temp_id")
    );

    return (
      <div className="bg-background-second rounded-lg border px-4 py-3 border-border mb-4">
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-text mb-2">
            {level.label}
          </h3>
        </div>
        <LevelMainSection level={level} />
        <div className="flex gap-2 justify-between">
          {/* Dynamic entries */}
          {(savedEntries?.length > 0 || tempEntries?.length > 0) && (
            <div className="space-y-4 mb-2 w-full">
              {/* Always show all Temp entries */}
              {tempEntries.map(
                (
                  entry:
                    | CustomerRecommendationStage
                    | OrangeAlertStage
                    | RedAlertStage,
                  index: number
                ) => (
                  <LevelEntry
                    key={entry.id ?? `${level.id}-${index}`}
                    entry={entry}
                    index={index}
                    level={level}
                    onRemove={removeDynamicEntry}
                    updateDynamicEntry={updateDynamicEntry}
                    validationErrors={validationErrors}
                  />
                )
              )}
              {savedEntries
                .slice(0, 2)
                .map(
                  (
                    entry:
                      | CustomerRecommendationStage
                      | OrangeAlertStage
                      | RedAlertStage,
                    index: number
                  ) => (
                    <LevelEntry
                      key={entry.id ?? `${level.id}-${index}`}
                      entry={entry}
                      index={index}
                      level={level}
                      onRemove={removeDynamicEntry}
                      updateDynamicEntry={updateDynamicEntry}
                      validationErrors={validationErrors}
                    />
                  )
                )}

              {/* Show more button when there are more than 2 entries */}
              {savedEntries.length > 2 && (
                <div className="flex justify-center pt-2 w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsDialogOpen(true)}
                    className="w-full bg-transparent"
                  >
                    Show More
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
        {/* Individual level save button */}
        {isOverrideEnabled && (
          <Button
            onClick={() => saveLevelThresholds(level.id)}
            disabled={
              levelSavingStates[level.id as keyof typeof levelSavingStates] ||
              savingSection === level.id
            }
            variant="default"
            size="sm"
            className="w-full"
          >
            {levelSavingStates[level.id as keyof typeof levelSavingStates] ||
            savingSection === level.id
              ? "Saving..."
              : `Save`}
          </Button>
        )}

        {/* Entries table dialog */}
        <EntriesTableDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          level={level}
          entries={entries}
          onRemove={removeDynamicEntry}
          updateDynamicEntry={updateDynamicEntry}
          saveLevelThresholds={saveLevelThresholds}
          levelSavingStates={levelSavingStates}
          savingSection={savingSection}
        />
      </div>
    );
  }
);

LevelRenderer.displayName = "LevelRenderer";

export default LevelRenderer;
