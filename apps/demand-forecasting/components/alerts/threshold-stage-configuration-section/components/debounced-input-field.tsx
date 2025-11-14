"use client";

import { Field } from "@/hooks/data-fetching/useAlerts";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { validateField } from "@/utilities/alert-utils";

// Custom hook for debounced onChange
const useDebouncedCallback = (
  callback: (value: any) => void,
  delay: number = 500
) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const debouncedCallback = useCallback(
    (value: any) => {
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout
      timeoutRef.current = setTimeout(() => {
        callback(value);
      }, delay);
    },
    [callback, delay]
  );

  // Cleanup function
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return debouncedCallback;
};

interface DebouncedInputFieldProps {
  field: Field;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  showLabel?: boolean;
}

const DebouncedInputField = memo(
  ({
    field,
    value,
    onChange,
    error,
    showLabel = false,
  }: DebouncedInputFieldProps) => {
    const [localValue, setLocalValue] = useState(value || "");
    const [localError, setLocalError] = useState(error || "");
    const debouncedOnChange = useDebouncedCallback(onChange, 500);

    // Update local value when external value changes
    useEffect(() => {
      setLocalValue(value);
    }, [value]);

    // Update local error when external error changes
    useEffect(() => {
      setLocalError(error || "");
    }, [error]);

    // Handle local input changes with immediate validation
    const handleLocalChange = useCallback(
      (newValue: any) => {
        setLocalValue(newValue);

        // Immediate validation for better UX
        const { isValid, error: validationError } = validateField(
          field,
          newValue
        );
        setLocalError(isValid ? "" : validationError || "");

        // Debounced update to parent
        debouncedOnChange(newValue);
      },
      [debouncedOnChange, field]
    );

    return (
      <div className="space-y-2">
        <InputWithLabel
          label={field.label}
          type={field.inputType as InputType}
          isRequired={field.required}
          value={localValue}
          onChange={handleLocalChange}
          className={
            localError ? "border-red-500 bg-transparent" : "bg-transparent"
          }
          showLabel={showLabel}
          min={field.min_count}
          max={field.max_count}
        />
        {localError && <p className="text-sm text-red-500">{localError}</p>}
      </div>
    );
  }
);

DebouncedInputField.displayName = "DebouncedInputField";

export default DebouncedInputField;
