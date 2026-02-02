"use client";

import { Stage } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { Plus, Loader2 } from "lucide-react";
import { memo } from "react";
import { useThresholdConfiguration } from "@/hooks/use-threshold-configuration";
import FieldRenderer from "./field-renderer";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface StageMainSectionProps {
  stage: Stage;
}

const StageMainSection = memo(({ stage }: StageMainSectionProps) => {
  const { t } = useTranslation();
  const {
    stageMain,
    isOverrideEnabled,
    validationErrors,
    handleFieldChange,
    addDynamicEntry,
    isValidationLoading,
  } = useThresholdConfiguration();

  return (
    <div className="bg-background-second mb-2 px-4 py-3 rounded-lg border border-border">
      <p className="font-semibold text-text mb-2 text-sm">
        {t(stage.description)}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 sm:grid-cols-1 gap-4 mb-6">
        {stage.fields.map((field) => {
          return (
            <div
              key={field.id}
              className={`${field.id.includes("sku") || field.id.includes("species") ? "col-span-1 md:col-span-2" : "col-span-1"}`}
            >
              <FieldRenderer
                field={field}
                value={stageMain[stage.id]?.[field.id] ?? ""}
                onChange={(value) =>
                  handleFieldChange(stage.id, field.id, value)
                }
                error={validationErrors[stage.id]?.[field.id]}
                showLabel={false}
              />
            </div>
          );
        })}
      </div>

      {/* Validation errors for main fields */}
      {validationErrors[stage.id]?.main_fields && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">
            {t(validationErrors[stage.id].main_fields)}
          </p>
        </div>
      )}

      <div className="flex gap-2 justify-end">
        {stage.actions.map((action) => (
          <Button
            key={action.id}
            onClick={async () => await addDynamicEntry(stage.id)}
            variant="outline"
            disabled={!isOverrideEnabled || isValidationLoading}
          >
            {isValidationLoading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Plus className="h-4 w-4 mr-2" />
            )}
            {isValidationLoading ? t("Adding") : t("Add")}
          </Button>
        ))}
      </div>
    </div>
  );
});

StageMainSection.displayName = "StageMainSection";

export default StageMainSection;
