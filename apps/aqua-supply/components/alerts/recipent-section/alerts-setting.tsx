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
import { useDynamicToggles } from "@/hooks/use-dynamic-toggles";
import { DynamicUnitsSection } from "./dynamic-units-section";
import { toast } from "@/hooks/use-toast";
import { cn } from "@workspace/ui/lib/utils";
import {
  displayRecipients,
  splitAlertId,
  normalizeUnitId,
} from "@/utilities/alert-utils";
import { ChevronLeft, PanelRightOpen, Plus, Settings, X } from "lucide-react";
import { useMemo, useState } from "react";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface AlertSettingsProps {
  className?: string;
  toggleSettings?: () => void;
}

export default function AlertSettings({
  className,
  toggleSettings,
}: AlertSettingsProps) {
  const { t } = useTranslation();
  const {
    alertTypeStates,
    inputValues,
    inputErrors,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    addRecipient,
    removeRecipient,
    resetAlertTypeOriginalState,
    resetRecipientOriginalState,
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
      // Use only the local state to avoid duplicates
      // Convert all keys to uppercase to match the expected API format
      const alertStatus: Record<string, boolean> = {};

      Object.entries(alertTypeStates).forEach(([key, value]) => {
        // Convert to uppercase to match API expectations
        alertStatus[key.toUpperCase()] = value;
      });

      await saveSettings({
        alert_status: alertStatus,
      });
      resetAlertTypeOriginalState();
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
        // Normalize alertType for comparison to handle unit ID inconsistencies
        const normalizedAlertType = normalizeUnitId(alertType);
        const currentRecipient = currentRecipients.find(
          (r) => normalizeUnitId(r.alert_type) === normalizedAlertType
        );
        const originalRecipient = originalStageRecipients.find(
          (r) => normalizeUnitId(r.alert_type) === normalizedAlertType
        );

        if (!currentRecipient) return null;

        const currentAdd = currentRecipient.value.add || [];
        const currentRemove = currentRecipient.value.remove || [];
        const originalAdd = originalRecipient?.value?.add || [];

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
          stageKeyLower: "grading",
          recipients: recipients.grading.recipients,
          originalRecipients: alertSettings.stages.grading.recipients,
        },
        COOKING_STAGE: {
          stageKeyLower: "cooking",
          recipients: recipients.cooking.recipients,
          originalRecipients: alertSettings.stages.cooking.recipients,
        },
        SOAKING_STAGE: {
          stageKeyLower: "soaking",
          recipients: recipients.soaking.recipients,
          originalRecipients: alertSettings.stages.soaking.recipients,
        },
        PACKING_STAGE: {
          stageKeyLower: "packing",
          recipients: recipients.packing.recipients,
          originalRecipients: alertSettings.stages.packing.recipients,
        },
      } as const;

      const STATIC_TYPES = new Set([
        "yield_anomalies",
        "quality_issues",
        "process_delays",
      ]);

      // Build stages with changes
      const stages: any = {};
      Object.entries(stageConfig).forEach(([stageKey, config]) => {
        const staticChanges: any = {};
        const unitRecipients: Record<
          string,
          { add: string[]; remove: string[] }
        > = {};

        // Collect all alert types (static + dynamic) present in either current or original
        // Normalize all alert types to handle unit ID inconsistencies
        const allAlertTypes = Array.from(
          new Set([
            ...(config.recipients || []).map((r: any) =>
              normalizeUnitId(r.alert_type ?? "")
            ),
            ...(config.originalRecipients || []).map((r: any) =>
              normalizeUnitId(r.alert_type ?? "")
            ),
          ])
        ).filter(Boolean);

        allAlertTypes.forEach((alertType) => {
          const isStatic = STATIC_TYPES.has(
            (alertType as string).toLowerCase()
          );
          if (isStatic) {
            const change = getRecipientChanges(
              config.recipients,
              config.originalRecipients,
              alertType as string
            );
            if (change) {
              Object.assign(staticChanges, change);
            }
          } else {
            // Treat as dynamic unit id and build unit_recipients delta
            // Normalize alertType for comparison to handle unit ID inconsistencies
            const normalizedAlertType = normalizeUnitId(alertType as string);
            const currentRecipient = (config.recipients || []).find(
              (r: any) =>
                normalizeUnitId(r.alert_type ?? "") === normalizedAlertType
            );

            const originalRecipient = (config.originalRecipients || []).find(
              (r: any) =>
                normalizeUnitId(r.alert_type ?? "") === normalizedAlertType
            );
            const originalUnitAdd: string[] =
              originalRecipient?.value?.add || [];

            const currentAdd: string[] = currentRecipient?.value?.add || [];
            const currentRemove: string[] =
              currentRecipient?.value?.remove || [];

            const newlyAdded = currentAdd.filter(
              (p) => !originalUnitAdd.includes(p)
            );
            const newlyRemoved = originalUnitAdd.filter(
              (p) => currentRemove.includes(p) && !currentAdd.includes(p)
            );

            if (newlyAdded.length > 0 || newlyRemoved.length > 0) {
              //UNIT KEY FORMATTING FOR SAVING TO API
              // Use normalized alertType and ensure it's uppercase for API
              const unitKey = normalizedAlertType.toUpperCase();
              unitRecipients[unitKey] = {
                add: newlyAdded,
                remove: newlyRemoved,
              };
            }
          }
        });

        if (
          Object.keys(staticChanges).length > 0 ||
          Object.keys(unitRecipients).length > 0
        ) {
          stages[stageKey] = {
            ...staticChanges,
            ...(Object.keys(unitRecipients).length > 0 && {
              UNIT_RECIPIENTS: unitRecipients,
            }),
          };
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
      resetRecipientOriginalState();
      toast({
        title: "Success",
        description: "Recipients saved successfully",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to save recipients",
        variant: "destructive",
      });
    } finally {
      setSavingSection(null);
    }
  };

  // Precompute sections from manifest for stable rendering
  const sections = useMemo(
    () => alertSettingsData?.sections ?? [],
    [alertSettingsData]
  );

  // Process sections for both static and dynamic toggles/stages
  const processedSections = useMemo(() => {
    return sections.map((section: any) => {
      if (
        section.dynamic_items &&
        section.dynamic_items.type === "dynamic_toggles"
      ) {
        // This section has both static items and dynamic toggles
        return {
          ...section,
          hasDynamic: true,
          dynamicConfig: section.dynamic_items,
        };
      }
      if (
        section.dynamic_units &&
        section.dynamic_units.type === "dynamic_units"
      ) {
        // This section has both static stages and dynamic units
        return {
          ...section,
          hasDynamicUnits: true,
          dynamicUnitsConfig: section.dynamic_units,
        };
      }
      return section;
    });
  }, [sections]);

  return (
    <div className={cn("space-y-8", className)}>
      {/* Header */}
      <div className="flex items-center justify-between space-x-3 border-b border-border   md:pb-4 pb-6">
        <div className=" hidden md:flex  items-center gap-3">
          <div className=" rounded-lg ">
            <Settings className="h-5 w-5 text-gray-900" />
          </div>
          <h2 className="text-lg font-semibold text-text">
            {t(alertSettingsData?.title || "Alert Settings")}
          </h2>
          <InfoIcon infoTag="alert-management" />
        </div>
        <div className="flex md:hidden items-center gap-3">
          <div className=" rounded-lg ">
            <ChevronLeft
              className="h-5 w-5 text-gray-900"
              onClick={toggleSettings}
            />
          </div>
          <h2 className=" font-medium text-text">
            {t(alertSettingsData?.title || "Alert Settings")}
          </h2>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSettings}
          className="h-8 w-8 hidden lg:flex"
          title="Collapse Settings"
        >
          <PanelRightOpen className="h-4 w-4" />
        </Button>
      </div>

      {/* Sections as Accordion */}
      <Accordion type="multiple" className="space-y-4">
        {processedSections.map((section: any, sectionIndex: number) => {
          // Handle sections with both static and dynamic toggles
          if (section.hasDynamic) {
            return (
              <MixedToggleSection
                key={sectionIndex}
                section={section}
                sectionIndex={sectionIndex}
                alertTypeStates={alertTypeStates}
                handleAlertTypeToggle={handleAlertTypeToggle}
                saveAlertStatus={saveAlertStatus}
                savingSection={savingSection}
              />
            );
          }

          // Handle sections with both static stages and dynamic units
          if (section.hasDynamicUnits) {
            return (
              <DynamicUnitsSection
                key={sectionIndex}
                section={section}
                sectionIndex={sectionIndex}
                inputValues={inputValues}
                inputErrors={inputErrors}
                handleInputChange={handleInputChange}
                addRecipient={addRecipient}
                removeRecipient={removeRecipient}
                contextRecipients={contextRecipients}
                expandedAlerts={expandedAlerts}
                toggleExpanded={toggleExpanded}
                isExpanded={isExpanded}
                saveRecipients={saveRecipients}
                isSaving={isSaving}
                savingSection={savingSection}
              />
            );
          }

          // Handle regular sections
          return (
            <AccordionItem
              key={sectionIndex}
              value={`section-${sectionIndex}`}
              className="bg-sidebar border-b-0 rounded-lg px-4 dark:bg-gray-50"
            >
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center space-x-3">
                  <h3 className="text-base font-semibold text-text">
                    {t(section.title)}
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
                                    {t(alertType.label)}
                                  </h4>
                                </div>
                                <p className="text-sm font-normal text-gray-500 ">
                                  {t(alertType.description)}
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
                          ? t("Saving")
                          : t("Save")}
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
                          {t(stage.stage)}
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
                                    {t(alert.label)}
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
                                                  removeRecipient(
                                                    alert.id,
                                                    phone
                                                  )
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
                                                <>{t("Show Less")}</>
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
                                        t(alert.input?.placeholder || "") ||
                                        t("Enter phone number")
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
                                        inputErrors[alert.id] &&
                                          "border-red-500"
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
                                      {t(alert.actions?.[0]?.label || "Add")}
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
                          ? t("Saving")
                          : t("Save")}
                      </Button>
                    </div>
                  </div>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}

// Mixed Toggle Section Component (Static + Dynamic)
interface MixedToggleSectionProps {
  section: any;
  sectionIndex: number;
  alertTypeStates: Record<string, boolean>;
  handleAlertTypeToggle: (id: string) => void;
  saveAlertStatus: () => Promise<void>;
  savingSection: string | null;
}

function MixedToggleSection({
  section,
  sectionIndex,
  alertTypeStates,
  handleAlertTypeToggle,
  saveAlertStatus,
  savingSection,
}: MixedToggleSectionProps) {
  const { t } = useTranslation();
  const { toggleItems, isLoading, error } = useDynamicToggles(
    section.dynamicConfig
  );

  return (
    <AccordionItem
      key={sectionIndex}
      value={`section-${sectionIndex}`}
      className="bg-sidebar border-b-0 rounded-lg px-4 dark:bg-gray-50"
    >
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center space-x-3">
          <h3 className="text-base font-semibold text-text">
            {t(section.title)}
          </h3>
        </div>
      </AccordionTrigger>

      <AccordionContent className="space-y-6 pt-4">
        {/* Static Alert Type Toggles */}
        {section.items && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-5">
              {section.items.map((alertType: any) => {
                const idLower = alertType.id.toLowerCase();

                return (
                  <div
                    key={alertType.id}
                    className="flex items-center justify-between"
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
                            {t(alertType.label)}
                          </h4>
                        </div>
                        <p className="text-sm font-normal text-gray-500">
                          {t(alertType.description)}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={!!alertTypeStates[idLower]}
                      onCheckedChange={() => handleAlertTypeToggle(idLower)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Dynamic Alert Type Toggles */}
        {section.dynamic_items && (
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-4">
                <div className="text-sm text-gray-500">
                  {t("Loading dynamic toggles...")}
                </div>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-4">
                <div className="text-sm text-red-500">
                  {t("Failed to load dynamic toggles")}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 mt-4">
                {toggleItems.map((alertType: any) => {
                  const idLower = alertType.id.toLowerCase();

                  return (
                    <div
                      key={alertType.id}
                      className="flex items-center justify-between"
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
                              {t(alertType.label)}
                            </h4>
                          </div>
                          <p className="text-sm font-normal text-gray-500">
                            {t(alertType.description)}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={!!alertTypeStates[idLower]}
                        onCheckedChange={() => handleAlertTypeToggle(idLower)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Save button for Mixed Alert Types */}
        <div className="flex w-full justify-end pt-2">
          <Button
            onClick={saveAlertStatus}
            disabled={savingSection === "alert_status"}
            className="bg-primary hover:bg-primary/90 w-full"
            size="sm"
          >
            {savingSection === "alert_status" ? t("Saving") : t("Save")}
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}
