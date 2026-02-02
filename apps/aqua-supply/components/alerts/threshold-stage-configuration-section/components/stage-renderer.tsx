"use client";

import {
  CookingStage,
  GradingStage,
  PackingStage,
  SoakingStage,
} from "@/contexts/alert-context";
import { Stage } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { memo, useState } from "react";
import EntriesTableDialog from "./entries-table-dialog";
import StageEntry from "./stage-entry";
import StageMainSection from "./stage-main-section";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface StageRendererProps {
  stage: Stage;
  entries: Array<GradingStage | CookingStage | PackingStage | SoakingStage>;
  stageMain: Record<string, Record<string, any>>;
  validationErrors: Record<string, Record<string, string>>;
  isOverrideEnabled: boolean;
  stageSavingStates: Record<string, boolean>;
  savingSection: string | null;
  handleFieldChange: (stageId: string, fieldId: string, value: any) => void;
  addDynamicEntry: (stageId: string) => Promise<void>;
  removeDynamicEntry: (stageId: string, entryId: string) => void;
  isValidationLoading: boolean;
  updateDynamicEntry: (
    stageId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  saveStageThresholds: (stageId: string) => void;
  hasChanges: boolean;
}

const StageRenderer = memo(
  ({
    stage,
    entries,
    validationErrors,
    isOverrideEnabled,
    stageSavingStates,
    savingSection,
    removeDynamicEntry,
    updateDynamicEntry,
    saveStageThresholds,
    hasChanges,
  }: StageRendererProps) => {
    const { t } = useTranslation();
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
            {t(stage.label)}
          </h3>
        </div>
        <StageMainSection stage={stage} />
        <div className="flex gap-2 justify-between">
          {/* Dynamic entries */}
          {(savedEntries?.length > 0 || tempEntries?.length > 0) && (
            <div className="space-y-4 mb-2 w-full">
              {/* Always show all Temp entries */}
              {tempEntries.map(
                (
                  entry:
                    | GradingStage
                    | CookingStage
                    | PackingStage
                    | SoakingStage,
                  index: number
                ) => (
                  <StageEntry
                    key={entry.id ?? `${stage.id}-${index}`}
                    entry={entry}
                    index={index}
                    stage={stage}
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
                      | GradingStage
                      | CookingStage
                      | PackingStage
                      | SoakingStage,
                    index: number
                  ) => (
                    <StageEntry
                      key={entry.id ?? `${stage.id}-${index}`}
                      entry={entry}
                      index={index}
                      stage={stage}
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
                    {t("Show More")}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
        {/* Individual stage save button */}
        {isOverrideEnabled && (
          <Button
            onClick={() => saveStageThresholds(stage.id)}
            disabled={
              stageSavingStates[stage.id as keyof typeof stageSavingStates] ||
              savingSection === stage.id ||
              !hasChanges
            }
            variant="default"
            size="sm"
            className="w-full"
          >
            {stageSavingStates[stage.id as keyof typeof stageSavingStates] ||
            savingSection === stage.id
              ? t("Saving")
              : t("Save") + " " + t(stage.label)}
          </Button>
        )}

        {/* Entries table dialog */}
        <EntriesTableDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          stage={stage}
          entries={entries}
          onRemove={removeDynamicEntry}
          updateDynamicEntry={updateDynamicEntry}
          saveStageThresholds={saveStageThresholds}
          stageSavingStates={stageSavingStates}
          savingSection={savingSection}
          hasChanges={hasChanges}
        />
      </div>
    );
  }
);

StageRenderer.displayName = "StageRenderer";

export default StageRenderer;
