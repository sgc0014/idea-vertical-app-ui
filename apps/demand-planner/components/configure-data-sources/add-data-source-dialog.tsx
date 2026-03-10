"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Button } from "@workspace/ui/components/button";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { Textarea } from "@workspace/ui/components/textarea";
import { Input } from "@workspace/ui/components/input";
import {
  HelpCircle,
  Save,
  FileText,
  Plus,
  X,
  ArrowRight,
  ArrowUp,
  Upload,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { useDataSourceManifest } from "@/hooks/data-fetching/useDataSourceManifest";
import { useConnectionProfiles } from "@/hooks/data-fetching/useConnectionProfiles";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import {
  Field,
  QueryConfigField,
} from "@/hooks/data-fetching/useDataSourceManifest";
import { get, post } from "@/lib/http-client";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion";
import DeleteDialog from "@workspace/ui/components/deleteDialog";
import { useRBAC } from "@/contexts/rbac-context";
import { hasPermission } from "@/utils/rbac-utils";

export interface DataSourceFormData {
  [key: string]: any;
}

export interface ManifestSection {
  title: string;
  fields?: Array<{
    id: string;
    type?: string;
    payload_key?: string; // Optional explicit payload key mapping
  }>;
}

interface AddDataSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    data: DataSourceFormData,
    manifestSections?: ManifestSection[],
  ) => void;
  initialData?: DataSourceFormData;
  isEditing?: boolean;
  onView?: () => void;
  onDelete?: () => void;
}

interface TargetColumn {
  name: string;
  type: string;
}

interface QueryConfig {
  query?: string;
  target_column?: TargetColumn[];
  date_column?: string;
  grouping_column?: string[];
  grouping_period?: string;
  rolling_window?: number;
  [key: string]: any; // Allow dynamic fields from manifest
}

// Helper function to get default form data from manifest
const getDefaultFormData = (sections: any[]): DataSourceFormData => {
  const defaults: DataSourceFormData = {};
  sections.forEach((section) => {
    section.fields?.forEach((field: any) => {
      if (field.type === "query_config") {
        // Initialize query config with defaults from manifest sub-fields
        const queryConfigDefaults: any = {};
        if (field.query_config_fields) {
          field.query_config_fields.forEach((subField: any) => {
            if (subField.default !== undefined) {
              queryConfigDefaults[subField.id] = subField.default;
            } else if (
              subField.type === "target_column_array" ||
              subField.type === "grouping_column_array"
            ) {
              queryConfigDefaults[subField.id] = [];
            } else if (
              subField.type === "textarea" ||
              subField.type === "text"
            ) {
              queryConfigDefaults[subField.id] = "";
            } else if (subField.type === "number") {
              queryConfigDefaults[subField.id] = 12; // Default rolling_window
            } else if (subField.type === "dropdown") {
              queryConfigDefaults[subField.id] =
                subField.options?.[0]?.value || "";
            }
          });
        } else {
          // Fallback to hardcoded structure if manifest doesn't have sub-fields
          queryConfigDefaults.query = "";
          queryConfigDefaults.target_column = [];
          queryConfigDefaults.date_column = "";
          queryConfigDefaults.grouping_column = [];
          queryConfigDefaults.grouping_period = "monthly";
          queryConfigDefaults.rolling_window = 12;
        }
        defaults[field.id] = queryConfigDefaults;
      } else if (field.default !== undefined) {
        defaults[field.id] = field.default;
      } else if (field.type === "toggle") {
        defaults[field.id] = false;
      } else if (
        field.type === "number" ||
        field.type === "text" ||
        field.type === "textarea"
      ) {
        defaults[field.id] = "";
      } else if (field.type === "time") {
        defaults[field.id] = "06:00";
      } else if (field.type === "json_object") {
        defaults[field.id] = "{}";
      }
    });
  });
  return defaults;
};

// Debounced field component for text and number inputs
const DebouncedField: React.FC<{
  field: Field;
  value: any;
  onChange: (value: any) => void;
  isDisabled?: boolean;
  error?: string;
}> = ({ field, value, onChange, isDisabled = false, error }) => {
  const [localValue, setLocalValue] = useState(value || "");
  const [inputString, setInputString] = useState<string>(
    value !== undefined && value !== null && value !== "" ? String(value) : "",
  );
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
    setInputString(
      value !== undefined && value !== null && value !== ""
        ? String(value)
        : "",
    );
  }, [value]);

  const handleLocalChange = useCallback(
    (newValue: any) => {
      setLocalValue(newValue);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        onChange(newValue);
      }, 500);
    },
    [onChange],
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const inputType: InputType = field.type === "number" ? "number" : "text";

  // For number inputs, use a regular Input to allow empty values
  // NumberInput component converts empty to 0, which prevents clearing
  if (field.type === "number") {
    return (
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
          {field.tool_tip && (
            <Tooltip message={field.tool_tip}>
              <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
            </Tooltip>
          )}
        </label>
        <Input
          type="number"
          placeholder={field.placeholder}
          className={error ? "bg-transparent border-red-500" : "bg-transparent"}
          required={field.required}
          value={inputString}
          min={field.min}
          max={field.max}
          disabled={isDisabled}
          onChange={(e) => {
            const val = e.target.value;
            setInputString(val);
            if (val === "" || val.trim() === "") {
              // Allow empty string for number fields
              if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
              }
              timeoutRef.current = setTimeout(() => {
                onChange("");
              }, 500);
            } else {
              const numValue = parseFloat(val);
              if (!isNaN(numValue)) {
                if (timeoutRef.current) {
                  clearTimeout(timeoutRef.current);
                }
                timeoutRef.current = setTimeout(() => {
                  onChange(numValue);
                }, 500);
              }
            }
          }}
        />
        {error && (
          <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <InputWithLabel
        label={field.label}
        type={inputType}
        isRequired={field.required}
        tooltip={field.tool_tip}
        placeholder={field.placeholder}
        value={localValue}
        onChange={handleLocalChange}
        className={error ? "bg-transparent border-red-500" : "bg-transparent"}
        showLabel={true}
        min={field.min}
        max={field.max}
        isDisabled={isDisabled}
      />
      {error && (
        <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};

// Time picker component
const TimePicker: React.FC<{
  field: Field;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}> = ({ field, value, onChange, disabled }) => {
  // Parse initial value or use default
  const parseTime = (timeStr: string) => {
    if (timeStr && timeStr.includes(":")) {
      const [h, m] = timeStr.split(":");
      return {
        hours: h ? h.padStart(2, "0") : "06",
        minutes: m ? m.padStart(2, "0") : "00",
      };
    }
    return { hours: "06", minutes: "00" };
  };

  const initialTime = parseTime(value || "06:00");
  const [hours, setHours] = useState(initialTime.hours);
  const [minutes, setMinutes] = useState(initialTime.minutes);

  // Update state when value prop changes (e.g., when editing)
  useEffect(() => {
    const parsed = parseTime(value || "06:00");
    setHours(parsed.hours);
    setMinutes(parsed.minutes);
  }, [value]);

  const hourOptions = Array.from({ length: 24 }, (_, i) => {
    const val = i.toString().padStart(2, "0");
    return {
      value: val,
      label: val,
    };
  });

  const minuteOptions = Array.from({ length: 60 }, (_, i) => {
    const val = i.toString().padStart(2, "0");
    return {
      value: val,
      label: val,
    };
  });

  const handleHourChange = (h: string) => {
    const newHours = h.padStart(2, "0");
    setHours(newHours);
    onChange(`${newHours}:${minutes}`);
  };

  const handleMinuteChange = (m: string) => {
    const newMinutes = m.padStart(2, "0");
    setMinutes(newMinutes);
    onChange(`${hours}:${newMinutes}`);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
          {field.tool_tip && (
            <Tooltip message={field.tool_tip}>
              <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
            </Tooltip>
          )}
        </label>
      </div>
      <div className="flex items-center gap-2">
        <InputWithLabel
          label="Hour"
          type="dropdown"
          options={hourOptions}
          value={hours}
          onChange={handleHourChange}
          className="bg-transparent"
          showLabel={false}
          isDisabled={disabled}
        />
        <span className="text-gray-500">:</span>
        <InputWithLabel
          label="Minute"
          type="dropdown"
          options={minuteOptions}
          value={minutes}
          onChange={handleMinuteChange}
          className="bg-transparent"
          showLabel={false}
          isDisabled={disabled}
        />
      </div>
    </div>
  );
};

// Target column component
const TargetColumnInput: React.FC<{
  columns: TargetColumn[];
  onChange: (columns: TargetColumn[]) => void;
  typeOptions?: { value: string; label: string }[];
}> = ({ columns, onChange, typeOptions }) => {
  const defaultTypeOptions = [
    { value: "sum", label: "Sum" },
    { value: "avg", label: "Average" },
    { value: "min", label: "Min" },
    { value: "max", label: "Max" },
    { value: "count", label: "Count" },
  ];

  const options = typeOptions || defaultTypeOptions;

  const addColumn = () => {
    onChange([...columns, { name: "", type: options[0]?.value || "sum" }]);
  };

  const removeColumn = (index: number) => {
    onChange(columns.filter((_, i) => i !== index));
  };

  const updateColumn = (
    index: number,
    field: keyof TargetColumn,
    value: string,
  ) => {
    const updated = [...columns];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Target Column
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addColumn}
          className="h-8"
        >
          <Plus className="h-3 w-3 mr-1" />
          Add Column
        </Button>
      </div>
      {columns.map((col, index) => (
        <div
          key={index}
          className="flex items-center gap-2 p-3 border border-gray-200 dark:border-gray-700 rounded-md"
        >
          <Input
            placeholder="Column name"
            value={col.name}
            onChange={(e) => updateColumn(index, "name", e.target.value)}
            className="flex-1 bg-transparent"
          />
          <InputWithLabel
            label=""
            type="dropdown"
            options={options}
            value={col.type}
            onChange={(value) => updateColumn(index, "type", value)}
            className="bg-transparent w-32"
            showLabel={false}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon_small"
            onClick={() => removeColumn(index)}
            className="h-8 w-8 text-red-600 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      {columns.length === 0 && (
        <p className="text-sm text-gray-500">No target columns added</p>
      )}
    </div>
  );
};

// Grouping column component
const GroupingColumnInput: React.FC<{
  columns: string[];
  onChange: (columns: string[]) => void;
}> = ({ columns, onChange }) => {
  const [inputValue, setInputValue] = useState("");

  const addColumn = () => {
    if (inputValue.trim() && !columns.includes(inputValue.trim())) {
      onChange([...columns, inputValue.trim()]);
      setInputValue("");
    }
  };

  const removeColumn = (index: number) => {
    onChange(columns.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addColumn();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Enter column name and press Enter"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addColumn}
          className="h-9"
        >
          <Plus className="h-3 w-3 mr-1" />
          Add
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {columns.map((col, index) => (
          <div
            key={index}
            className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded-md text-sm"
          >
            <span>{col}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon_small"
              onClick={() => removeColumn(index)}
              className="h-5 w-5 p-0 text-red-600 hover:text-red-700"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

// CSV upload field component
const CsvUploadField: React.FC<{
  label: string;
  required?: boolean;
  value: string;
  onChange: (s3Url: string) => void;
  disabled?: boolean;
  error?: string;
  accept?: string;
}> = ({
  label,
  required,
  value,
  onChange,
  disabled,
  error,
  accept = ".csv,.xls,.xlsx",
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Display just the filename from the key (e.g. "ml_builder/abc-file.csv" → "abc-file.csv")
  const displayName = value ? value.split("/").pop() || value : "";

  // Reset downloadUrl when value is cleared externally
  useEffect(() => {
    if (!value) setDownloadUrl("");
  }, [value]);

  // Edit mode: when we have a stored key but no download URL, derive the S3 URL
  useEffect(() => {
    if (!value || downloadUrl) return;
    const fileName = value.split("/").pop() || "file";
    post<{ data: { presigned_url: string; key: string } }>(
      "/ml-builder/upload/presigned-url",
      { file_name: fileName, content_type: "application/octet-stream" },
      { useHorizonUrl: true },
    )
      .then(({ data }) => {
        // Extract the S3 bucket base URL from the returned presigned URL
        const bucketBase = data.presigned_url
          .split("?")[0]
          .replace(`/${data.key}`, "");
        setDownloadUrl(`${bucketBase}/${value}`);
      })
      .catch(() => {
        /* download unavailable */
      });
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const contentType = file.type || "application/octet-stream";

      // Get presigned URL from ml-builder
      const response = await post<{
        data: { presigned_url: string; key: string; file_name: string };
      }>(
        "/ml-builder/upload/presigned-url",
        { file_name: file.name, content_type: contentType },
        { useHorizonUrl: true },
      );

      const { presigned_url: presignedUrl, key: fileUrl } = response.data;

      // Upload file directly to S3 using presigned URL
      await fetch(presignedUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": contentType },
      });

      // Store the base S3 URL (without query params) for download
      setDownloadUrl(presignedUrl.split("?")[0]);
      onChange(fileUrl);
    } catch {
      setUploadError("Failed to upload file. Please try again.");
    } finally {
      setIsUploading(false);
      // Reset input so the same file can be re-selected if needed
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || isUploading}
        onChange={handleFileSelect}
      />
      {value ? (
        <div className="flex items-center gap-3 p-3 border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />
          {downloadUrl ? (
            <a
              href={downloadUrl}
              download={displayName}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate flex-1"
              title={value}
              onClick={(e) => e.stopPropagation()}
            >
              {displayName}
            </a>
          ) : (
            <span
              className="text-sm text-gray-700 dark:text-gray-300 truncate flex-1"
              title={value}
            >
              {displayName}
            </span>
          )}
          {!disabled && (
            <Button
              type="button"
              variant="ghost"
              size="icon_small"
              onClick={() => {
                onChange("");
                setDownloadUrl("");
              }}
              className="h-7 w-7 text-gray-500 hover:text-red-600 flex-shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ) : (
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center",
            error
              ? "border-red-400 dark:border-red-600"
              : "border-gray-200 dark:border-gray-700",
            disabled
              ? "opacity-50 cursor-not-allowed"
              : "cursor-pointer hover:border-blue-400 dark:hover:border-blue-600 transition-colors",
          )}
          onClick={() =>
            !disabled && !isUploading && fileInputRef.current?.click()
          }
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Uploading to S3...
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-gray-400" />
              <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                Click to upload CSV / XLS file
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Accepted formats: .csv, .xls, .xlsx
              </p>
            </div>
          )}
        </div>
      )}
      {(uploadError || error) && (
        <p className="text-sm text-red-500 dark:text-red-400">
          {uploadError || error}
        </p>
      )}
    </div>
  );
};

// Helper function to render query config sub-field
const renderQueryConfigField = (
  subField: QueryConfigField,
  fieldValue: any,
  onChange: (value: any) => void,
  disabled?: boolean,
  error?: string,
) => {
  const fieldValueStr = fieldValue ?? subField.default ?? "";

  switch (subField.type) {
    case "csv_file_upload":
      return (
        <CsvUploadField
          key={subField.id}
          label={subField.label}
          required={subField.required}
          value={fieldValueStr}
          onChange={onChange}
          disabled={disabled}
          error={error}
          accept={subField.accept}
        />
      );

    case "textarea":
      return (
        <div key={subField.id} className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            {subField.label}
            {subField.required && <span className="text-red-500 ml-1">*</span>}
            {subField.tool_tip && (
              <Tooltip message={subField.tool_tip}>
                <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
              </Tooltip>
            )}
          </label>
          <Textarea
            placeholder={subField.placeholder || ""}
            value={fieldValueStr}
            onChange={(e) => onChange(e.target.value)}
            className={
              error
                ? "min-h-[120px] bg-transparent border-red-500"
                : "min-h-[120px] bg-transparent"
            }
            disabled={disabled}
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    case "target_column_array":
      return (
        <div key={subField.id} className="space-y-2">
          <TargetColumnInput
            columns={fieldValue || []}
            onChange={onChange}
            typeOptions={subField.target_column_type_options}
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    case "grouping_column_array":
      return (
        <div key={subField.id} className="space-y-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            {subField.label}
            {subField.required && <span className="text-red-500 ml-1">*</span>}
            {subField.tool_tip && (
              <Tooltip message={subField.tool_tip}>
                <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
              </Tooltip>
            )}
          </label>
          <GroupingColumnInput columns={fieldValue || []} onChange={onChange} />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    case "text":
      return (
        <div key={subField.id} className="space-y-2">
          <InputWithLabel
            label={subField.label}
            type="text"
            placeholder={subField.placeholder || ""}
            value={fieldValueStr}
            onChange={onChange}
            className={
              error ? "bg-transparent border-red-500" : "bg-transparent"
            }
            showLabel={true}
            isDisabled={disabled}
            isRequired={subField.required}
            tooltip={subField.tool_tip}
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    case "dropdown":
      return (
        <div key={subField.id} className="space-y-2">
          <InputWithLabel
            label={subField.label}
            type="dropdown"
            options={subField.options || []}
            value={fieldValueStr}
            onChange={onChange}
            className={
              error ? "bg-transparent border-red-500" : "bg-transparent"
            }
            showLabel={true}
            isDisabled={disabled}
            isRequired={subField.required}
            tooltip={subField.tool_tip}
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    case "number":
      return (
        <div key={subField.id} className="space-y-2">
          <InputWithLabel
            label={subField.label}
            type="number"
            placeholder={subField.placeholder || ""}
            value={fieldValueStr}
            onChange={(val) => onChange(Number(val))}
            className={
              error ? "bg-transparent border-red-500" : "bg-transparent"
            }
            showLabel={true}
            isDisabled={disabled}
            isRequired={subField.required}
            tooltip={subField.tool_tip}
            min={subField.min}
            max={subField.max}
          />
          {error && (
            <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
          )}
        </div>
      );

    default:
      return null;
  }
};

// Helper to evaluate a visible_when condition against root form values
const isSubFieldVisible = (
  subField: QueryConfigField,
  formValues: Record<string, any>,
): boolean => {
  if (!subField.visible_when) return true;
  const { field, value } = subField.visible_when;
  const formValue = formValues[field];
  return Array.isArray(value) ? value.includes(formValue) : formValue === value;
};

// Query config component
const QueryConfigSection: React.FC<{
  field: Field;
  value: QueryConfig;
  onChange: (value: QueryConfig) => void;
  disabled?: boolean;
  errors?: Record<string, string>;
  formValues?: Record<string, any>;
}> = ({ field, value, onChange, disabled, errors = {}, formValues = {} }) => {
  const updateField = (key: string, val: any) => {
    onChange({ ...value, [key]: val });
  };

  // If manifest has query_config_fields, render dynamically
  if (field.query_config_fields && field.query_config_fields.length > 0) {
    return (
      <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
          {field.tool_tip && (
            <Tooltip message={field.tool_tip}>
              <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
            </Tooltip>
          )}
        </h4>

        <div className="space-y-4">
          {field.query_config_fields
            .filter((subField) => isSubFieldVisible(subField, formValues))
            .map((subField) => {
              const fieldValue = value[subField.id];
              const subFieldError = errors[subField.id];
              return renderQueryConfigField(
                subField,
                fieldValue,
                (val) => updateField(subField.id, val),
                disabled,
                subFieldError,
              );
            })}
        </div>
      </div>
    );
  }

  // Fallback to hardcoded structure if manifest doesn't have sub-fields
  const groupingPeriodOptions = [
    { value: "monthly", label: "Monthly" },
    { value: "weekly", label: "Weekly" },
  ];

  return (
    <div className="space-y-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
      <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
        {field.tool_tip && (
          <Tooltip message={field.tool_tip}>
            <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
          </Tooltip>
        )}
      </h4>

      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            SQL Query
          </label>
          <Textarea
            placeholder="Enter SQL query"
            value={value.query}
            onChange={(e) => updateField("query", e.target.value)}
            className="min-h-[120px] bg-transparent"
            disabled={disabled}
          />
        </div>

        <TargetColumnInput
          columns={(value.target_column ?? []) as TargetColumn[]}
          onChange={(cols) => updateField("target_column", cols)}
        />

        <InputWithLabel
          label="Date Column"
          type="text"
          placeholder="Enter date column name"
          value={value.date_column || ""}
          onChange={(val) => updateField("date_column", val)}
          className="bg-transparent"
          showLabel={true}
          isDisabled={disabled}
        />

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            Grouping Column
          </label>
          <GroupingColumnInput
            columns={(value.grouping_column ?? []) as string[]}
            onChange={(cols) => updateField("grouping_column", cols)}
          />
        </div>

        <InputWithLabel
          label="Grouping Period"
          type="dropdown"
          options={groupingPeriodOptions}
          value={value.grouping_period || ""}
          onChange={(val) => updateField("grouping_period", val)}
          className="bg-transparent"
          showLabel={true}
          isDisabled={disabled}
        />

        <InputWithLabel
          label="Rolling Window"
          type="number"
          placeholder="Enter rolling window"
          value={value.rolling_window?.toString() || ""}
          onChange={(val) => updateField("rolling_window", parseInt(val) || 0)}
          className="bg-transparent"
          showLabel={true}
          isDisabled={disabled}
          min={1}
        />
      </div>
    </div>
  );
};

export default function AddDataSourceDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isEditing = false,
  onDelete,
}: AddDataSourceDialogProps) {
  const { roles } = useRBAC();
  const hasUpdateDataSourcePermission = hasPermission(
    roles,
    "data_source",
    "update",
  );
  const hasCreateDataSourcePermission = hasPermission(
    roles,
    "data_source",
    "create",
  );
  const { data: manifestData, isLoading: isManifestLoading } =
    useDataSourceManifest();
  const { data: connectionProfilesData } = useConnectionProfiles();

  const manifest = useMemo(() => {
    return manifestData?.data?.manifest_json?.data_source_manifest_json
      ?.data_source_setup_screen;
  }, [manifestData]);
  // Sidebar navigation state
  const [activeSection, setActiveSection] = useState<string>("");
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const contentRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticUpdate = useRef<boolean>(false);

  // Validation state
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Delete confirmation dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);

  const defaultFormData = useMemo(() => {
    if (!manifest?.sections) return {};
    return getDefaultFormData(manifest.sections);
  }, [manifest]);

  // Transform initial data to match form structure
  const transformInitialData = useCallback(
    (data: any): DataSourceFormData => {
      if (!data) return defaultFormData;

      const transformed: DataSourceFormData = {
        name: data.name || "",
        // API and manifest both use 'type'
        type: data.type || "database",
        connection_profile_id: data.connection_profile_id || "",
        incremental_load: data.incremental_load ?? false,
        category: data.category || "source",
      };

      // Transform refresh_frequency
      if (data.refresh_frequency) {
        transformed.data_refresh_frequency =
          data.refresh_frequency.data_refresh_frequency || "monthly";
        transformed.refresh_day =
          data.refresh_frequency.refresh_day || "monday";
        transformed.refresh_time =
          data.refresh_frequency.refresh_time || "06:00";
      } else {
        // Set defaults if refresh_frequency is missing
        transformed.data_refresh_frequency = "monthly";
        transformed.refresh_day = "monday";
        transformed.refresh_time = "06:00";
      }

      // Transform data_quality_checks
      if (data.data_quality_checks) {
        transformed.null_value_check =
          data.data_quality_checks.null_value_check ?? true;
        transformed.anomaly_detection =
          data.data_quality_checks.anomaly_detection ?? false;
        transformed.date_format = data.data_quality_checks.date_format ?? true;
        transformed.negative_value_check =
          data.data_quality_checks.negative_value_check ?? true;
      } else {
        // Set defaults if data_quality_checks is missing
        transformed.null_value_check = true;
        transformed.anomaly_detection = false;
        transformed.date_format = true;
        transformed.negative_value_check = true;
      }

      // Transform query_config - ensure all query configs have proper structure
      if (data.query_config) {
        // Helper to ensure query config has all required fields
        const ensureQueryConfigStructure = (queryConfig: any) => {
          return {
            query: queryConfig?.query || "",
            file_url: queryConfig?.file_url || "",
            target_column: Array.isArray(queryConfig?.target_column)
              ? queryConfig.target_column
              : [],
            date_column: queryConfig?.date_column || "",
            grouping_column: Array.isArray(queryConfig?.grouping_column)
              ? queryConfig.grouping_column
              : [],
            grouping_period: queryConfig?.grouping_period || "monthly",
            rolling_window: queryConfig?.rolling_window ?? 12,
            null_value_strategy: queryConfig?.null_value_strategy || "zero_fill",
          };
        };

        transformed.historical_data_query = ensureQueryConfigStructure(
          data.query_config.historical_data_query,
        );
        transformed.approved_future_demand_query = ensureQueryConfigStructure(
          data.query_config.approved_future_demand_query,
        );
        transformed.future_forecast_query = ensureQueryConfigStructure(
          data.query_config.future_forecast_query,
        );
        transformed.historical_forecast_query = ensureQueryConfigStructure(
          data.query_config.historical_forecast_query,
        );
      } else {
        // Set defaults if query_config is missing
        const defaultQueryConfig = {
          query: "",
          file_url: "",
          target_column: [],
          date_column: "",
          grouping_column: [],
          grouping_period: "monthly",
          rolling_window: 12,
          null_value_strategy: "zero_fill",
        };
        transformed.historical_data_query = defaultQueryConfig;
        transformed.approved_future_demand_query = defaultQueryConfig;
        transformed.future_forecast_query = defaultQueryConfig;
        transformed.historical_forecast_query = defaultQueryConfig;
      }

      // Transform additional_config
      if (data.additional_config) {
        transformed.additional_config =
          typeof data.additional_config === "string"
            ? data.additional_config
            : JSON.stringify(data.additional_config, null, 2);
      } else {
        transformed.additional_config = "{}";
      }

      return transformed;
    },
    [defaultFormData],
  );

  const [formData, setFormData] = useState<DataSourceFormData>(() => {
    if (initialData) {
      return transformInitialData(initialData);
    }
    return {};
  });

  // Update form data when manifest loads or initialData changes
  useEffect(() => {
    if (initialData) {
      const transformed = transformInitialData(initialData);
      setFormData(transformed);
    } else if (Object.keys(defaultFormData).length > 0) {
      // Only set defaults if formData is empty or missing required fields
      setFormData((prev) => {
        // If formData is empty, use defaults
        if (Object.keys(prev).length === 0) {
          return defaultFormData;
        }
        // Otherwise merge defaults with existing values (preserve user input)
        return {
          ...defaultFormData,
          ...prev,
        };
      });
    }
  }, [initialData, defaultFormData, transformInitialData]);

  // Reset form when dialog opens for a new form (not editing and no initialData)
  useEffect(() => {
    if (
      open &&
      !isEditing &&
      !initialData &&
      Object.keys(defaultFormData).length > 0
    ) {
      setFormData(defaultFormData);
      setValidationErrors({});
      setActiveSection("");
      setExpandedSections([]);
      setShowBackToTop(false);
    }
  }, [open, isEditing, initialData, defaultFormData]);

  // Fetch connection profiles for dropdown
  const connectionProfileOptions = useMemo(() => {
    const profiles = connectionProfilesData?.data?.connectionProfiles || [];
    return profiles.map((profile) => ({
      value: profile.id,
      label: profile.name,
    }));
  }, [connectionProfilesData]);

  // Update dynamic options with connection profiles
  useEffect(() => {
    if (connectionProfileOptions.length > 0) {
      setDynamicOptions((prev) => ({
        ...prev,
        connection_profile_id: connectionProfileOptions,
      }));
    }
  }, [connectionProfileOptions]);

  // Handle API-based dropdown options
  const fieldsWithApiConfig = useMemo(() => {
    if (!manifest?.sections) return [];
    return manifest.sections
      .flatMap((section) => section.fields || [])
      .filter((field) => field.apiConfig && field.type === "dropdown");
  }, [manifest]);

  const [dynamicOptions, setDynamicOptions] = useState<
    Record<string, { value: string; label: string }[]>
  >({});

  // Fetch options for fields with apiConfig
  useEffect(() => {
    const fetchOptions = async () => {
      const optionsMap: Record<string, { value: string; label: string }[]> = {};

      for (const field of fieldsWithApiConfig) {
        if (!field.apiConfig) continue;

        try {
          const response = (await get(
            field.apiConfig.apiEndpoint,
            field.apiConfig.useHorizonUrl ? { useHorizonUrl: true } : {},
          )) as any;

          const data = response.data?.connectionProfiles || response.data || [];
          const valueKey = field.apiConfig.valueKey || "id";
          const labelKey = field.apiConfig.labelKey || "name";

          optionsMap[field.id] = Array.isArray(data)
            ? data.map((item: any) => ({
                value: item[valueKey],
                label: item[labelKey],
              }))
            : [];
        } catch (error) {
          console.error(`Error fetching options for ${field.id}:`, error);
          optionsMap[field.id] = [];
        }
      }

      setDynamicOptions(optionsMap);
    };

    if (fieldsWithApiConfig.length > 0) {
      fetchOptions();
    }
  }, [fieldsWithApiConfig]);
  // Dynamic payload transformation based on manifest sections
  const transformFormDataToPayload = useCallback(
    (formData: DataSourceFormData, manifestSections?: ManifestSection[]) => {
      const payload: any = {};

      if (!manifestSections || manifestSections.length === 0) {
        // Fallback: return formData as-is if no manifest
        return formData;
      }

      // Get field defaults from manifest for fallback values
      const getFieldDefault = (fieldId: string, sectionTitle: string): any => {
        const section = manifestSections.find((s) => s.title === sectionTitle);
        const field = section?.fields?.find((f) => f.id === fieldId);
        return (field as any)?.default;
      };

      manifestSections.forEach((section) => {
        const sectionTitle = section.title;

        // Map section titles to payload paths
        if (sectionTitle === "Basic Information") {
          // Root level fields
          section.fields?.forEach((field) => {
            const value = formData[field.id];
            const defaultValue = getFieldDefault(field.id, sectionTitle);

            if (value !== undefined && value !== null && value !== "") {
              payload[field.id] = value;
            } else if (defaultValue !== undefined) {
              payload[field.id] = defaultValue;
            } else if (field.type === "toggle") {
              payload[field.id] = false;
            } else if (field.id === "type") {
              payload[field.id] = "database";
            } else if (field.id === "category") {
              payload[field.id] = "source";
            }
          });
        } else if (sectionTitle === "Refresh Frequency") {
          // Nested under refresh_frequency
          if (!payload.refresh_frequency) {
            payload.refresh_frequency = {};
          }
          section.fields?.forEach((field) => {
            const value = formData[field.id];
            const defaultValue = getFieldDefault(field.id, sectionTitle);

            if (value !== undefined && value !== null && value !== "") {
              payload.refresh_frequency[field.id] = value;
            } else if (defaultValue !== undefined) {
              payload.refresh_frequency[field.id] = defaultValue;
            }
          });
        } else if (sectionTitle === "Data Quality Checks") {
          // Nested under data_quality_checks
          if (!payload.data_quality_checks) {
            payload.data_quality_checks = {};
          }
          section.fields?.forEach((field) => {
            const value = formData[field.id];
            const defaultValue = getFieldDefault(field.id, sectionTitle);

            if (value !== undefined && value !== null) {
              payload.data_quality_checks[field.id] = value;
            } else if (defaultValue !== undefined) {
              payload.data_quality_checks[field.id] = defaultValue;
            } else {
              // Default to false for toggle fields
              payload.data_quality_checks[field.id] = false;
            }
          });
        } else if (sectionTitle === "Query Configuration") {
          // Nested under query_config, each field is a query config object
          if (!payload.query_config) {
            payload.query_config = {};
          }
          section.fields?.forEach((field) => {
            const value = formData[field.id];

            if (
              value !== undefined &&
              value !== null &&
              typeof value === "object" &&
              Object.keys(value).length > 0
            ) {
              payload.query_config[field.id] = value;
            } else {
              // Set default query config structure
              payload.query_config[field.id] = {
                query: "",
                target_column: [],
                date_column: "",
                grouping_column: [],
                grouping_period: "monthly",
                rolling_window: 12,
              };
            }
          });
        } else if (sectionTitle === "Additional Configuration") {
          // Nested under additional_config
          section.fields?.forEach((field) => {
            const value = formData[field.id];
            if (value !== undefined && value !== null && value !== "") {
              if (field.id === "additional_config") {
                // Parse JSON string if needed
                if (typeof value === "string") {
                  try {
                    payload.additional_config = JSON.parse(value);
                  } catch {
                    payload.additional_config = {};
                  }
                } else {
                  payload.additional_config = value;
                }
              }
            } else {
              payload.additional_config = {};
            }
          });
        }
      });

      return payload;
    },
    [],
  );

  // Validate form data
  const validateForm = useCallback((): {
    isValid: boolean;
    firstErrorFieldId: string | null;
  } => {
    if (!manifest?.sections) return { isValid: true, firstErrorFieldId: null };

    const errors: Record<string, string> = {};

    manifest.sections.forEach((section) => {
      section.fields?.forEach((field) => {
        if (field.required) {
          const fieldValue = formData[field.id];
          const fieldId = field.id;

          // Validate based on field type
          if (field.type === "query_config") {
            // Validate query_config sub-fields
            const queryConfigValue = fieldValue as QueryConfig | undefined;
            if (field.query_config_fields) {
              field.query_config_fields.forEach((subField) => {
                if (subField.required) {
                  const subFieldValue = queryConfigValue?.[subField.id];
                  const subFieldId = `${fieldId}.${subField.id}`;

                  if (
                    subField.type === "target_column_array" ||
                    subField.type === "grouping_column_array"
                  ) {
                    // For arrays, check if it's a non-empty array
                    if (
                      !Array.isArray(subFieldValue) ||
                      subFieldValue.length === 0
                    ) {
                      errors[subFieldId] = `${subField.label} is required`;
                    }
                  } else if (
                    subField.type === "textarea" ||
                    subField.type === "text"
                  ) {
                    // For text fields, check if value is not empty
                    if (
                      !subFieldValue ||
                      subFieldValue === "" ||
                      subFieldValue === null ||
                      subFieldValue === undefined
                    ) {
                      errors[subFieldId] = `${subField.label} is required`;
                    }
                  } else if (subField.type === "dropdown") {
                    // For dropdown, check if value is not empty
                    if (
                      !subFieldValue ||
                      subFieldValue === "" ||
                      subFieldValue === null ||
                      subFieldValue === undefined
                    ) {
                      errors[subFieldId] = `${subField.label} is required`;
                    }
                  } else if (subField.type === "number") {
                    // For number, check if value is not empty and is a valid number
                    if (
                      subFieldValue === "" ||
                      subFieldValue === null ||
                      subFieldValue === undefined
                    ) {
                      errors[subFieldId] = `${subField.label} is required`;
                    } else {
                      const numValue =
                        typeof subFieldValue === "string"
                          ? parseFloat(subFieldValue)
                          : typeof subFieldValue === "number"
                            ? subFieldValue
                            : NaN;
                      if (isNaN(numValue)) {
                        errors[subFieldId] =
                          `${subField.label} must be a valid number`;
                      }
                    }
                  }
                }
              });
            }
          } else if (field.type === "dropdown") {
            // For dropdown, check if value is not empty
            if (
              !fieldValue ||
              fieldValue === "" ||
              fieldValue === null ||
              fieldValue === undefined
            ) {
              errors[fieldId] = `${field.label} is required`;
            }
          } else if (field.type === "text" || field.type === "number") {
            // For text and number, check if value is not empty
            if (
              fieldValue === "" ||
              fieldValue === null ||
              fieldValue === undefined
            ) {
              errors[fieldId] = `${field.label} is required`;
            }
            // For number fields, also check if it's a valid number when not empty
            if (
              field.type === "number" &&
              fieldValue !== "" &&
              fieldValue !== null &&
              fieldValue !== undefined
            ) {
              const numValue =
                typeof fieldValue === "string"
                  ? parseFloat(fieldValue)
                  : typeof fieldValue === "number"
                    ? fieldValue
                    : NaN;
              if (isNaN(numValue)) {
                errors[fieldId] = `${field.label} must be a valid number`;
              }
            }
          } else if (field.type === "time") {
            // For time, check if value is not empty
            if (
              !fieldValue ||
              fieldValue === "" ||
              fieldValue === null ||
              fieldValue === undefined
            ) {
              errors[fieldId] = `${field.label} is required`;
            }
          }
        }
      });
    });

    setValidationErrors(errors);

    return {
      isValid: Object.keys(errors).length === 0,
      firstErrorFieldId:
        Object.keys(errors).length > 0 ? Object.keys(errors)[0] : null,
    };
  }, [formData, manifest]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form before submitting
    const validationResult = validateForm();
    if (!validationResult.isValid) {
      // Scroll to the first error field
      if (validationResult.firstErrorFieldId && manifest?.sections) {
        const errorFieldId = validationResult.firstErrorFieldId;
        // Check if it's a nested field (query_config sub-field)
        if (errorFieldId.includes(".")) {
          const [parentFieldId] = errorFieldId.split(".");
          const parentField = manifest.sections
            .flatMap((section) => section.fields || [])
            .find((field) => field.id === parentFieldId);

          if (parentField) {
            const section = manifest.sections.find((s) =>
              s.fields?.some((f) => f.id === parentFieldId),
            );
            if (section) {
              scrollToSection(section.title, true);
            }
          }
        } else {
          const firstErrorField = manifest.sections
            .flatMap((section) => section.fields || [])
            .find((field) => field.id === validationResult.firstErrorFieldId);

          if (firstErrorField) {
            const section = manifest.sections.find((s) =>
              s.fields?.some(
                (f) => f.id === validationResult.firstErrorFieldId,
              ),
            );
            if (section) {
              scrollToSection(section.title, true);
            }
          }
        }
      }
      return;
    }

    // Clear validation errors on successful validation
    setValidationErrors({});

    // Build manifest sections for dynamic transformation
    const manifestSections: ManifestSection[] | undefined =
      manifest?.sections?.map((section) => ({
        title: section.title,
        fields: section.fields?.map((field) => ({
          id: field.id,
          type: field.type,
          payload_key: (field as any).payload_key, // Include payload_key if present in manifest
        })),
      }));

    // Transform form data to payload dynamically
    const payload = transformFormDataToPayload(formData, manifestSections);

    onSubmit(payload, manifestSections);

    // Reset form after successful submission (only if not editing)
    if (!isEditing) {
      // Reset form data to defaults
      setFormData(defaultFormData);
      // Reset UI state
      setActiveSection("");
      setExpandedSections([]);
      setShowBackToTop(false);
      // Clear validation errors
      setValidationErrors({});
    }

    onOpenChange(false);
  };

  const handleDelete = useCallback(() => {
    if (onDelete) {
      onDelete();
      setIsDeleteDialogOpen(false);
    }
  }, [onDelete]);

  const handleCancel = () => {
    onOpenChange(false);
  };

  const handleFieldChange = useCallback((fieldId: string, value: any) => {
    setFormData((prev) => {
      const updated = {
        ...prev,
        [fieldId]: value,
      };
      return updated;
    });
  }, []);

  // Scroll to section handler
  const scrollToSection = useCallback(
    (sectionTitle: string, shouldExpand = false) => {
      const sectionId = sectionTitle.toLowerCase().replace(/\s+/g, "-");
      const element = sectionRefs.current[sectionId];
      if (element && contentRef.current) {
        const offsetPosition =
          element.offsetTop - contentRef.current.offsetTop - 20;
        contentRef.current.scrollTo({
          top: offsetPosition,
          behavior: "smooth",
        });
        setActiveSection(sectionTitle);
        // Only expand the section if explicitly requested (e.g., from sidebar click)
        if (shouldExpand && !expandedSections.includes(sectionTitle)) {
          isProgrammaticUpdate.current = true;
          setExpandedSections((prev) => [...prev, sectionTitle]);
          // Reset flag after state update
          setTimeout(() => {
            isProgrammaticUpdate.current = false;
          }, 0);
        }
      }
    },
    [expandedSections],
  );

  // Handle scroll to detect active section and show/hide back to top
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;

      const scrollTop = contentRef.current.scrollTop;
      const scrollPosition = scrollTop + 100; // Offset for header

      // Show back to top button if scrolled down more than 200px
      setShowBackToTop(scrollTop > 200);

      Object.entries(sectionRefs.current).forEach(([, element]) => {
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (
            scrollPosition >= offsetTop &&
            scrollPosition < offsetTop + offsetHeight
          ) {
            const sectionTitle = Object.keys(sectionRefs.current).find(
              (key) => sectionRefs.current[key] === element,
            );
            if (sectionTitle) {
              const title = manifest?.sections?.find(
                (s) =>
                  s.title.toLowerCase().replace(/\s+/g, "-") === sectionTitle,
              )?.title;
              if (title && title !== activeSection) {
                setActiveSection(title);
              }
            }
          }
        }
      });
    };

    const contentElement = contentRef.current;
    if (contentElement) {
      contentElement.addEventListener("scroll", handleScroll);
      // Check initial scroll position
      handleScroll();
      return () => contentElement.removeEventListener("scroll", handleScroll);
    }
  }, [activeSection, manifest?.sections]);

  const handleAccordionChange = useCallback((value: string | string[]) => {
    // Ignore if this is a programmatic update (from scrollToSection)
    if (isProgrammaticUpdate.current) {
      return;
    }

    const values = Array.isArray(value) ? value : value ? [value] : [];

    // Simply update the state - no scrolling needed
    // The accordion is already visible when user clicks the trigger
    setExpandedSections(values);
  }, []);

  const scrollToTop = () => {
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: "smooth" });
      setActiveSection("");
    }
  };

  // Render field function
  const renderField = useCallback(
    (field: Field) => {
      const fieldValue = formData[field.id];
      const fieldError = validationErrors[field.id];

      // Get fields with dynamic options
      const getFieldWithOptions = (field: Field): Field => {
        if (field.apiConfig && dynamicOptions[field.id]) {
          return {
            ...field,
            options: dynamicOptions[field.id],
          };
        }
        return field;
      };

      const fieldWithOptions = getFieldWithOptions(field);

      // For text and number fields
      if (field.type === "text" || field.type === "number") {
        return (
          <DebouncedField
            key={field.id}
            field={field}
            value={fieldValue ?? field.default ?? ""}
            onChange={(value) => handleFieldChange(field.id, value)}
            error={fieldError}
          />
        );
      }

      // For textarea fields
      if (field.type === "textarea") {
        return (
          <div key={field.id} className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
              {field.tool_tip && (
                <Tooltip message={field.tool_tip}>
                  <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
                </Tooltip>
              )}
            </label>
            <Textarea
              placeholder={field.placeholder}
              value={fieldValue || ""}
              onChange={(e) => handleFieldChange(field.id, e.target.value)}
              className={
                fieldError ? "bg-transparent border-red-500" : "bg-transparent"
              }
            />
            {fieldError && (
              <p className="text-sm text-red-500 dark:text-red-400">
                {fieldError}
              </p>
            )}
          </div>
        );
      }

      // For time picker
      if (field.type === "time") {
        // Ensure time value is always a string (field.default can be boolean)
        let timeValue: string = "06:00";
        if (fieldValue !== undefined && fieldValue !== null) {
          if (typeof fieldValue === "string") {
            timeValue = fieldValue;
          } else {
            timeValue = String(fieldValue);
          }
        } else if (field.default !== undefined) {
          // field.default could be boolean, so ensure it's converted to string
          const defaultValue = field.default;
          if (typeof defaultValue === "string") {
            timeValue = defaultValue;
          } else {
            timeValue = "06:00"; // Default fallback for non-string defaults
          }
        }

        return (
          <div key={field.id} className="space-y-2">
            <TimePicker
              field={field}
              value={timeValue}
              onChange={(value) => handleFieldChange(field.id, value)}
            />
            {fieldError && (
              <p className="text-sm text-red-500 dark:text-red-400">
                {fieldError}
              </p>
            )}
          </div>
        );
      }

      // For dropdown fields
      if (field.type === "dropdown") {
        // Convert value to string to ensure it matches dropdown option values
        const stringValue =
          fieldValue !== undefined && fieldValue !== null
            ? String(fieldValue)
            : field.default !== undefined
              ? String(field.default)
              : "";
        const dropdownOptions =
          dynamicOptions[field.id] || fieldWithOptions.options || [];
        return (
          <div key={field.id} className="space-y-2">
            <InputWithLabel
              label={fieldWithOptions.label}
              type="dropdown"
              isRequired={fieldWithOptions.required}
              tooltip={fieldWithOptions.tool_tip}
              placeholder={fieldWithOptions.placeholder}
              options={dropdownOptions}
              value={stringValue}
              onChange={(value) => {
                handleFieldChange(field.id, value);
              }}
              className={
                fieldError ? "bg-transparent border-red-500" : "bg-transparent"
              }
              showLabel={true}
            />
            {fieldError && (
              <p className="text-sm text-red-500 dark:text-red-400">
                {fieldError}
              </p>
            )}
          </div>
        );
      }

      // For toggle fields
      if (field.type === "toggle") {
        const toggleValue =
          fieldValue !== undefined
            ? fieldValue
            : field.default !== undefined
              ? field.default
              : false;
        return (
          <InputWithLabel
            key={field.id}
            label={field.label}
            type="toggle"
            tooltip={field.tool_tip}
            value={toggleValue}
            onChange={(value) => {
              handleFieldChange(field.id, value);
            }}
            showLabel={true}
          />
        );
      }

      // For query config fields
      if (field.type === "query_config") {
        // Get errors for query_config sub-fields
        const queryConfigErrors: Record<string, string> = {};
        Object.keys(validationErrors).forEach((errorKey) => {
          if (errorKey.startsWith(`${field.id}.`)) {
            const subFieldId = errorKey.replace(`${field.id}.`, "");
            queryConfigErrors[subFieldId] = validationErrors[errorKey];
          }
        });

        return (
          <QueryConfigSection
            key={field.id}
            field={field}
            value={
              fieldValue || {
                query: "",
                target_column: [],
                date_column: "",
                grouping_column: [],
                grouping_period: "monthly",
                rolling_window: 12,
              }
            }
            onChange={(value) => handleFieldChange(field.id, value)}
            errors={queryConfigErrors}
            formValues={formData}
          />
        );
      }

      // For JSON object fields
      if (field.type === "json_object") {
        return (
          <div key={field.id} className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
              {field.tool_tip && (
                <Tooltip message={field.tool_tip}>
                  <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help ml-1.5 inline" />
                </Tooltip>
              )}
            </label>
            <Textarea
              placeholder={field.placeholder}
              value={
                typeof fieldValue === "string"
                  ? fieldValue
                  : JSON.stringify(fieldValue || {}, null, 2)
              }
              onChange={(e) => {
                // Validate JSON format but allow invalid JSON during typing
                try {
                  JSON.parse(e.target.value);
                } catch {
                  // Invalid JSON, but allow user to continue typing
                }
                handleFieldChange(field.id, e.target.value);
              }}
              className="bg-transparent min-h-[100px] font-mono text-sm"
            />
          </div>
        );
      }

      return null;
    },
    [formData, handleFieldChange, dynamicOptions, validationErrors],
  );

  if (isManifestLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="lg"
          className="max-h-[90vh] overflow-y-auto"
          closeOnClickOutside={false}
        >
          <DialogHeader className="border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing ? "Edit Data Source" : "New Data Source"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">Loading form configuration...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!manifest) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="lg"
          className="max-h-[90vh] overflow-y-auto pb-0"
          closeOnClickOutside={false}
        >
          <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-xl font-semibold">
              {isEditing ? "Edit Data Source" : "New Data Source"}
            </DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">
              Form configuration not available. Please try again later.
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        className="max-h-[90vh] p-0 flex flex-col overflow-hidden"
        closeOnClickOutside={false}
      >
        <DialogHeader className="pb-4 px-6 pt-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-gray-500" />
              <DialogTitle className="text-xl font-semibold">
                {isEditing
                  ? hasUpdateDataSourcePermission
                    ? "Edit Data Source"
                    : "View Data Source"
                  : "New Data Source"}
              </DialogTitle>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* Sidebar Navigation */}
          <div className="w-64 border-r border-gray-200 dark:border-gray-700 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto min-h-0">
              <nav className="space-y-1">
                {manifest.sections?.map((section, index) => {
                  const isActive = activeSection === section.title;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => scrollToSection(section.title, true)}
                      className={cn(
                        "w-full text-left py-2.5 text-sm font-medium rounded-md transition-colors px-3",
                        isActive
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {isActive && (
                          <span className="text-blue-600 dark:text-blue-400">
                            <ArrowRight className="h-4 w-4" />
                          </span>
                        )}
                        <span className="uppercase tracking-wide">
                          {section.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
            {/* Back to Top Link - only show when scrolled down */}
            {showBackToTop && (
              <div className="px-3 py-4">
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="w-full text-left text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 flex items-center gap-2 transition-colors"
                >
                  <ArrowUp className="h-4 w-4" />
                  <span>Back to the Top</span>
                </button>
              </div>
            )}
          </div>

          {/* Main Content Area with Accordion */}
          <div
            ref={contentRef}
            className="flex-1 overflow-y-auto px-6 py-4 min-h-0"
          >
            <form onSubmit={handleSubmit} className="space-y-4 pb-0">
              <Accordion
                type="multiple"
                value={expandedSections}
                onValueChange={handleAccordionChange}
                className="w-full"
              >
                {manifest.sections?.map((section, sectionIndex) => {
                  const sectionId = section.title
                    .toLowerCase()
                    .replace(/\s+/g, "-");
                  const isLastSection =
                    sectionIndex === (manifest.sections?.length ?? 0) - 1;

                  return (
                    <div
                      key={sectionIndex}
                      ref={(el) => {
                        sectionRefs.current[sectionId] = el;
                      }}
                    >
                      <AccordionItem
                        value={section.title}
                        className={cn(
                          "border bg-sidebar p-1 px-3 border-sidebar-border rounded-lg dark:border-gray-700",
                          !isLastSection && "mb-2",
                        )}
                      >
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                              {section.title}
                            </h3>
                            {section.tool_tip && (
                              <Tooltip message={section.tool_tip}>
                                <HelpCircle className="h-3.5 w-3.5 text-gray-400 cursor-help" />
                              </Tooltip>
                            )}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent
                          className={isLastSection ? "[&>div]:pb-0" : ""}
                        >
                          <div className="space-y-4 pt-2">
                            {section.fields?.map((field) => renderField(field))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    </div>
                  );
                })}
              </Accordion>
            </form>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 justify-end flex-shrink-0 border-t border-gray-200 dark:border-gray-700">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            className="min-w-[100px]"
          >
            Cancel
          </Button>
          {(hasUpdateDataSourcePermission || hasCreateDataSourcePermission) && (
            <Button
              type="button"
              className="min-w-[140px] shadow-sm"
              onClick={handleSubmit}
            >
              <Save className="h-4 w-4 mr-2" />
              Save Configuration
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
      {onDelete && (
        <DeleteDialog
          isDeleteDialogOpen={isDeleteDialogOpen}
          setIsDeleteDialogOpen={setIsDeleteDialogOpen}
          handleDelete={handleDelete}
          tableContentName="Data Source"
          nameToDelete={formData.name || initialData?.name}
          customMessage="This action cannot be undone and will permanently delete this data source."
        />
      )}
    </Dialog>
  );
}
