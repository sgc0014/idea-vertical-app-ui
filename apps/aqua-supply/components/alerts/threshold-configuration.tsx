"use client";
import React from "react";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/select";
import { X, Plus } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useAlert } from "@/contexts/alert-context";

// Define the structure based on the new manifest
interface Field {
  id: string;
  label: string;
  inputType: string;
  required?: boolean;
  minLimit?: number;
  maxLimit?: number;
  default?: any;
  query?: {
    dimensions?: string[];
    timeDimensions?: string[];
    order?: Record<string, string>;
  };
}

interface Section {
  id: string;
  title: string;
  subtitle?: string;
  fields: Field[];
}

interface Action {
  id: string;
  label: string;
  type: string;
  dynamic?: boolean;
  icon?: string;
}

interface Stage {
  id: string;
  label: string;
  description: string;
  icon?: string;
  type: string;
  fields: Field[];
  sections: Section[];
  actions: Action[];
}

interface StageThresholdConfig {
  title: string;
  icon: string;
  type: string;
  label: string;
  default: boolean;
  stages: Stage[];
}

// New manifest data structure
const stageThresholdConfig: StageThresholdConfig = {
  title: "Stage-Based Threshold Configuration",
  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/factory.svg",
  type: "toggle",
  label: "Override the source",
  default: true,
  stages: [
    {
      id: "grading_stage",
      label: "Grading Stage",
      description: "Count & Species Based Yield Loss Thresholds (%)",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
      type: "count_species",
      sections: [
        {
          id: "count_species_section",
          title: "Count {min_count}-{max_count}",
          subtitle: "{species_name}",
          fields: [
            {
              id: "yield_loss_threshold",
              label: "Yield Loss Threshold (%)",
              inputType: "number",
              default: 0,
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
            {
              id: "accepted_yield",
              label: "Acceptable Yield (%)",
              inputType: "number",
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
          ],
        },
      ],
      fields: [
        {
          id: "min_count",
          label: "Minimum Count",
          inputType: "number",
          required: true,
        },
        {
          id: "max_count",
          label: "Maximum Count",
          inputType: "number",
          required: true,
        },
        {
          id: "species_name",
          label: "Select Species",
          inputType: "dropdown",
          query: {},
          required: true,
        },
      ],
      actions: [
        {
          id: "add_count_species",
          label: "Add Count & Species",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
        },
      ],
    },
    {
      id: "soaking_stage",
      label: "Soaking Stage",
      description: "SKU-Based Time, Temperature & Yield Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
      type: "sku_time_temp_yield",
      sections: [
        {
          id: "soaking_thresholds",
          title: "SKU {sku}",
          fields: [
            {
              id: "min_time",
              label: "Min Time (min)",
              inputType: "number",
              required: true,
            },
            {
              id: "max_time",
              label: "Max Time (min)",
              inputType: "number",
              required: true,
            },
            {
              id: "min_temp",
              label: "Min Temp (°C)",
              inputType: "number",
              required: true,
            },
            {
              id: "max_temp",
              label: "Max Temp (°C)",
              inputType: "number",
              required: true,
            },
            {
              id: "yield_loss_threshold",
              label: "Yield Loss Threshold (%)",
              inputType: "number",
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
            {
              id: "accepted_yield",
              label: "Acceptable Yield (%)",
              inputType: "number",
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
          ],
        },
      ],
      fields: [
        {
          id: "soaking_sku",
          label: "Select SKU",
          inputType: "dropdown",
          query: {
            dimensions: ["ABNORMAL_YIELD.product_sku"],
            timeDimensions: [],
            order: { "ABNORMAL_YIELD.product_sku": "asc" },
          },
          required: true,
        },
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
        },
      ],
    },
    {
      id: "cooking_stage",
      label: "Cooking Stage",
      description: "SKU-Based Time & Temperature Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
      type: "sku_time_temp",
      sections: [
        {
          id: "cooking_thresholds",
          title: "SKU {sku}",
          fields: [
            {
              id: "min_time",
              label: "Min Time (min)",
              inputType: "number",
              required: true,
            },
            {
              id: "max_time",
              label: "Max Time (min)",
              inputType: "number",
              required: true,
            },
            {
              id: "min_temp",
              label: "Min Temp (°C)",
              inputType: "number",
              required: true,
            },
            {
              id: "max_temp",
              label: "Max Temp (°C)",
              inputType: "number",
              required: true,
            },
          ],
        },
      ],
      fields: [
        {
          id: "sku",
          label: "Select SKU",
          inputType: "dropdown",
          query: {
            dimensions: ["ABNORMAL_YIELD.product_sku"],
            timeDimensions: [],
            order: { "ABNORMAL_YIELD.product_sku": "asc" },
          },
          required: true,
        },
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
        },
      ],
    },
    {
      id: "packing_stage",
      label: "Packing Stage",
      description: "SKU-Based Yield Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
      type: "sku_yield",
      sections: [
        {
          id: "packing_thresholds",
          title: "SKU {sku}",
          fields: [
            {
              id: "yield_loss_threshold",
              label: "Yield Loss Threshold (%)",
              inputType: "number",
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
            {
              id: "accepted_yield",
              label: "Acceptable Yield (%)",
              inputType: "number",
              required: true,
              minLimit: 0,
              maxLimit: 100,
            },
          ],
        },
      ],
      fields: [
        {
          id: "sku",
          label: "Select SKU",
          inputType: "dropdown",
          query: {
            dimensions: ["ABNORMAL_YIELD.product_sku"],
            timeDimensions: [],
            order: { "ABNORMAL_YIELD.product_sku": "asc" },
          },
          required: true,
        },
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
        },
      ],
    },
  ],
};

// Mock data for dropdowns (in real app, this would come from API)
const mockSKUOptions = [
  "3-5/SSOP1/S2S2/3-5/120Min",
  "4-6/SSOP1/S2S2/4-6/90Min",
  "5-7/SSOP1/S2S2/5-7/60Min",
];
const mockSpeciesOptions = ["Vannamei", "Black Tiger", "Other"];

export default function ThresholdConfiguration() {
  const {
    alertSettings,
    updateGradingStage,
    updateCookingStage,
    updatePackingStage,
    updateSoakingStage,
  } = useAlert();

  // Toggle state for override the source
  const [isOverrideEnabled, setIsOverrideEnabled] = useState(
    stageThresholdConfig.default
  );

  // Dynamic state management for each stage
  const [stageData, setStageData] = useState<
    Record<string, Record<string, any>>
  >(() => {
    const initialData: Record<string, Record<string, any>> = {};
    stageThresholdConfig.stages.forEach((stage) => {
      initialData[stage.id] = {};
      // Initialize main fields
      stage.fields.forEach((field) => {
        initialData[stage.id][field.id] = field.default || "";
      });
    });
    return initialData;
  });

  // State for dynamic entries (e.g., multiple SKUs, count & species combinations)
  const [dynamicEntries, setDynamicEntries] = useState<Record<string, any[]>>(
    () => {
      const initialEntries: Record<string, any[]> = {};
      stageThresholdConfig.stages.forEach((stage) => {
        initialEntries[stage.id] = [];
      });
      return initialEntries;
    }
  );
  // Sync with alert context when alertSettings changes
  useEffect(() => {
    // Update dynamic entries from context data
    const newDynamicEntries: Record<string, any[]> = {};

    // Sync grading stage data
    if (alertSettings.stages.grading.length > 0) {
      newDynamicEntries["grading_stage"] = alertSettings.stages.grading.map(
        (stage) => ({
          grading_count: stage.grading_count,
          species_name: stage.species_name,
          yield_loss_threshold: stage.yield_loss_threshold,
          accepted_yield: stage.accepted_yield,
        })
      );
    }

    // Sync cooking stage data
    if (alertSettings.stages.cooking.length > 0) {
      newDynamicEntries["cooking_stage"] = alertSettings.stages.cooking.map(
        (stage) => ({
          cooking_sku: stage.cooking_sku,
          min_time: stage.min_time,
          max_time: stage.max_time,
          min_temp: stage.min_temp,
          max_temp: stage.max_temp,
        })
      );
    }

    // Sync packing stage data
    if (alertSettings.stages.packing.length > 0) {
      newDynamicEntries["packing_stage"] = alertSettings.stages.packing.map(
        (stage) => ({
          packing_sku: stage.packing_sku,
          yield_loss_threshold: stage.yield_loss_threshold,
          accepted_yield: stage.accepted_yield,
        })
      );
    }

    // Sync soaking stage data
    if (alertSettings.stages.soaking.length > 0) {
      newDynamicEntries["soaking_stage"] = alertSettings.stages.soaking.map(
        (stage) => ({
          soaking_sku: stage.soaking_sku,
          min_time: stage.min_time,
          max_time: stage.max_time,
          min_temp: stage.min_temp,
          max_temp: stage.max_temp,
          yield_loss_threshold: stage.yield_loss_threshold,
          accepted_yield: stage.accepted_yield,
        })
      );
    }
    if (Object.keys(newDynamicEntries).length > 0) {
      setDynamicEntries(newDynamicEntries);
    }
  }, [alertSettings]);

  const handleFieldChange = (stageId: string, fieldId: string, value: any) => {
    setStageData((prev) => ({
      ...prev,
      [stageId]: {
        ...prev[stageId],
        [fieldId]: value,
      },
    }));
  };
  console.log("dynamicEntries==>", dynamicEntries);

  const addDynamicEntry = (stageId: string) => {
    const stage = stageThresholdConfig.stages.find((s) => s.id === stageId);
    if (!stage) return;

    const newEntry: Record<string, any> = {};
    // Initialize section fields with defaults
    stage.sections.forEach((section) => {
      section.fields.forEach((field) => {
        newEntry[field.id] = field.default || "";
      });
    });
    setDynamicEntries((prev) => {
      const updatedEntries = {
        ...prev,
        [stageId]: !!prev[stageId] ? [...prev[stageId], newEntry] : [newEntry],
      };

      // Add to context based on stage type
      const index = !!prev[stageId] ? prev[stageId]?.length : 0;
      if (stageId === "grading_stage") {
        const gradingStage = {
          id: `grading_${index}`,
          grading_count:
            `${stageData?.[stageId]?.min_count}-${stageData?.[stageId]?.max_count}` ||
            "",
          species_name:
            stageData?.[stageId]?.species_name || newEntry.species_name || "",
          yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
          accepted_yield: Number(newEntry.accepted_yield) || 0,
          grading_yield_anomalies_recipients: { add: [], remove: [] },
          grading_quality_issues_recipients: { add: [], remove: [] },
          is_active: true,
        };

        updateGradingStage(gradingStage);
      } else if (stageId === "cooking_stage") {
        const cookingStage = {
          id: `cooking_${index}`,
          cooking_sku: newEntry.cooking_sku || "",
          min_time: Number(newEntry.min_time) || 0,
          max_time: Number(newEntry.max_time) || 0,
          min_temp: Number(newEntry.min_temp) || 0,
          max_temp: Number(newEntry.max_temp) || 0,
          cooking_process_delays_recipients: { add: [], remove: [] },
          cooking_quality_issues_recipients: { add: [], remove: [] },
          is_active: true,
        };
        updateCookingStage(cookingStage);
      } else if (stageId === "packing_stage") {
        const packingStage = {
          id: `packing_${index}`,
          packing_sku: newEntry.packing_sku || "",
          yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
          accepted_yield: Number(newEntry.accepted_yield) || 0,
          packing_yield_anomalies_recipients: { add: [], remove: [] },
          packing_quality_issues_recipients: { add: [], remove: [] },
          is_active: true,
        };
        updatePackingStage(packingStage);
      } else if (stageId === "soaking_stage") {
        console.log("update action==>", stageId, newEntry, stageData);

        const soakingStage = {
          id: `soaking_${index}`,
          soaking_sku: newEntry.soaking_sku || "",
          min_time: Number(newEntry.min_time) || 0,
          max_time: Number(newEntry.max_time) || 0,
          min_temp: Number(newEntry.min_temp) || 0,
          max_temp: Number(newEntry.max_temp) || 0,
          yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
          accepted_yield: Number(newEntry.accepted_yield) || 0,
          soaking_yield_anomalies_recipients: { add: [], remove: [] },
          soaking_process_delays_recipients: { add: [], remove: [] },
          soaking_quality_issues_recipients: { add: [], remove: [] },
          is_active: true,
        };
        updateSoakingStage(soakingStage);
      }

      return updatedEntries;
    });
  };

  const removeDynamicEntry = (stageId: string, index: number) => {
    setDynamicEntries((prev) => ({
      ...prev,
      [stageId]: prev[stageId].filter((_, i) => i !== index),
    }));
  };

  const updateDynamicEntry = (
    stageId: string,
    index: number,
    fieldId: string,
    value: any
  ) => {
    setDynamicEntries((prev) => {
      const updatedEntries = {
        ...prev,
        [stageId]: prev[stageId].map((entry, i) =>
          i === index ? { ...entry, [fieldId]: value } : entry
        ),
      };

      // Update context based on stage type
      const updatedEntry = updatedEntries[stageId][index];
      if (updatedEntry) {
        const newEntry = { ...updatedEntry, [fieldId]: value };
        if (stageId === "grading_stage") {
          const gradingStage = {
            id: `grading_${index}`,
            grading_count: newEntry.grading_count || "",
            species_name: newEntry.species_name || "",
            yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
            accepted_yield: Number(newEntry.accepted_yield) || 0,
            grading_yield_anomalies_recipients: { add: [], remove: [] },
            grading_quality_issues_recipients: { add: [], remove: [] },
            is_active: true,
          };
          updateGradingStage(gradingStage);
        } else if (stageId === "cooking_stage") {
          const cookingStage = {
            id: `cooking_${index}`,
            cooking_sku: newEntry.cooking_sku || "",
            min_time: Number(newEntry.min_time) || 0,
            max_time: Number(newEntry.max_time) || 0,
            min_temp: Number(newEntry.min_temp) || 0,
            max_temp: Number(newEntry.max_temp) || 0,
            cooking_process_delays_recipients: { add: [], remove: [] },
            cooking_quality_issues_recipients: { add: [], remove: [] },
            is_active: true,
          };
          updateCookingStage(cookingStage);
        } else if (stageId === "packing_stage") {
          const packingStage = {
            id: `packing_${index}`,
            packing_sku: newEntry.packing_sku || "",
            yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
            accepted_yield: Number(newEntry.accepted_yield) || 0,
            packing_yield_anomalies_recipients: { add: [], remove: [] },
            packing_quality_issues_recipients: { add: [], remove: [] },
            is_active: true,
          };
          updatePackingStage(packingStage);
        } else if (stageId === "soaking_stage") {
          const soakingStage = {
            id: `soaking_${index}`,
            soaking_sku: newEntry.soaking_sku || "",
            min_time: Number(newEntry.min_time) || 0,
            max_time: Number(newEntry.max_time) || 0,
            min_temp: Number(newEntry.min_temp) || 0,
            max_temp: Number(newEntry.max_temp) || 0,
            yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
            accepted_yield: Number(newEntry.accepted_yield) || 0,
            soaking_yield_anomalies_recipients: { add: [], remove: [] },
            soaking_process_delays_recipients: { add: [], remove: [] },
            soaking_quality_issues_recipients: { add: [], remove: [] },
            is_active: true,
          };
          updateSoakingStage(soakingStage);
        }
      }

      return updatedEntries;
    });
  };

  const renderField = (
    field: Field,
    value: any,
    onChange: (value: any) => void
  ) => {
    switch (field.inputType) {
      case "dropdown":
        const options = field.id.includes("sku")
          ? mockSKUOptions
          : mockSpeciesOptions;
        return (
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Select value={value} onValueChange={onChange}>
              <SelectTrigger>
                <SelectValue
                  placeholder={`Select ${field.label.toLowerCase()}`}
                />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      default:
        return (
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Input
              type={field.inputType}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              min={field.minLimit}
              max={field.maxLimit}
              placeholder={`Enter ${field.label.toLowerCase()}`}
            />
          </div>
        );
    }
  };

  const renderSection = (
    section: Section,
    stageId: string,
    isDynamic = false,
    dynamicIndex?: number
  ) => {
    const getValue = (fieldId: string) => {
      if (isDynamic && dynamicIndex !== undefined) {
        return dynamicEntries[stageId][dynamicIndex]?.[fieldId] || "";
      }
      return stageData[stageId]?.[fieldId] || "";
    };

    const handleChange = (fieldId: string, value: any) => {
      if (isDynamic && dynamicIndex !== undefined) {
        updateDynamicEntry(stageId, dynamicIndex, fieldId, value);
      } else {
        handleFieldChange(stageId, fieldId, value);
      }
    };

    // Replace placeholders in title and subtitle
    let title = section.title;
    let subtitle = section.subtitle;

    if (isDynamic && dynamicIndex !== undefined) {
      const entry = dynamicEntries[stageId][dynamicIndex];
      console.log("entry==>", entry);
      title = title.replace("{sku}", entry.sku || "SKU");
      subtitle = subtitle?.replace(
        "{species_name}",
        entry.species_name || "Species"
      );

      title = title.replace(
        "{min_count}",
        stageData[stageId]?.min_count || "min"
      );
      title = title.replace(
        "{max_count}",
        stageData[stageId]?.max_count || "max"
      );
    } else {
      title = title.replace("{sku}", stageData[stageId]?.sku || "SKU");
      title = title.replace(
        "{min_count}",
        stageData[stageId]?.min_count || "min"
      );
      title = title.replace(
        "{max_count}",
        stageData[stageId]?.max_count || "max"
      );
      subtitle = subtitle?.replace(
        "{species_name}",
        stageData[stageId]?.species_name || "Species"
      );
    }

    return (
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
        <div className="mb-4">
          <h4 className="text-sm font-medium text-text">{title}</h4>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {section.fields.map((field) => (
            <div key={field.id} className="col-span-1">
              {renderField(field, getValue(field.id), (value) =>
                handleChange(field.id, value)
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStage = (stage: Stage) => (
    <div
      key={stage.id}
      className="bg-background-second rounded-lg border border-border p-6 mb-6"
    >
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-text mb-2">{stage.label}</h3>
        <p className="text-sm text-muted-foreground">{stage.description}</p>
      </div>

      {/* Main form fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {stage.fields.map((field) => (
          <div key={field.id} className="col-span-1">
            {renderField(
              field,
              stageData[stage.id]?.[field.id] || "",
              (value) => handleFieldChange(stage.id, field.id, value)
            )}
          </div>
        ))}
      </div>

      {/* Dynamic entries */}
      {dynamicEntries &&
        dynamicEntries[stage.id] &&
        dynamicEntries[stage.id].length > 0 && (
          <div className="space-y-4 mb-6">
            <h4 className="text-sm font-medium text-text">Added Entries</h4>
            {dynamicEntries[stage.id].map((entry, index) => (
              <div key={index} className="relative">
                {stage.sections.map((section) => (
                  <div key={section.id}>
                    {renderSection(section, stage.id, true, index)}
                  </div>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeDynamicEntry(stage.id, index)}
                  className="absolute top-2 right-2 h-6 w-6 p-0 text-red-500 hover:text-red-700"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}

      {/* Action buttons */}
      <div className="flex gap-2">
        {stage.actions.map((action) => (
          <Button
            key={action.id}
            onClick={() => addDynamicEntry(stage.id)}
            className="bg-primary hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 py-8">
      {/* Toggle Configuration */}
      <div className="flex items-center justify-between p-4 bg-background-second rounded-lg border border-border">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏭</span>
          <div>
            <h2 className="text-xl font-bold text-text">
              {stageThresholdConfig.title}
            </h2>
            <p className="text-sm text-muted-foreground">
              {stageThresholdConfig.label}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={isOverrideEnabled}
            onCheckedChange={setIsOverrideEnabled}
          />
          <span className="text-sm font-medium">
            {isOverrideEnabled ? "Enabled" : "Disabled"}
          </span>
        </div>
      </div>

      {/* Stages */}
      {isOverrideEnabled && stageThresholdConfig.stages.map(renderStage)}
    </div>
  );
}
