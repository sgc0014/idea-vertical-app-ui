"use client";

import { Field } from "@/hooks/data-fetching/useAlerts";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { memo } from "react";
import DebouncedInputField from "./debounced-input-field";
import DynamicFieldWithOptions from "./dynamic-field-with-options";
import { useTranslation } from "@workspace/ui/hooks/use-translation";

interface FieldRendererProps {
  field: Field;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  showLabel?: boolean;
}

const FieldRenderer = memo(
  ({
    field,
    value,
    onChange,
    error,
    showLabel = false,
  }: FieldRendererProps) => {
    const { t } = useTranslation();
    // Use dynamic component for dropdown fields (with or without queries)
    if (field.inputType === "dropdown") {
      return (
        <DynamicFieldWithOptions
          field={field}
          value={value}
          onChange={onChange}
          error={error}
          showLabel={showLabel}
        />
      );
    }

    // Use debounced component for text inputs that need debouncing
    if (
      field.inputType === "text" ||
      field.inputType === "number" ||
      field.inputType === "textarea"
    ) {
      return (
        <DebouncedInputField
          field={field}
          value={value}
          onChange={onChange}
          error={error}
          showLabel={showLabel}
        />
      );
    }

    // Use standard component for other fields
    return (
      <div className="space-y-2">
        <InputWithLabel
          label={t(field.label)}
          type={field.inputType as InputType}
          isRequired={field.required}
          value={value}
          onChange={onChange}
          className={error ? "border-red-500 bg-transparent" : "bg-transparent"}
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    );
  }
);

FieldRenderer.displayName = "FieldRenderer";

export default FieldRenderer;
