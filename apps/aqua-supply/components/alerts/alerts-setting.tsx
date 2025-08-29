"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAlert } from "@/contexts/alert-context";
import { useAlertSettings } from "@/hooks/use-alert-settings";
import { cn } from "@/lib/utils";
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

  const { recipients: contextRecipients } = useAlert();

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
                          onCheckedChange={() => handleAlertTypeToggle(idLower)}
                        />
                      </div>
                    );
                  })}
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
                                    onChange={(e) =>
                                      handleInputChange(
                                        alert.id,
                                        e.target.value
                                      )
                                    }
                                    className={cn(
                                      "flex-1",
                                      inputErrors[alert.id] && "border-red-500"
                                    )}
                                  />

                                  <Button
                                    onClick={() => addRecipient(alert.id)}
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
                </div>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
