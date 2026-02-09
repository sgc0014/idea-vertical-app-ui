"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ConnectionProfile,
  useTestConnection,
} from "@/hooks/data-fetching/useConnectionProfiles";
import { useToast } from "@/hooks/use-toast";
import InputWithLabel, {
  InputType,
} from "@workspace/ui/components/input-with-label";
import { Pencil, Save } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

export interface ConnectionProfileFormData {
  name: string;
  sourceType: "SQL" | "API";
  databaseType?: string;
  host?: string;
  port?: string;
  databaseName?: string;
  username?: string;
  password?: string;
  connectionString?: string;
  historicDataEnabled?: boolean;
  historicDataQuery?: string;
  historicalForecastEnabled?: boolean;
  approvedFutureDemandEnabled?: boolean;
  futureForecastEnabled?: boolean;
}

interface AddConnectionProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ConnectionProfileFormData) => void;
  initialData?: Partial<ConnectionProfile>;
  isEditing?: boolean;
}

// Database type options
const databaseTypeOptions = [
  { value: "PostgreSQL", label: "PostgreSQL" },
  { value: "MySQL", label: "MySQL" },
  { value: "SQL Server", label: "SQL Server" },
  { value: "Oracle", label: "Oracle" },
  { value: "SQLite", label: "SQLite" },
];

// Source type options
const sourceTypeOptions = [
  { value: "SQL", label: "SQL" },
  { value: "API", label: "API" },
];

// Debounced field component for text and number inputs
const DebouncedField: React.FC<{
  label: string;
  type: "text" | "number" | "password";
  value: any;
  onChange: (value: any) => void;
  isRequired?: boolean;
  tooltip?: string;
  placeholder?: string;
}> = ({ label, type, value, onChange, isRequired, tooltip, placeholder }) => {
  const [localValue, setLocalValue] = useState(value || "");
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalValue(value);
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
    [onChange]
  );

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const inputType: InputType = type === "number" ? "number" : type;

  return (
    <InputWithLabel
      label={label}
      type={inputType}
      isRequired={isRequired}
      tooltip={tooltip}
      placeholder={placeholder}
      value={localValue}
      onChange={handleLocalChange}
      className="bg-transparent"
      showLabel={true}
    />
  );
};

export default function AddConnectionProfileDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  isEditing = false,
}: AddConnectionProfileDialogProps) {
  const { toast } = useToast();
  const testConnectionMutation = useTestConnection();
  const [isTesting, setIsTesting] = useState(false);

  const [formData, setFormData] = useState<ConnectionProfileFormData>(() => {
    if (initialData) {
      return {
        name: initialData.name || "",
        sourceType: initialData.sourceType || "SQL",
        databaseType: initialData.databaseType || "",
        host: initialData.host || "",
        port: initialData.port || "",
        databaseName: initialData.databaseName || "",
        username: initialData.username || "",
        password: initialData.password || "",
        connectionString: initialData.connectionString || "",
        historicDataEnabled: initialData.historicDataEnabled ?? false,
        historicDataQuery: initialData.historicDataQuery || "",
        historicalForecastEnabled:
          initialData.historicalForecastEnabled ?? false,
        approvedFutureDemandEnabled:
          initialData.approvedFutureDemandEnabled ?? false,
        futureForecastEnabled: initialData.futureForecastEnabled ?? false,
      };
    }
    return {
      name: "",
      sourceType: "SQL",
      databaseType: "",
      host: "",
      port: "",
      databaseName: "",
      username: "",
      password: "",
      connectionString: "",
      historicDataEnabled: false,
      historicDataQuery: "",
      historicalForecastEnabled: false,
      approvedFutureDemandEnabled: false,
      futureForecastEnabled: false,
    };
  });

  // Reset form when dialog opens/closes or initialData changes
  useEffect(() => {
    if (open) {
      if (initialData) {
        setFormData({
          name: initialData.name || "",
          sourceType: initialData.sourceType || "SQL",
          databaseType: initialData.databaseType || "",
          host: initialData.host || "",
          port: initialData.port || "",
          databaseName: initialData.databaseName || "",
          username: initialData.username || "",
          password: initialData.password || "",
          connectionString: initialData.connectionString || "",
          historicDataEnabled: initialData.historicDataEnabled ?? false,
          historicDataQuery: initialData.historicDataQuery || "",
          historicalForecastEnabled:
            initialData.historicalForecastEnabled ?? false,
          approvedFutureDemandEnabled:
            initialData.approvedFutureDemandEnabled ?? false,
          futureForecastEnabled: initialData.futureForecastEnabled ?? false,
        });
      } else {
        setFormData({
          name: "",
          sourceType: "SQL",
          databaseType: "",
          host: "",
          port: "",
          databaseName: "",
          username: "",
          password: "",
          connectionString: "",
          historicDataEnabled: false,
          historicDataQuery: "",
          historicalForecastEnabled: false,
          approvedFutureDemandEnabled: false,
          futureForecastEnabled: false,
        });
      }
    }
  }, [open, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  const handleFieldChange = (
    fieldId: keyof ConnectionProfileFormData,
    value: any
  ) => {
    setFormData((prev) => ({
      ...prev,
      [fieldId]: value,
    }));
  };

  const handleTestConnection = async () => {
    if (formData.sourceType !== "SQL") {
      toast({
        title: "Invalid source type",
        description:
          "Connection testing is only available for SQL connections.",
        variant: "destructive",
      });
      return;
    }

    // Validate required fields
    const requiredFields = [
      "databaseType",
      "host",
      "port",
      "databaseName",
      "username",
      "password",
    ];
    const missingFields = requiredFields.filter(
      (field) => !formData[field as keyof ConnectionProfileFormData]
    );

    if (missingFields.length > 0) {
      toast({
        title: "Required fields missing",
        description: `Please fill in all required fields: ${missingFields.join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    try {
      const response = await testConnectionMutation.mutateAsync({
        sourceType: formData.sourceType,
        databaseType: formData.databaseType,
        host: formData.host,
        port: formData.port,
        databaseName: formData.databaseName,
        username: formData.username,
        password: formData.password,
        connectionString: formData.connectionString,
      });

      if (response.data?.success) {
        toast({
          title: "Success",
          description: response.data.message || "Connection test successful",
        });
      } else {
        toast({
          title: "Connection test failed",
          description:
            response.data?.message || "Unable to connect to database",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Connection test failed",
        description: error?.message || "Unable to connect to database",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" className="max-h-[90vh] overflow-y-auto pb-0">
        <DialogHeader className="pb-4 border-b border-gray-200 dark:border-gray-700">
          <DialogTitle className="text-xl font-semibold">
            {isEditing ? "Edit Connection Profile" : "Add Connection Profile"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-8 py-2">
          {/* Profile Name */}
          <div className="space-y-5">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                Profile Configuration
              </h3>
            </div>
            <div className="space-y-4">
              <InputWithLabel
                label="Profile Name"
                type="text"
                isRequired
                tooltip="Enter a name for this connection profile"
                placeholder="Enter profile name"
                value={formData.name}
                onChange={(value) => handleFieldChange("name", value)}
                className="bg-transparent"
                showLabel={true}
              />
              <InputWithLabel
                label="Source Type"
                type="dropdown"
                isRequired
                tooltip="Select the type of data source"
                placeholder="Select source type"
                options={sourceTypeOptions}
                value={formData.sourceType}
                onChange={(value) => handleFieldChange("sourceType", value)}
                className="bg-transparent"
                showLabel={true}
              />
            </div>
          </div>

          {/* Database Configuration - Only show for SQL */}
          {formData.sourceType === "SQL" && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                  Database Configuration
                </h3>
              </div>
              <div className="space-y-4">
                <InputWithLabel
                  label="Database Type"
                  type="dropdown"
                  isRequired
                  tooltip="Select the database type"
                  placeholder="Select database type"
                  options={databaseTypeOptions}
                  value={formData.databaseType || ""}
                  onChange={(value) => handleFieldChange("databaseType", value)}
                  className="bg-transparent"
                  showLabel={true}
                />
                <DebouncedField
                  label="Host"
                  type="text"
                  isRequired
                  tooltip="Database server hostname or IP address"
                  placeholder="db.company.com"
                  value={formData.host}
                  onChange={(value) => handleFieldChange("host", value)}
                />
                <DebouncedField
                  label="Port"
                  type="number"
                  isRequired
                  tooltip="Database server port number"
                  placeholder="5432"
                  value={formData.port}
                  onChange={(value) => handleFieldChange("port", value)}
                />
                <DebouncedField
                  label="Database Name"
                  type="text"
                  isRequired
                  tooltip="Name of the database"
                  placeholder="sales_db"
                  value={formData.databaseName}
                  onChange={(value) => handleFieldChange("databaseName", value)}
                />
                <DebouncedField
                  label="Username"
                  type="text"
                  isRequired
                  tooltip="Database username"
                  placeholder="readonly_user"
                  value={formData.username}
                  onChange={(value) => handleFieldChange("username", value)}
                />
                <DebouncedField
                  label="Password"
                  type="password"
                  isRequired
                  tooltip="Database password"
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={(value) => handleFieldChange("password", value)}
                />
                <DebouncedField
                  label="Connection String (Optional)"
                  type="text"
                  tooltip="Full database connection string (optional)"
                  placeholder="postgresql://user:pass@host:5432/dbname"
                  value={formData.connectionString}
                  onChange={(value) =>
                    handleFieldChange("connectionString", value)
                  }
                />
              </div>
            </div>
          )}

          {/* Data Query Configuration - Only show for SQL */}
          {formData.sourceType === "SQL" && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                  Data Query Configuration
                </h3>
              </div>
              <div className="space-y-4">
                {/* Historic Data (Training) */}
                <div className="space-y-3">
                  <InputWithLabel
                    label="Historic Data (Training)"
                    type="toggle"
                    tooltip="Enable historic data collection for training"
                    value={formData.historicDataEnabled ?? false}
                    onChange={(value) =>
                      handleFieldChange("historicDataEnabled", value)
                    }
                    showLabel={true}
                  />
                  {formData.historicDataEnabled && (
                    <div className="ml-0">
                      <InputWithLabel
                        label="SQL Query"
                        type="textarea"
                        isRequired={formData.historicDataEnabled}
                        tooltip="SQL query to retrieve historic data"
                        placeholder="SELECT * FROM sales_history"
                        value={formData.historicDataQuery || ""}
                        onChange={(value) =>
                          handleFieldChange("historicDataQuery", value)
                        }
                        className="bg-transparent min-h-[100px]"
                        showLabel={true}
                      />
                    </div>
                  )}
                </div>

                {/* Historical Forecast */}
                <InputWithLabel
                  label="Historical Forecast"
                  type="toggle"
                  tooltip="Enable historical forecast data"
                  value={formData.historicalForecastEnabled ?? false}
                  onChange={(value) =>
                    handleFieldChange("historicalForecastEnabled", value)
                  }
                  showLabel={true}
                />

                {/* Approved Future Demand */}
                <InputWithLabel
                  label="Approved Future Demand"
                  type="toggle"
                  tooltip="Enable approved future demand data"
                  value={formData.approvedFutureDemandEnabled ?? false}
                  onChange={(value) =>
                    handleFieldChange("approvedFutureDemandEnabled", value)
                  }
                  showLabel={true}
                />

                {/* Future Forecast */}
                <InputWithLabel
                  label="Future Forecast"
                  type="toggle"
                  tooltip="Enable future forecast data"
                  value={formData.futureForecastEnabled ?? false}
                  onChange={(value) =>
                    handleFieldChange("futureForecastEnabled", value)
                  }
                  showLabel={true}
                />
              </div>
            </div>
          )}

          {/* Test Connection Button - Only show for SQL */}
          {formData.sourceType === "SQL" && (
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="w-full"
              >
                <Pencil className="h-4 w-4 mr-2" />
                {isTesting ? "Testing Connection..." : "Test Connection"}
              </Button>
            </div>
          )}

          <DialogFooter className="pt-4 border-t justify-end border-gray-200 dark:border-gray-700">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              className="min-w-[100px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-w-[140px] shadow-sm">
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
