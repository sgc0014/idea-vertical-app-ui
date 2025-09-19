"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Switch } from "@workspace/ui/components/switch";
import { useAlert } from "@/contexts/alert-context";
import { useSaveAlertSettings } from "@/hooks/data-fetching/useAlerts";
import { useAlertSettings } from "@/hooks/use-alert-settings";
import { toast } from "@/hooks/use-toast";
import { cn } from "@workspace/ui/lib/utils";
import { displayRecipients, splitAlertId } from "@/utilities/alert-utils";
import { PanelRightOpen, Plus, Settings, X } from "lucide-react";
import { useMemo, useState } from "react";

interface AlertSettingsProps {
  className?: string;
  toggleSettings?: () => void;
}

export default function AlertSettings({
  className,
  toggleSettings,
}: AlertSettingsProps) {
  const {
    alertTypeStates,
    inputValues,
    inputErrors,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    addRecipient,
    removeRecipient,
  } = useAlertSettings();

  const {
    recipients: contextRecipients,
    alertSettings,
    recipients,
  } = useAlert();
  const { mutateAsync: saveSettings, isPending: isSaving } =
    useSaveAlertSettings();
  const [savingSection, setSavingSection] = useState<string | null>(null);

  // State to track expanded/collapsed state for each alert
  const [expandedAlerts, setExpandedAlerts] = useState<Set<string>>(new Set());

  // Helper functions for expand/collapse functionality
  const toggleExpanded = (alertId: string) => {
    setExpandedAlerts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(alertId)) {
        newSet.delete(alertId);
      } else {
        newSet.add(alertId);
      }
      return newSet;
    });
  };

  const isExpanded = (alertId: string) => expandedAlerts.has(alertId);

  // Save functions for each section
  const saveAlertStatus = async () => {
    setSavingSection("alert_status");
    try {
      const alertStatus = alertSettings.alert_status.reduce(
        (acc, status) => {
          const key = status.alert_type;
          acc[key] = status.status;
          return acc;
        },
        {} as Record<string, boolean>
      );

      await saveSettings({
        alert_status: alertStatus,
      });
      toast({
        title: "Success",
        description: "Alert settings saved successfully",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to save alert settings",
        variant: "destructive",
      });
    } finally {
      setSavingSection(null);
    }
  };

  const saveRecipients = async () => {
    setSavingSection("recipients");
    try {
      // Helper function to compare current vs original and get only changes
      const getRecipientChanges = (
        currentRecipients: any[],
        originalStageRecipients: any[],
        alertType: string
      ) => {
        const currentRecipient = currentRecipients.find(
          (r) => r.alert_type.toLowerCase() === alertType.toLowerCase()
        );
        const originalRecipient = originalStageRecipients.find(
          (r) => r.alert_type.toLowerCase() === alertType.toLowerCase()
        );

        if (!currentRecipient) return null;

        const currentAdd = currentRecipient.value.add || [];
        const currentRemove = currentRecipient.value.remove || [];
        const originalAdd = originalRecipient?.value.add || [];

        // Find newly added recipients (in current add but not in original add)
        const newlyAdded = currentAdd.filter(
          (phone: string) => !originalAdd.includes(phone)
        );

        // Find newly removed recipients (exist in original but not in current)
        // This means they were in the original add array but are now in the current remove array
        const newlyRemoved = originalAdd.filter(
          (phone: string) =>
            currentRemove.includes(phone) && !currentAdd.includes(phone)
        );

        // Only return if there are actual changes
        if (newlyAdded.length === 0 && newlyRemoved.length === 0) return null;

        return {
          [alertType.toUpperCase()]: {
            add: newlyAdded,
            remove: newlyRemoved,
          },
        };
      };

      // Stage configuration mapping
      const stageConfig = {
        GRADING_STAGE: {
          recipients: recipients.grading.recipients,
          originalRecipients: alertSettings.stages.grading.recipients,
          alertTypes: ["yield_anomalies", "quality_issues"],
        },
        COOKING_STAGE: {
          recipients: recipients.cooking.recipients,
          originalRecipients: alertSettings.stages.cooking.recipients,
          alertTypes: ["quality_issues", "process_delays"],
        },
        SOAKING_STAGE: {
          recipients: recipients.soaking.recipients,
          originalRecipients: alertSettings.stages.soaking.recipients,
          alertTypes: ["yield_anomalies", "quality_issues", "process_delays"],
        },
        PACKING_STAGE: {
          recipients: recipients.packing.recipients,
          originalRecipients: alertSettings.stages.packing.recipients,
          alertTypes: ["yield_anomalies", "quality_issues"],
        },
      };

      // Build stages with changes
      const stages: any = {};
      Object.entries(stageConfig).forEach(([stageKey, config]) => {
        const changes: any = {};

        config.alertTypes.forEach((alertType) => {
          const change = getRecipientChanges(
            config.recipients,
            config.originalRecipients,
            alertType
          );
          if (change) {
            Object.assign(changes, change);
          }
        });

        if (Object.keys(changes).length > 0) {
          stages[stageKey] = changes;
        }
      });

      // Only send if there are actual changes
      if (Object.keys(stages).length === 0) {
        toast({
          title: "Info",
          description: "No recipient changes to save",
        });
        return;
      }

      await saveSettings({ stages });
      toast({
        title: "Success",
        description: "Recipients saved successfully",
      });
    } catch (error) {
      console.error(error);
    } finally {
      setSavingSection(null);
    }
  };

  // Precompute sections from manifest for stable rendering
  const sections = useMemo(
    () => alertSettingsData?.sections ?? [],
    [alertSettingsData]
  );

  return (
    <div className={cn("space-y-8", className)}>
      {/* Header */}
      <div className="flex items-center justify-between space-x-3">
        <div className="flex items-center gap-3">
          <div className=" rounded-lg ">
            <Settings className="h-5 w-5 text-gray-900" />
          </div>
          <h2 className="text-lg font-semibold text-text">
            {alertSettingsData?.title || "Alert Settings"}
          </h2>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSettings}
          className="h-8 w-8"
          title="Collapse Settings"
        >
          <PanelRightOpen className="h-4 w-4" />
        </Button>
      </div>

      {/* Sections as Accordion */}
      <Accordion type="multiple" className="space-y-4">
        {sections.map((section: any, sectionIndex: number) => (
          <AccordionItem
            key={sectionIndex}
            value={`section-${sectionIndex}`}
            className="bg-sidebar border-b-0 rounded-lg px-4 dark:bg-gray-50"
          >
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center space-x-3">
                <h3 className="text-base font-semibold text-text">
                  {section.title}
                </h3>
              </div>
            </AccordionTrigger>

            <AccordionContent className="space-y-6 pt-4">
              {/* Alert Type Toggles */}
              {section.items && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1  gap-5">
                    {section.items.map((alertType: any) => {
                      const idLower = alertType.id.toLowerCase();

                      return (
                        <div
                          key={alertType.id}
                          className="flex items-center justify-between "
                        >
                          <div className="flex items-center space-x-3">
                            <div>
                              <div className="flex gap-2 items-center">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={alertType.icon}
                                  alt="icon"
                                  className="w-4 h-4"
                                />
                                <h4 className="font-medium text-text text-sm">
                                  {alertType.label}
                                </h4>
                              </div>
                              <p className="text-sm font-normal text-gray-500 ">
                                {alertType.description}
                              </p>
                            </div>
                          </div>
                          <Switch
                            checked={!!alertTypeStates[idLower]}
                            onCheckedChange={() =>
                              handleAlertTypeToggle(idLower)
                            }
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Save button for Alert Type Toggles */}
                  <div className="flex w-full justify-end pt-2">
                    <Button
                      onClick={saveAlertStatus}
                      disabled={isSaving && savingSection === "alert_status"}
                      className="bg-primary hover:bg-primary/90 w-full"
                      size="sm"
                    >
                      {isSaving && savingSection === "alert_status"
                        ? "Saving..."
                        : "Save"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Stage-specific Recipients */}
              {section.stages && (
                <div className="space-y-6">
                  {section.stages.map((stage: any) => (
                    <div
                      key={stage.stage}
                      className="bg-background-second rounded-lg border border-border px-4 py-3"
                    >
                      <h4 className="text-sm text-text mb-4 font-medium">
                        {stage.stage}
                      </h4>

                      <div className="space-y-6">
                        {stage.alerts.map((alert: any) => {
                          const list = displayRecipients(
                            contextRecipients,
                            splitAlertId(alert.id)[0],
                            splitAlertId(alert.id)[1]
                          );

                          return (
                            <div
                              key={alert.id}
                              className="space-y-3 bg-sidebar rounded-lg p-4 "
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
                                  {alert.label}
                                </h5>
                              </div>

                              {/* Existing recipients (effective view) */}
                              <div
                                className={
                                  list.length > 0 ? "space-y-2" : "hidden"
                                }
                              >
                                <div className="flex flex-wrap gap-2">
                                  {(() => {
                                    const isAlertExpanded = isExpanded(
                                      alert.id
                                    );
                                    const maxVisible = 3;
                                    const visibleRecipients = isAlertExpanded
                                      ? list
                                      : list.slice(0, maxVisible);
                                    const hiddenCount =
                                      list.length - maxVisible;

                                    return (
                                      <>
                                        {visibleRecipients.map((phone) => (
                                          <Badge
                                            key={`${alert.id}-${phone}`}
                                            variant="secondary"
                                            className="bg-lightBrandPurple text-sm text-text hover:bg-lightBrandPurple dark:bg-gray-100 dark:text-text "
                                          >
                                            {phone}
                                            <button
                                              onClick={() =>
                                                removeRecipient(alert.id, phone)
                                              }
                                              className="ml-2  rounded-full p-0.5"
                                              aria-label="Remove recipient"
                                            >
                                              <X className="h-3 w-3" />
                                            </button>
                                          </Badge>
                                        ))}

                                        {/* Expand/Collapse button */}
                                        {list.length > maxVisible && (
                                          <Button
                                            size="sm"
                                            variant="secondary"
                                            onClick={() =>
                                              toggleExpanded(alert.id)
                                            }
                                            className="h-6 px-2 rounded-full text-xs "
                                          >
                                            {isAlertExpanded ? (
                                              <>Show Less</>
                                            ) : (
                                              <>+{hiddenCount}</>
                                            )}
                                          </Button>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>

                              {/* Add new recipient */}
                              <div className="space-y-2">
                                <div className="flex space-x-2">
                                  <Input
                                    type="tel"
                                    placeholder={
                                      alert.input?.placeholder ||
                                      "Enter phone number"
                                    }
                                    value={inputValues[alert.id] ?? ""}
                                    onChange={(e) => {
                                      handleInputChange(
                                        alert.id,
                                        e.target.value
                                      );
                                    }}
                                    className={cn(
                                      "flex-1 bg-transparent dark:bg-transparent",
                                      inputErrors[alert.id] && "border-red-500"
                                    )}
                                  />

                                  <Button
                                    onClick={() =>
                                      addRecipient(
                                        alert.id,
                                        alert.input?.validation
                                      )
                                    }
                                    size="sm"
                                    className="bg-gray-secondary hover:bg-gray-secondary/90 dark:bg-gray-100 text-sm text-text"
                                  >
                                    <Plus className="h-4 w-4 mr-1 text-text" />
                                    {alert.actions?.[0]?.label || "Add"}
                                  </Button>
                                </div>
                                {inputErrors[alert.id] && (
                                  <p className="text-sm text-red-500">
                                    {inputErrors[alert.id]}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Save button for Stage-specific Recipients */}
                  <div className="flex w-full justify-end pt-2">
                    <Button
                      onClick={saveRecipients}
                      disabled={isSaving && savingSection === "recipients"}
                      className="bg-primary hover:bg-primary/90 w-full"
                      size="sm"
                    >
                      {isSaving && savingSection === "recipients"
                        ? "Saving..."
                        : "Save "}
                    </Button>
                  </div>
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
