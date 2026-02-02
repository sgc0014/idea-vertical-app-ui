"use client";

import {
  CookingStage,
  GradingStage,
  PackingStage,
  SoakingStage,
} from "@/contexts/alert-context";
import { Section, Stage } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { Trash2 } from "lucide-react";
import { memo, useCallback } from "react";
import { Badge } from "@workspace/ui/components/badge";
import FieldRenderer from "./field-renderer";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface StageEntryProps {
  entry: GradingStage | CookingStage | PackingStage | SoakingStage;
  index: number;
  stage: Stage;
  onRemove: (stageId: string, entryId: string) => void;
  updateDynamicEntry: (
    stageId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  validationErrors: Record<string, Record<string, string>>;
}

const StageEntry = memo(
  ({
    entry,
    stage,
    onRemove,
    updateDynamicEntry,
    validationErrors,
  }: StageEntryProps) => {
    const { t } = useTranslation();
    const handleRemove = useCallback(() => {
      onRemove(stage.id, entry.id);
    }, [onRemove, stage.id, entry.id]);

    const renderSection = useCallback(
      (section: Section, stageId: string, entry: Record<string, any>) => {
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
        const showBadge =
          title.includes("count") || subtitle.includes("species_name");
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
          <div className="bg-sidebar rounded-lg p-4">
            <div className="mb-4">
              {/* If title includes count then it is so grading, show badge as per design */}
              {showBadge ? (
                <div className="flex items-center gap-2">
                  <Badge className="text-sm font-medium text-text bg-sidebar-border hover:bg-sidebar-border/80">
                    {t(title)}
                  </Badge>
                  {subtitle && (
                    <p className="text-sm text-text">{t(subtitle)}</p>
                  )}
                </div>
              ) : (
                <>
                  <h4 className="text-sm font-medium text-text">{t(title)}</h4>
                  {subtitle && (
                    <p className="text-sm text-text">{t(subtitle)}</p>
                  )}
                </>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {section.fields.map((field) => {
                const val = entry[field.id] ?? "";
                const err = validationErrors[stageId]?.[`${field.id}`] || "";
                return (
                  <div
                    key={field.id}
                    className={`${field.id === "sku" ? "col-span-2" : "col-span-1"}`}
                  >
                    
                    <FieldRenderer
                      field={field}
                      value={val}
                      onChange={(v: any) =>
                        updateDynamicEntry(stageId, entry.id, field.id, v)
                      }
                      error={err}
                      showLabel={true}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        );
      },
      [updateDynamicEntry, validationErrors]
    );

    return (
      <div className="relative">
        {stage.sections.map((section) => (
          <div key={section.id}>{renderSection(section, stage.id, entry)}</div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleRemove}
          className="absolute top-2 right-2 h-6 w-6 p-0"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    );
  }
);

StageEntry.displayName = "StageEntry";

export default StageEntry;
