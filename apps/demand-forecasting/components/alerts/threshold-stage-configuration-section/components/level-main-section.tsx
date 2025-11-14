"use client";

import { Level } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { Plus, Loader2 } from "lucide-react";
import { memo } from "react";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import FieldRenderer from "./field-renderer";

interface LevelMainSectionProps {
  level: Level;
}

const LevelMainSection = memo(({ level }: LevelMainSectionProps) => {
  const {
    levelMain,
    isOverrideEnabled,
    validationErrors,
    handleFieldChange,
    addDynamicEntry,
    isValidationLoading,
  } = useThresholdConfiguration();

  return (
    <div className="bg-blue-50/50 dark:bg-blue-950/30 mb-2 px-4 py-3 rounded-lg border-2 border-dashed border-blue-200 dark:border-blue-700">
      <p className="font-semibold text-text mb-6 text-sm flex items-center gap-2">
        <span className="text-blue-600 dark:text-blue-400">➕</span>
        {level.description}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 mt-2">
        {level.fields.map((field) => {
          return (
            <div key={field.id}>
              <FieldRenderer
                field={field}
                value={levelMain[level.id]?.[field.id] ?? ""}
                onChange={(value) =>
                  handleFieldChange(level.id, field.id, value)
                }
                error={validationErrors[level.id]?.[field.id]}
                showLabel={true}
              />
            </div>
          );
        })}
      </div>

      {/* Validation errors for main fields */}
      {validationErrors[level.id]?.main_fields && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md">
          <p className="text-sm text-red-600 dark:text-red-400">
            {validationErrors[level.id].main_fields}
          </p>
        </div>
      )}

      <div className="flex gap-2 justify-end">
        {level.actions.map((action) => (
          <Button
            key={action.id}
            onClick={async () => await addDynamicEntry(level.id)}
            variant="outline"
            disabled={!isOverrideEnabled || isValidationLoading}
          >
            {isValidationLoading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {isValidationLoading ? "Adding..." : "Add"}
          </Button>
        ))}
      </div>
    </div>
  );
});

LevelMainSection.displayName = "LevelMainSection";

export default LevelMainSection;
