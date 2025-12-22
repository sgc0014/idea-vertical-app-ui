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
import { displayRecipients } from "@/utilities/alert-utils";
import { PanelRightOpen, Plus, Settings, X } from "lucide-react";
import { useMemo, useState } from "react";
import { InfoIcon } from "@workspace/ui/components/dashboard/info-icon";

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
    inputTypeToggles,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    handleInputTypeToggle,
    addRecipient,
    removeRecipient,
  } = useAlertSettings();

  const { recipients: contextRecipients } = useAlert();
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
      // Use alertTypeStates from the hook which contains the current local state
      const alertStatus = Object.keys(alertTypeStates).reduce(
        (acc, alertType) => {
          // Convert back to uppercase for the API
          acc[alertType.toUpperCase()] = alertTypeStates[alertType];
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
      // Helper function to get recipients by channel
      const getRecipientsByChannel = (levelKey: string, groupName: string) => {
        // Get the current recipients from context
        const levelRecipients = contextRecipients[levelKey];
        if (!levelRecipients) {
          return { WHATSAPP: [], EMAIL: [] };
        }

        const alertKey = groupName.toUpperCase();
        const levelRecipientsArray = levelRecipients.recipients || [];

        // Find the recipient object containing this alert type
        const recipientObj = levelRecipientsArray.find((obj: any) =>
          obj.hasOwnProperty(alertKey)
        );

        if (!recipientObj || !recipientObj[alertKey]) {
          return { WHATSAPP: [], EMAIL: [] };
        }

        return {
          WHATSAPP: recipientObj[alertKey].WHATSAPP || [],
          EMAIL: recipientObj[alertKey].EMAIL || [],
        };
      };

      // Dynamic level configuration based on manifest
      const levelConfig: Record<
        string,
        {
          levelKey: string;
          alertTypes: string[];
          alertGroupMap: Record<string, string>;
        }
      > = {};
      alertSettingsData?.sections?.forEach((section: any) => {
        section.levels?.forEach((level: any) => {
          const alertGroupMap: Record<string, string> = {};
          const alertTypes: string[] = [];

          level.alerts?.forEach((alert: any) => {
            if (alert.group && !alertTypes.includes(alert.group)) {
              alertTypes.push(alert.group);
            }
            // Map group to alert ID for lookup
            if (alert.group && alert.id) {
              alertGroupMap[alert.group] = alert.id;
            }
          });

          levelConfig[level.id.toUpperCase()] = {
            levelKey: level.id,
            alertTypes,
            alertGroupMap,
          };
        });
      });

      // Build levels with new array structure
      const levels: any = {
        level: {},
      };

      Object.entries(levelConfig).forEach(([, config]) => {
        const recipientsArray: any[] = [];
        let preferredChannel = "WHATSAPP";

        config.alertTypes.forEach((alertType: string) => {
          // Get the actual alert ID for this group
          const alertId = config.alertGroupMap[alertType];
          if (!alertId) return;

          const channelRecipients = getRecipientsByChannel(
            config.levelKey,
            alertType
          );

          // Get the current toggle setting for this alert type (using new key format)
          const toggleKey = `${config.levelKey}_${alertType}`;
          const currentToggle = inputTypeToggles[toggleKey] || "WHATSAPP";

          // Set preferred channel based on toggle (use the first alert type's toggle)
          if (config.alertTypes.indexOf(alertType) === 0) {
            preferredChannel = currentToggle;
          }

          // Create recipient object for this alert type
          const recipientObj = {
            [alertType.toUpperCase()]: {
              WHATSAPP: channelRecipients.WHATSAPP,
              EMAIL: channelRecipients.EMAIL,
            },
            preferred_channel: preferredChannel,
          };

          recipientsArray.push(recipientObj);
        });

        if (recipientsArray.length > 0) {
          levels.level[config.levelKey.toUpperCase()] = {
            recipients: recipientsArray,
          };
        }
      });

      // Only send if there are actual recipients
      if (Object.keys(levels.level).length === 0) {
        toast({
          title: "Info",
          description: "No recipients to save",
        });
        return;
      }

      await saveSettings({ level: { ...levels.level } });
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
          <InfoIcon infoTag={"alert-management"} />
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

              {/* Level-specific Recipients */}
              {section.levels && (
                <div className="space-y-6">
                  {section.levels.map((level: any) => (
                    <div
                      key={level.level}
                      className="bg-background-second rounded-lg border border-border px-4 py-3"
                    >
                      <h4 className="text-sm text-text mb-4 font-medium">
                        {level.level}
                      </h4>

                      <div className="space-y-6">
                        {level.alerts.map((alert: any) => {
                          const list = displayRecipients(
                            contextRecipients,
                            level.id,
                            alert.group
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
                                                removeRecipient(
                                                  `${level.id}_${alert.group}`,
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
                                {alert.type === "toggle_input" ? (
                                  <>
                                    {/* Input Type Toggle */}
                                    {alert.input_toggle && (
                                      <div className="flex items-center space-x-3 mb-3">
                                        <span className="text-sm font-medium text-text">
                                          {alert.input_toggle.label}:
                                        </span>
                                        <div className="flex items-center space-x-2">
                                          <span className="text-sm text-gray-600">
                                            Phone
                                          </span>
                                          <Switch
                                            checked={
                                              (inputTypeToggles[
                                                `${level.id}_${alert.group}`
                                              ] || "WHATSAPP") === "EMAIL"
                                            }
                                            onCheckedChange={(checked) =>
                                              handleInputTypeToggle(
                                                `${level.id}_${alert.group}`,
                                                checked ? "EMAIL" : "WHATSAPP"
                                              )
                                            }
                                          />
                                          <span className="text-sm text-gray-600">
                                            Email
                                          </span>
                                        </div>
                                      </div>
                                    )}

                                    {/* Single input field based on toggle */}
                                    <div className="flex items-center space-x-2">
                                      <div className="flex-1 relative">
                                        <Input
                                          key={`${level.id}_${alert.group}-${inputTypeToggles[`${level.id}_${alert.group}`] || "WHATSAPP"}`}
                                          type={
                                            (inputTypeToggles[
                                              `${level.id}_${alert.group}`
                                            ] || "WHATSAPP") === "EMAIL"
                                              ? "email"
                                              : "tel"
                                          }
                                          placeholder={
                                            (inputTypeToggles[
                                              `${level.id}_${alert.group}`
                                            ] || "WHATSAPP") === "EMAIL"
                                              ? alert.input?.EMAIL?.placeholder
                                              : alert.input?.WHATSAPP
                                                  ?.placeholder
                                          }
                                          value={
                                            inputValues[
                                              `${level.id}_${alert.group}`
                                            ] ?? ""
                                          }
                                          onChange={(e) => {
                                            handleInputChange(
                                              `${level.id}_${alert.group}`,
                                              e.target.value
                                            );
                                          }}
                                          className={cn(
                                            "flex-1 bg-transparent dark:bg-transparent",
                                            inputErrors[
                                              `${level.id}_${alert.group}`
                                            ] && "border-red-500"
                                          )}
                                        />
                                      </div>

                                      <Button
                                        onClick={() => {
                                          const alertKey = `${level.id}_${alert.group}`;
                                          const currentType =
                                            inputTypeToggles[alertKey] ||
                                            "WHATSAPP";
                                          const validation =
                                            currentType === "EMAIL"
                                              ? alert.input?.EMAIL?.validation
                                              : alert.input?.WHATSAPP
                                                  ?.validation;
                                          addRecipient(
                                            `${level.id}_${alert.group}`,
                                            validation,
                                            currentType as "WHATSAPP" | "EMAIL"
                                          );
                                        }}
                                        size="sm"
                                        className="bg-gray-secondary hover:bg-gray-secondary/90 dark:bg-gray-100 text-sm text-text"
                                      >
                                        <Plus className="h-4 w-4 mr-1 text-text" />
                                        {alert.actions?.[0]?.label || "Add"}
                                      </Button>
                                    </div>

                                    {/* Error display */}
                                    {inputErrors[
                                      `${level.id}_${alert.group}`
                                    ] && (
                                      <p className="text-sm text-red-500 mt-1">
                                        {
                                          inputErrors[
                                            `${level.id}_${alert.group}`
                                          ]
                                        }
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  /* Regular phone input for non-toggle alerts */
                                  <>
                                    <div className="flex space-x-2">
                                      <Input
                                        type="tel"
                                        placeholder={
                                          alert.input?.placeholder ||
                                          "Enter phone number"
                                        }
                                        value={
                                          inputValues[
                                            `${level.id}_${alert.group}`
                                          ] ?? ""
                                        }
                                        onChange={(e) => {
                                          handleInputChange(
                                            `${level.id}_${alert.group}`,
                                            e.target.value
                                          );
                                        }}
                                        className={cn(
                                          "flex-1 bg-transparent dark:bg-transparent",
                                          inputErrors[
                                            `${level.id}_${alert.group}`
                                          ] && "border-red-500"
                                        )}
                                      />

                                      <Button
                                        onClick={() =>
                                          addRecipient(
                                            `${level.id}_${alert.group}`,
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
                                    {inputErrors[
                                      `${level.id}_${alert.group}`
                                    ] && (
                                      <p className="text-sm text-red-500">
                                        {
                                          inputErrors[
                                            `${level.id}_${alert.group}`
                                          ]
                                        }
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {/* Save button for Level-specific Recipients */}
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
