"use client";

/**
 * Alert Settings Component
 * - Uses nested recipients in context:
 *   {
 *     grading: {
 *       recipients: [
 *         { alert_type: "yield_anomalies", value: { add: [], remove: [] } },
 *         ...
 *       ]
 *     },
 *     cooking: { recipients: [] },
 *     packing: { recipients: [] },
 *     soaking: { recipients: [] }
 *   }
 */

import { useEffect, useMemo, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertTriangle,
  Zap,
  Clock,
  X,
  Plus,
  MessageCircle,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAlert } from "@/contexts/alert-context";

type StageKey = "grading" | "cooking" | "packing" | "soaking";

interface AlertSettingsProps {
  className?: string;
}

export default function AlertSettings({ className }: AlertSettingsProps) {
  const {
    alertSettings,
    recipients: contextRecipients,
    toggleAlertType,
    addRecipient: addRecipientToContext, // (stage, alertType, phone)
    removeRecipient: removeRecipientFromContext, // (stage, alertType, phone)
    alertManifest,
  } = useAlert();

  const alertSettingsData =
    alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen;

  // -----------------------------
  // Alert toggles (sync to context)
  // -----------------------------
  const [alertTypeStates, setAlertTypeStates] = useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {};
    alertSettingsData?.sections?.forEach((section: any) => {
      section.items?.forEach((item: any) => {
        initial[item.id.toLowerCase()] = item.default ?? false;
      });
    });
    return initial;
  });

  useEffect(() => {
    const next: Record<string, boolean> = {};
    alertSettings?.alert_status.forEach((t) => {
      next[t.alert_type.toLowerCase()] = !!t.status;
    });
    setAlertTypeStates(next);
  }, [alertSettings]);

  const handleAlertTypeToggle = (alertIdLower: string) => {
    const newState = !alertTypeStates[alertIdLower];
    setAlertTypeStates((prev) => ({ ...prev, [alertIdLower]: newState }));
    // alert_type in alertSettings is stored uppercase like YIELD_ANOMALIES
    toggleAlertType(alertIdLower, newState);
  };

  // -----------------------------
  // Recipients (UI-only inputs)
  // -----------------------------
  const [inputValues, setInputValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    alertSettingsData?.sections?.forEach((section: any) => {
      section.stages?.forEach((stage: any) => {
        stage.alerts?.forEach((alert: any) => {
          initial[alert.id] = "";
        });
      });
    });
    return initial;
  });

  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});

  const handleInputChange = (alertId: string, value: string) => {
    setInputValues((prev) => ({ ...prev, [alertId]: value }));
    if (inputErrors[alertId]) {
      setInputErrors((prev) => ({ ...prev, [alertId]: "" }));
    }
  };

  // phone validation (can be customized per locale)
  const validatePhoneNumber = (phone: string) => {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ""));
  };

  // -----------------------------
  // Helpers
  // -----------------------------
  const getIconComponent = (iconUrl?: string) => {
    if (!iconUrl) return AlertTriangle;
    if (iconUrl.includes("triangle-alert")) return AlertTriangle;
    if (iconUrl.includes("zap")) return Zap;
    if (iconUrl.includes("clock")) return Clock;
    if (iconUrl.includes("message-circle")) return MessageCircle;
    if (iconUrl.includes("settings")) return Settings;
    return AlertTriangle;
  };

  const getIconColor = (iconUrl?: string) => {
    if (!iconUrl) return "text-gray-600 bg-gray-100";
    if (iconUrl.includes("triangle-alert"))
      return "text-orange-600 bg-orange-100";
    if (iconUrl.includes("zap")) return "text-blue-600 bg-blue-100";
    if (iconUrl.includes("clock")) return "text-purple-600 bg-purple-100";
    return "text-gray-600 bg-gray-100";
  };

  // "grading_yield_anomalies" -> ["grading", "yield_anomalies"]
  const splitAlertId = (alertId: string): [StageKey, string] => {
    const [stage, ...rest] = alertId.split("_");
    return [stage as StageKey, rest.join("_")];
  };

  // read bucket from nested recipients { stage: { recipients:[{alert_type, value:{add,remove}}] } }
  const getBucket = (stage: StageKey, alertType: string) => {
    const entries = contextRecipients?.[stage]?.recipients ?? [];
    const entry = entries.find((r: any) => r.alert_type === alertType);
    return entry?.value ?? { add: [], remove: [] };
  };

  // what to display:
  // - If you also have a base list from server, merge base ∪ add \ remove
  // - In this UI, we display "add \ remove" for simplicity
  const displayRecipients = (stage: StageKey, alertType: string) => {
    const { add, remove } = getBucket(stage, alertType);
    const addSet = new Set(add);
    (remove ?? []).forEach((p: string) => addSet.delete(p));
    return Array.from(addSet);
  };

  const addRecipient = (alertId: string) => {
    const phone = (inputValues[alertId] || "").trim();
    setInputErrors((prev) => ({ ...prev, [alertId]: "" }));

    if (!phone) {
      setInputErrors((prev) => ({
        ...prev,
        [alertId]: "Phone number is required",
      }));
      return;
    }
    if (!validatePhoneNumber(phone)) {
      setInputErrors((prev) => ({
        ...prev,
        [alertId]: "Please enter a valid phone number",
      }));
      return;
    }

    const [stageKey, alertType] = splitAlertId(alertId);
    const visible = new Set(displayRecipients(stageKey, alertType));
    if (visible.has(phone)) {
      setInputErrors((prev) => ({
        ...prev,
        [alertId]: "This phone number is already added",
      }));
      return;
    }

    // commit to context
    addRecipientToContext(stageKey, alertType, phone);
    // clear input
    setInputValues((prev) => ({ ...prev, [alertId]: "" }));
  };

  const removeRecipient = (alertId: string, phone: string) => {
    const [stageKey, alertType] = splitAlertId(alertId);
    removeRecipientFromContext(stageKey, alertType, phone);
  };

  // Precompute sections from manifest for stable rendering
  const sections = useMemo(
    () => alertSettingsData?.sections ?? [],
    [alertSettingsData]
  );

  return (
    <div className={cn("space-y-8", className)}>
      {/* Header */}
      <div className="flex items-center space-x-3">
        <div className="p-2 rounded-lg bg-gray-100">
          <Settings className="h-6 w-6 text-gray-600" />
        </div>
        <h2 className="text-2xl font-bold text-text">
          {alertSettingsData?.title || "Alert Settings"}
        </h2>
      </div>

      {/* Sections */}
      {sections.map((section: any, sectionIndex: number) => (
        <div key={sectionIndex} className="space-y-6">
          {/* Section Header */}
          <div className="flex items-center space-x-3">
            {section.icon && (
              <div className="p-2 rounded-lg bg-gray-100">
                <MessageCircle className="h-5 w-5 text-gray-600" />
              </div>
            )}
            <h3 className="text-lg font-semibold text-text">{section.title}</h3>
          </div>

          {/* Alert Type Toggles */}
          {section.items && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {section.items.map((alertType: any) => {
                const idLower = alertType.id.toLowerCase();
                const IconComponent = getIconComponent(alertType.icon);
                const iconColor = getIconColor(alertType.icon);

                return (
                  <div
                    key={alertType.id}
                    className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border"
                  >
                    <div className="flex items-center space-x-3">
                      <div className={cn("p-2 rounded-lg", iconColor)}>
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-medium text-text">
                          {alertType.label}
                        </h4>
                        <p className="text-sm text-muted-foreground">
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
                  className="bg-background-second rounded-lg border border-border p-6"
                >
                  <h4 className="text-lg text-text mb-4 font-semibold">
                    {stage.stage}
                  </h4>

                  <div className="space-y-6">
                    {stage.alerts.map((alert: any) => {
                      const IconComponent = getIconComponent(alert.icon);
                      const iconColor = getIconColor(alert.icon);

                      const list = displayRecipients(
                        splitAlertId(alert.id)[0],
                        splitAlertId(alert.id)[1]
                      );

                      return (
                        <div
                          key={alert.id}
                          className="space-y-3 bg-blue-50 rounded-lg p-4"
                        >
                          <div className="flex items-center space-x-2">
                            <div className={cn("p-1.5 rounded-md", iconColor)}>
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <h5 className="text-sm font-medium text-text">
                              {alert.label}
                            </h5>
                          </div>

                          {/* Existing recipients (effective view) */}
                          <div className="flex flex-wrap gap-2">
                            {list.map((phone) => (
                              <Badge
                                key={`${alert.id}-${phone}`}
                                variant="secondary"
                                className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200"
                              >
                                {phone}
                                <button
                                  onClick={() =>
                                    removeRecipient(alert.id, phone)
                                  }
                                  className="ml-2 hover:bg-blue-300 rounded-full p-0.5"
                                  aria-label="Remove recipient"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </Badge>
                            ))}
                            {list.length === 0 && (
                              <span className="text-xs text-muted-foreground">
                                No recipients added yet.
                              </span>
                            )}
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
                                  handleInputChange(alert.id, e.target.value)
                                }
                                className={cn(
                                  "flex-1",
                                  inputErrors[alert.id] && "border-red-500"
                                )}
                              />

                              <Button
                                onClick={() => addRecipient(alert.id)}
                                size="sm"
                                className="bg-primary hover:bg-primary/90"
                              >
                                <Plus className="h-4 w-4 mr-1" />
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
        </div>
      ))}
    </div>
  );
}
