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
    clearRecipients,
  } = useAlert();

  const alertSettingsData =
    alertManifest?.manifests?.[0]?.alert_manifest_json?.alert_settings_screen;

  // Alert type states - initialize from context if available, otherwise from manifest
  const [alertTypeStates, setAlertTypeStates] = useState<
    Record<string, boolean>
  >(() => {
    // Get manifest alert types first
    const manifestAlertTypes = new Set<string>();
    alertSettingsData?.sections?.forEach((section: any) => {
      section.items?.forEach((item: any) => {
        manifestAlertTypes.add(item.id.toLowerCase());
      });
    });

    // First try to get from context, but only for manifest alert types
    if (alertSettings?.alert_status) {
      const initial: Record<string, boolean> = {};
      alertSettings.alert_status.forEach((t) => {
        const alertType = t.alert_type.toLowerCase();
        // Only include alert types that are defined in the manifest
        if (manifestAlertTypes.has(alertType)) {
          initial[alertType] = !!t.status;
        }
      });
      return initial;
    }

    // Fallback to manifest defaults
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
      section.levels?.forEach((level: any) => {
        level.alerts?.forEach((alert: any) => {
          if (alert.type === "multi_input_list") {
            // Initialize all inputs for multi-input alerts
            alert.inputs?.forEach((input: any) => {
              initial[input.id] = "";
            });
          } else if (alert.type === "toggle_input") {
            // Single input for toggle-based alerts
            const alertKey = `${level.id}_${alert.group}`;
            initial[alertKey] = "";
          } else {
            // Single input for regular alerts
            const alertKey = `${level.id}_${alert.group}`;
            initial[alertKey] = "";
          }
        });
      });
    });
    return initial;
  });

  const [inputErrors, setInputErrors] = useState<Record<string, string>>({});

  // Input type toggle state for toggle-based alerts
  const [inputTypeToggles, setInputTypeToggles] = useState<
    Record<string, string>
  >({});

  // Initialize input type toggles when manifest data is available
  useEffect(() => {
    if (alertSettingsData?.sections) {
      const initialToggles: Record<string, string> = {};
      alertSettingsData.sections.forEach((section: any) => {
        section.levels?.forEach((level: any) => {
          level.alerts?.forEach((alert: any) => {
            if (alert.type === "toggle_input" && alert.input_toggle) {
              // Try to get preferred_channel from API response first
              const levelKey = level.id.toUpperCase();
              const recipientsArray =
                alertSettings?.levels?.[level.id]?.recipients || [];
              // Get preferred_channel from the first recipient object (if any)
              const apiPreferredChannel =
                recipientsArray.length > 0
                  ? recipientsArray[0]?.preferred_channel
                  : undefined;

              const alertKey = `${level.id}_${alert.group}`;
              const toggleValue =
                apiPreferredChannel || alert.input_toggle.default || "WHATSAPP";

              initialToggles[alertKey] = toggleValue;
            }
          });
        });
      });
      setInputTypeToggles(initialToggles);
    }
  }, [alertSettingsData, alertSettings?.levels]);

  // Sync alert type states with context - only on initial load or when alert_status changes
  useEffect(() => {
    if (alertSettings?.alert_status && alertSettings.alert_status.length > 0) {
      const next: Record<string, boolean> = {};
      alertSettings.alert_status.forEach((t) => {
        next[t.alert_type.toLowerCase()] = !!t.status;
      });

      // Only update if the states are actually different to avoid overriding user interactions
      setAlertTypeStates((prev) => {
        const hasChanges =
          Object.keys(next).some((key) => prev[key] !== next[key]) ||
          Object.keys(prev).some((key) => next[key] !== prev[key]);
        return hasChanges ? next : prev;
      });
    }
  }, [alertSettings?.alert_status]);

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

  // Clear input for specific alert ID
  const clearInput = useCallback((alertId: string) => {
    setInputValues((prev) => ({ ...prev, [alertId]: "" }));
    setInputErrors((prev) => ({ ...prev, [alertId]: "" }));
    setInputTypeToggles((prev) => ({ ...prev, [alertId]: "WHATSAPP" }));
  }, []);

  // Clear recipient handler
  const clearRecipient = useCallback((alertId: string) => {
    const [stageKey, alertType] = splitAlertId(alertId);
    // Clear input values and errors for this specific alert
    setInputValues((prev) => ({ ...prev, [alertId]: "" }));
    setInputErrors((prev) => ({ ...prev, [alertId]: "" }));
    setInputTypeToggles((prev) => ({ ...prev, [alertId]: "WHATSAPP" }));
  }, []);

  // Input type toggle handler for toggle-based alerts
  const handleInputTypeToggle = useCallback(
    (alertId: string, inputType: string) => {
      const [stageKey, alertType] = splitAlertId(alertId);

      // Use clearRecipient to clear values and errors
      clearRecipients(stageKey, alertType);
      // Set the toggle to the new input type
      setInputTypeToggles((prev) => ({ ...prev, [alertId]: inputType }));
    },
    [clearRecipients]
  );

  // Add recipient handler
  const addRecipient = useCallback(
    (alertId: string, validation: string, inputType?: string) => {
      const value = (inputValues[alertId] || "").trim();
      setInputErrors((prev) => ({ ...prev, [alertId]: "" }));

      if (!value) {
        const fieldName =
          inputType === "email"
            ? "Email"
            : inputType === "WHATSAPP"
              ? "Phone number"
              : "Field";
        setInputErrors((prev) => ({
          ...prev,
          [alertId]: `${fieldName} is required`,
        }));
        return;
      }

      // For toggle inputs, get the current input type from toggle state
      const currentInputType =
        inputType || inputTypeToggles[alertId] || "WHATSAPP";

      // Validate based on input type
      if (currentInputType === "EMAIL") {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(value)) {
          setInputErrors((prev) => ({
            ...prev,
            [alertId]: "Please enter a valid email address",
          }));
          return;
        }
      } else if (currentInputType === "WHATSAPP") {
        if (!validatePhoneNumber(value, validation)) {
          setInputErrors((prev) => ({
            ...prev,
            [alertId]: "Please enter a valid phone number",
          }));
          return;
        }
      } else {
        // For text inputs, use the provided validation regex
        if (validation && !new RegExp(validation).test(value)) {
          setInputErrors((prev) => ({
            ...prev,
            [alertId]: "Please enter a valid value",
          }));
          return;
        }
      }

      const [stageKey, alertType] = splitAlertId(alertId);
      const visible = new Set(
        displayRecipients(contextRecipients, stageKey, alertType)
      );

      if (visible.has(value)) {
        const fieldName =
          currentInputType === "EMAIL"
            ? "email"
            : currentInputType === "WHATSAPP"
              ? "phone number"
              : "value";
        setInputErrors((prev) => ({
          ...prev,
          [alertId]: `This ${fieldName} is already added`,
        }));
        return;
      }

      addRecipientToContext(stageKey, alertType, value);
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
    inputTypeToggles,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    handleInputTypeToggle,
    addRecipient,
    removeRecipient,
    clearRecipient,
    clearInput,
  };
};
