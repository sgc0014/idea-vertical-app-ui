"use client";

import {
  OrangeAlertStage,
  CustomerRecommendationStage,
  RedAlertStage,
} from "@/contexts/alert-context";

import { Section, Level, Field } from "@/hooks/data-fetching/useAlerts";
import { Button } from "@workspace/ui/components/button";
import { Trash2 } from "lucide-react";
import { memo, useCallback } from "react";
import FieldRenderer from "./field-renderer";

interface LevelEntryProps {
  entry: CustomerRecommendationStage | OrangeAlertStage | RedAlertStage;
  index: number;
  level: Level;
  onRemove: (levelId: string, entryId: string) => void;
  updateDynamicEntry: (
    levelId: string,
    entryId: string,
    fieldId: string,
    value: any
  ) => void;
  validationErrors: Record<string, Record<string, string>>;
}

const LevelEntry = memo(
  ({
    entry,
    level,
    onRemove,
    updateDynamicEntry,
    validationErrors,
  }: LevelEntryProps) => {
    const handleRemove = useCallback(() => {
      onRemove(level.id, entry.id);
    }, [onRemove, level.id, entry.id]);

    const renderSection = useCallback(
      (section: Section, levelId: string, entry: Record<string, any>) => {
        if (!section) {
          return (
            <div className="bg-sidebar rounded-lg p-4">
              <p className="text-sm text-gray-500">
                Invalid section configuration
              </p>
            </div>
          );
        }

        const title = section.title || "";

        const subtitle = section.subtitle || "";

        const name =
          entry.select_customer ||
          entry.customer_recommendation_select_customer ||
          entry.orange_select_customer ||
          entry.red_select_customer ||
          entry.selected_customer ||
          entry.item_number ||
          "Customer";

        const skuRaw =
          entry.customer_recommendation_sku ||
          entry.orange_sku ||
          entry.red_sku ||
          entry.sku ||
          "SKU";

        // Remove ** from front and back for display
        const sku = skuRaw
          ? skuRaw.toString().replace(/^\*\*/, "").replace(/\*\*$/, "")
          : "SKU";

        // Process title by removing SKU placeholder
        const processedTitle = title
          .replace("{selected_customer}", name)
          .replace("{item_number}", entry.item_number)
          .replace("{orange_sku}", sku)
          .replace("{red_sku}", sku)
          .replace("{customer_recommendation_sku}", "")
          .replace("{sku}", "");

        return (
          <div className="bg-background rounded-lg p-4 border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
            <div className="mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
              {/* If title includes count then it is so grading, show badge as per design */}

              <>
                <div className="text-sm font-medium text-text flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-black dark:bg-white"></span>
                  <span>{processedTitle}</span>
                  <span className="font-bold ml-1">{sku}</span>
                </div>
                {subtitle && (
                  <p className="text-sm text-text mt-1 ml-4">{subtitle}</p>
                )}
              </>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(() => {
                // Handle different section structures from the manifest
                let fieldsToRender: Field[] = [];

                if (section.fields && Array.isArray(section.fields)) {
                  // Standard case: section has fields array
                  fieldsToRender = section.fields;
                } else if (section.inputType && section.id && section.label) {
                  // Case where section itself is a field definition
                  fieldsToRender = [
                    {
                      id: section.id,
                      label: section.label,
                      inputType: section.inputType,
                      required: section.required || false,
                      minLimit: section.minLimit || 0,
                      maxLimit: section.maxLimit || 9999,
                    },
                  ];
                } else {
                  // No fields available
                  fieldsToRender = [];
                }

                return fieldsToRender.length > 0 ? (
                  fieldsToRender.map((field) => {
                    const val = entry[field.id] ?? "";
                    const err =
                      validationErrors[levelId]?.[`${field.id}`] || "";
                    return (
                      <div
                        key={field.id}
                        className={`mt-2 ${field.id === "sku" ? "col-span-2" : "col-span-1"}`}
                      >
                        <FieldRenderer
                          field={field}
                          value={val}
                          onChange={(v: any) =>
                            updateDynamicEntry(levelId, entry.id, field.id, v)
                          }
                          error={err}
                          showLabel={true}
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">
                      No fields configured for this section
                    </p>
                  </div>
                );
              })()}
            </div>
          </div>
        );
      },
      [updateDynamicEntry, validationErrors]
    );

    return (
      <div className="relative">
        {level.sections?.map((section) => (
          <div key={section.id}>{renderSection(section, level.id, entry)}</div>
        )) || (
          <div className="bg-sidebar rounded-lg p-4">
            <p className="text-sm text-gray-500">
              No configuration sections available
            </p>
          </div>
        )}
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

LevelEntry.displayName = "LevelEntry";

export default LevelEntry;
