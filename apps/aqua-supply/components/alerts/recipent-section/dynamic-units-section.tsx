import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { useDynamicUnits } from "@/hooks/use-dynamic-units";
import { cn } from "@workspace/ui/lib/utils";
import { displayRecipients, splitAlertId } from "@/utilities/alert-utils";
import { Plus, X } from "lucide-react";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface DynamicUnitsSectionProps {
  section: any;
  sectionIndex: number;
  inputValues: Record<string, string>;
  inputErrors: Record<string, string>;
  handleInputChange: (alertId: string, value: string) => void;
  addRecipient: (alertId: string, validation: string) => void;
  removeRecipient: (alertId: string, phone: string) => void;
  contextRecipients: any;
  expandedAlerts: Set<string>;
  toggleExpanded: (alertId: string) => void;
  isExpanded: (alertId: string) => boolean;
  saveRecipients: () => Promise<void>;
  isSaving: boolean;
  savingSection: string | null;
}

export function DynamicUnitsSection({
  section,
  sectionIndex,
  inputValues,
  inputErrors,
  handleInputChange,
  addRecipient,
  removeRecipient,
  contextRecipients,
  toggleExpanded,
  isExpanded,
  saveRecipients,
  isSaving,
  savingSection,
}: DynamicUnitsSectionProps) {
  const { t } = useTranslation();
  const { dynamicUnits, isLoading, error } = useDynamicUnits(
    section.dynamicUnitsConfig
  );

  return (
    <AccordionItem
      key={sectionIndex}
      value={`section-${sectionIndex}`}
      className="bg-sidebar border-b-0 rounded-lg px-4 dark:bg-gray-50"
    >
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center space-x-3">
          <h3 className="text-base font-semibold text-text">{t(section.title)}</h3>
        </div>
      </AccordionTrigger>

      <AccordionContent className="space-y-6 pt-4">
        {/* Stage-specific Recipients with Dynamic Units */}
        <div className="space-y-6">
          {section.stages?.map((stage: any) => {
            // Combine static alerts with dynamic units for this stage
            const staticAlerts = stage.alerts || [];
            // Derive canonical stage key: "Grading Stage" => "grading"
            const stageKey = (stage?.stage || "")
              .toLowerCase()
              .replace(/\s*stage\s*$/, "")
              .trim()
              .replace(/\s+/g, "_");
            const stageDynamicUnits = dynamicUnits.map((unit) => ({
              ...unit,
              id: `${stageKey}_${unit.id}`,
            }));
            const allAlerts = [...staticAlerts, ...stageDynamicUnits];

            return (
              <div
                key={stage.stage}
                className="bg-background-second rounded-lg border border-border px-4 py-3"
              >
                <h4 className="text-sm text-text mb-4 font-medium">
                  {t(stage.stage)}
                </h4>

                <div className="space-y-6">
                  {isLoading ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="text-sm text-gray-500">
                        {t("Loading dynamic units")}
                      </div>
                    </div>
                  ) : error ? (
                    <div className="flex items-center justify-center py-4">
                      <div className="text-sm text-red-500">
                        {t("Failed to load dynamic units")}
                      </div>
                    </div>
                  ) : (
                    allAlerts.map((alert: any) => {
                      const list = displayRecipients(
                        contextRecipients,
                        splitAlertId(alert.id)[0],
                        splitAlertId(alert.id)[1]
                      );

                      return (
                        <div
                          key={alert.id}
                          className="space-y-3 bg-sidebar rounded-lg p-4"
                        >
                          <div className="flex items-center space-x-1">
                            <div className={cn("p-1.5 rounded-md")}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={alert.icon}
                                alt="icon"
                                className="w-4 h-4"
                              />
                            </div>
                            <h5 className="text-sm font-medium text-text">
                              {t(alert.label)}
                            </h5>
                          </div>

                          {/* Existing recipients (effective view) */}
                          <div
                            className={list.length > 0 ? "space-y-2" : "hidden"}
                          >
                            <div className="flex flex-wrap gap-2">
                              {(() => {
                                const isAlertExpanded = isExpanded(alert.id);
                                const maxVisible = 3;
                                const visibleRecipients = isAlertExpanded
                                  ? list
                                  : list.slice(0, maxVisible);
                                const hiddenCount = list.length - maxVisible;

                                return (
                                  <>
                                    {visibleRecipients.map((phone) => (
                                      <Badge
                                        key={`${alert.id}-${phone}`}
                                        variant="secondary"
                                        className="bg-lightBrandPurple text-sm text-text hover:bg-lightBrandPurple dark:bg-gray-100 dark:text-text"
                                      >
                                        {phone}
                                        <button
                                          onClick={() =>
                                            removeRecipient(alert.id, phone)
                                          }
                                          className="ml-2 hover:bg-gray-200 rounded-full p-0.5"
                                        >
                                          <X className="h-3 w-3" />
                                        </button>
                                      </Badge>
                                    ))}
                                    {!isAlertExpanded && hiddenCount > 0 && (
                                      <Button
                                        variant="link"
                                        onClick={() => toggleExpanded(alert.id)}
                                        className="h-auto p-0 text-xs text-primary"
                                      >
                                        +{hiddenCount} {t("More")}
                                      </Button>
                                    )}
                                    {isAlertExpanded && hiddenCount > 0 && (
                                      <Button
                                        variant="link"
                                        onClick={() => toggleExpanded(alert.id)}
                                        className="h-auto p-0 text-xs text-primary"
                                      >
                                        {t("Show Less")}
                                      </Button>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          </div>

                          {/* Input for new recipients */}
                          <div className="flex items-start gap-2">
                            <Input
                              placeholder={t(alert.input.placeholder)}
                              value={inputValues[alert.id] || ""}
                              onChange={(e) =>
                                handleInputChange(alert.id, e.target.value)
                              }
                              className="flex-1"
                            />
                            <Button
                              onClick={() =>
                                addRecipient(alert.id, alert.input.validation)
                              }
                              disabled={
                                !inputValues[alert.id] ||
                                !!inputErrors[alert.id] ||
                                isSaving
                              }
                              size="sm"
                              className="px-3"
                            >
                              <Plus className="h-4 w-4" /> {t("Add")}
                            </Button>
                          </div>
                          {inputErrors[alert.id] && (
                            <p className="text-sm text-red-500">
                              {inputErrors[alert.id]}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Save button for Stage-specific Recipients */}
        <div className="flex w-full justify-end pt-2">
          <Button
            onClick={saveRecipients}
            disabled={isSaving && savingSection === "recipients"}
            className="bg-primary hover:bg-primary/90 w-full"
            size="sm"
          >
            {isSaving && savingSection === "recipients" ? t("Saving") : t("Save")}
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
