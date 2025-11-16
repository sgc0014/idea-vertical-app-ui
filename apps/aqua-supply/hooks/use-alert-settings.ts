import { useState, useEffect, useCallback, useRef } from "react";
import { useAlert } from "@/contexts/alert-context";
import {
  validatePhoneNumber,
  splitAlertId,
  displayRecipients,
  normalizeUnitId,
} from "@/utilities/alert-utils";

export const useAlertSettings = () => {
  const {
    alertSettings,
    recipients: contextRecipients,
    recipients,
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
      // Handle regular items array
      if (Array.isArray(section.items)) {
        section.items.forEach((item: any) => {
          initial[item.id.toLowerCase()] = item.default ?? false;
        });
      }
      // Handle dynamic toggles - skip initialization as they'll be handled by the dynamic hook
      else if (section.items?.type === "dynamic_toggles") {
        // Dynamic toggles will be initialized when the data is fetched
        // We'll use the template default for now
        const templateDefault = section.items.toggle_template?.default ?? false;
        // We can't set specific IDs here since we don't have the data yet
        // The dynamic hook will handle the state initialization
      }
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

  // Track which toggles have been modified by the user
  const [userModifiedToggles, setUserModifiedToggles] = useState<Set<string>>(
    new Set()
  );

  // Track original alert type states for change detection
  const originalAlertTypeStatesRef = useRef<Record<string, boolean>>({});

  // Sync alert type states with context
  useEffect(() => {
    const next: Record<string, boolean> = {};
    alertSettings?.alert_status.forEach((t) => {
      next[t.alert_type.toLowerCase()] = !!t.status;
    });

    // Merge API data with existing local state
    // Preserve user changes to dynamic toggles while updating static ones
    setAlertTypeStates((prev) => {
      const merged = { ...prev };

      // Only update values that haven't been modified by the user
      Object.entries(next).forEach(([key, value]) => {
        if (!userModifiedToggles.has(key)) {
          merged[key] = value;
        }
      });

      // Initialize original state ref on first load
      if (Object.keys(originalAlertTypeStatesRef.current).length === 0) {
        originalAlertTypeStatesRef.current = JSON.parse(JSON.stringify(merged));
      }

      return merged;
    });
  }, [alertSettings, userModifiedToggles]);

  // Check if alert type states have changed
  const hasAlertTypeChanges = useCallback((): boolean => {
    const original = originalAlertTypeStatesRef.current;
    const current = alertTypeStates;

    // Compare all keys from both objects
    const allKeys = new Set([
      ...Object.keys(original),
      ...Object.keys(current),
    ]);

    for (const key of allKeys) {
      if (original[key] !== current[key]) {
        return true;
      }
    }

    return false;
  }, [alertTypeStates]);

  // Reset original state after save
  const resetAlertTypeOriginalState = useCallback(() => {
    originalAlertTypeStatesRef.current = JSON.parse(
      JSON.stringify(alertTypeStates)
    );
  }, [alertTypeStates]);

  // Alert type toggle handler
  const handleAlertTypeToggle = useCallback(
    (alertIdLower: string) => {
      const newState = !alertTypeStates[alertIdLower];

      // Mark this toggle as user-modified
      setUserModifiedToggles((prev) => new Set([...prev, alertIdLower]));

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

  // Check if recipients have changed
  const hasRecipientChanges = useCallback((): boolean => {
    if (!alertSettings?.stages || !recipients) {
      return false;
    }

    // Helper function to compare current vs original and check if there are changes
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

      if (!currentRecipient) return false;

      const currentAdd = currentRecipient.value.add || [];
      const currentRemove = currentRecipient.value.remove || [];
      const originalAdd = originalRecipient?.value.add || [];

      // Find newly added recipients (in current add but not in original add)
      const newlyAdded = currentAdd.filter(
        (phone: string) => !originalAdd.includes(phone)
      );

      // Find newly removed recipients (exist in original but not in current)
      const newlyRemoved = originalAdd.filter(
        (phone: string) =>
          currentRemove.includes(phone) && !currentAdd.includes(phone)
      );

      // Return true if there are changes
      return newlyAdded.length > 0 || newlyRemoved.length > 0;
    };

    // Stage configuration mapping
    const stageConfig = {
      grading: {
        recipients: recipients.grading?.recipients || [],
        originalRecipients: alertSettings.stages.grading?.recipients || [],
        alertTypes: ["yield_anomalies", "quality_issues"],
      },
      cooking: {
        recipients: recipients.cooking?.recipients || [],
        originalRecipients: alertSettings.stages.cooking?.recipients || [],
        alertTypes: ["quality_issues", "process_delays"],
      },
      soaking: {
        recipients: recipients.soaking?.recipients || [],
        originalRecipients: alertSettings.stages.soaking?.recipients || [],
        alertTypes: ["yield_anomalies", "quality_issues", "process_delays"],
      },
      packing: {
        recipients: recipients.packing?.recipients || [],
        originalRecipients: alertSettings.stages.packing?.recipients || [],
        alertTypes: ["yield_anomalies", "quality_issues"],
      },
    };

    // Check each stage for changes
    for (const [stageKey, config] of Object.entries(stageConfig)) {
      for (const alertType of config.alertTypes) {
        if (
          getRecipientChanges(
            config.recipients,
            config.originalRecipients,
            alertType
          )
        ) {
          return true;
        }
      }
    }

    return false;
  }, [alertSettings, recipients]);

  // Reset recipient original state after save (note: this is handled by the context)
  const resetRecipientOriginalState = useCallback(() => {
    // Original state is tracked in alertSettings, which is managed by the context
    // The context should update alertSettings after save, so we don't need to do anything here
    // This function exists for consistency with the API
  }, []);

  return {
    alertTypeStates,
    inputValues,
    inputErrors,
    alertSettingsData,
    handleAlertTypeToggle,
    handleInputChange,
    addRecipient,
    removeRecipient,
    hasAlertTypeChanges,
    resetAlertTypeOriginalState,
    hasRecipientChanges,
    resetRecipientOriginalState,
  };
};
