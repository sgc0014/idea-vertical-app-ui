import { useState, useEffect, useCallback } from "react";
import { useAlert } from "@/contexts/alert-context";
import {
  validatePhoneNumber,
  splitAlertId,
  displayRecipients,
} from "@/utilities/alert-utils";

export const useAlertSettings = () => {
  const {
    alertSettings,
    recipients: contextRecipients,
    toggleAlertType,
    addRecipient: addRecipientToContext,
    removeRecipient: removeRecipientFromContext,
    alertManifest,
  } = useAlert();

  const alertSettingsData =
    alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen;

  // Alert type states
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

  // Input values for recipients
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

  // Sync alert type states with context
  useEffect(() => {
    const next: Record<string, boolean> = {};
    alertSettings?.alert_status.forEach((t) => {
      next[t.alert_type.toLowerCase()] = !!t.status;
    });
    setAlertTypeStates(next);
  }, [alertSettings]);

  // Alert type toggle handler
  const handleAlertTypeToggle = useCallback(
    (alertIdLower: string) => {
      const newState = !alertTypeStates[alertIdLower];
      setAlertTypeStates((prev) => ({ ...prev, [alertIdLower]: newState }));
      toggleAlertType(alertIdLower, newState);
    },
    [alertTypeStates, toggleAlertType]
  );

  // Input change handler
  const handleInputChange = useCallback(
    (alertId: string, value: string) => {
      setInputValues((prev) => ({ ...prev, [alertId]: value }));
      if (inputErrors[alertId]) {
        setInputErrors((prev) => ({ ...prev, [alertId]: "" }));
      }
    },
    [inputErrors]
  );

  // Add recipient handler
  const addRecipient = useCallback(
    (alertId: string, validation: string) => {
      const phone = (inputValues[alertId] || "").trim();
      setInputErrors((prev) => ({ ...prev, [alertId]: "" }));

      if (!phone) {
        setInputErrors((prev) => ({
          ...prev,
          [alertId]: "Phone number is required",
        }));
        return;
      }

      if (!validatePhoneNumber(phone, validation)) {
        setInputErrors((prev) => ({
          ...prev,
          [alertId]: "Please enter a valid phone number",
        }));
        return;
      }
      const [stageKey, alertType] = splitAlertId(alertId);
      const visible = new Set(
        displayRecipients(contextRecipients, stageKey, alertType)
      );

      if (visible.has(phone)) {
        setInputErrors((prev) => ({
          ...prev,
          [alertId]: "This phone number is already added",
        }));
        return;
      }

      addRecipientToContext(stageKey, alertType, phone);
      setInputValues((prev) => ({ ...prev, [alertId]: "" }));
    },
    [inputValues, contextRecipients, addRecipientToContext]
  );

  // Remove recipient handler
  const removeRecipient = useCallback(
    (alertId: string, phone: string) => {
      const [stageKey, alertType] = splitAlertId(alertId);
      removeRecipientFromContext(stageKey, alertType, phone);
    },
    [removeRecipientFromContext]
  );

  return {
    alertTypeStates,
    inputValues,
    inputErrors,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    addRecipient,
    removeRecipient,
  };
};
