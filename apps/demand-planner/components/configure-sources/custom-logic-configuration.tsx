"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2, ChevronUp, ChevronDown } from "lucide-react";
import {
  useCustomLogicConfig,
  useSaveCustomLogicConfig,
  CustomLogicTypeConfig,
} from "@/hooks/data-fetching/useCustomLogicConfig";
import { useToast } from "@/hooks/use-toast";
import { hasPermission } from "@/utils/rbac-utils";
import { useRBAC } from "@/contexts/rbac-context";

interface CustomLogicConfigurationProps {
  modelId: string;
  endpoint?: string;
  disabled?: boolean;
  description?: string;
}

export default function CustomLogicConfiguration({
  modelId,
  endpoint,
  disabled = false,
  description,
}: CustomLogicConfigurationProps) {
  const { roles } = useRBAC();
  const hasUpdateDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "update"
  );
  const hasCreateDemandSourcePermission = hasPermission(
    roles,
    "demand_source",
    "create"
  );
  const { toast } = useToast();
  const { data, isLoading, error } = useCustomLogicConfig(endpoint, {
    enabled: !!endpoint && !!modelId,
    
  });
  const saveMutation = useSaveCustomLogicConfig();

  const [configs, setConfigs] = useState<CustomLogicTypeConfig[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  // Initialize configs from API data
  useEffect(() => {
    if (data?.data) {
      setConfigs([...data.data]);
      setHasChanges(false);
    }
  }, [data]);

  const handleAlphaValueChange = (
    index: number,
    value: string | number
  ) => {
    if (disabled) return;

    const updated = [...configs];
    updated[index] = {
      ...updated[index],
      alpha_value: parseFloat(value as string) || 0,
    };
    setConfigs(updated);
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!endpoint || disabled || !hasChanges) return;

    // Validate all configs have valid alpha values
    const invalidConfig = configs.find(
      (config) => config.alpha_value < 0 || config.alpha_value > 1
    );

    if (invalidConfig) {
      toast({
        title: "Validation Error",
        description: "Alpha value must be between 0 and 1.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      await saveMutation.mutateAsync({
        endpoint,
        data: configs,
      });
      setHasChanges(false);
      toast({
        title: "Success",
        description: "Custom logic configuration saved successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to save configuration.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!endpoint) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
          Configuration endpoint not specified.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2">
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
        <p className="text-sm text-red-500 dark:text-red-400">
          Error loading configuration: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {description && (
        <p className="text-sm text-gray-600 dark:text-gray-400">
          {description}
        </p>
      )}

      <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
        {/* Header with Collapse */}
        <div className="bg-gray-50 dark:bg-gray-800/50 px-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4 text-gray-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-gray-500" />
              )}
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Type Configurations ({configs.length} types)
              </h4>
            </button>
            {!disabled && (hasUpdateDemandSourcePermission || hasCreateDemandSourcePermission) && (
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
                className="h-8"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {isExpanded && (
          <div className="bg-white dark:bg-gray-900">
          {configs.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No configurations found.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {configs.map((config, index) => (
                <div
                  key={config.id || index}
                  className="px-4 py-3 space-y-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        Item Type
                      </Label>
                      <div className="col-span-2 text-sm capitalize font-medium text-gray-700 dark:text-gray-300">
                     {config.item_type}
                     </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        Alpha Value
                      </Label>
                      <Input
                        type="number"
                        value={config.alpha_value}
                        onChange={(e) =>
                          handleAlphaValueChange(index, e.target.value)
                        }
                        min={0}
                        max={1}
                        step={0.01}
                        placeholder="0.0 - 1.0"
                        disabled={disabled}
                        className="bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          </div>
        )}
      </div>
    </div>
  );
}
