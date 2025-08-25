"use client";
import React from "react";

import { useState, useEffect, useCallback, useMemo } from "react";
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

// Validation functions
const validateField = (field: Field, value: any): { isValid: boolean; error?: string } => {
  if (field.required && (!value || value === "")) {
    return { isValid: false, error: `${field.label} is required` };
  }

  if (field.inputType === "number" && value !== "" && value !== null && value !== undefined) {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return { isValid: false, error: `${field.label} must be a valid number` };
    }
    
    if (field.minLimit !== undefined && numValue < field.minLimit) {
      return { isValid: false, error: `${field.label} must be at least ${field.minLimit}` };
    }
    
    if (field.maxLimit !== undefined && numValue > field.maxLimit) {
      return { isValid: false, error: `${field.label} must be at most ${field.maxLimit}` };
    }
  }

  return { isValid: true };
};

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
          id: "cooking_sku",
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
          id: "packing_sku",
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

  // Validation state
  const [validationErrors, setValidationErrors] = useState<Record<string, Record<string, string>>>({});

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
console.log("dynamicEntries==>", dynamicEntries,alertSettings);
  // Memoized mapping functions to prevent unnecessary re-renders
  const mapContextToComponent = useCallback((contextData: any, stageId: string) => {
    switch (stageId) {
      case "grading_stage":
        return contextData.map((stage: any) => ({
          yield_loss_threshold: stage.yield_loss_threshold || 0,
          accepted_yield: stage.accepted_yield || 0,
          species_name: stage.species_name || ""          
        }));
      case "cooking_stage":
        return contextData.map((stage: any) => ({
          cooking_sku: stage.cooking_sku || "",
          min_time: stage.min_time || 0,
          max_time: stage.max_time || 0,
          min_temp: stage.min_temp || 0,
          max_temp: stage.max_temp || 0,
        }));
      case "packing_stage":
        return contextData.map((stage: any) => ({
          packing_sku: stage.packing_sku || "",
          yield_loss_threshold: stage.yield_loss_threshold || 0,
          accepted_yield: stage.accepted_yield || 0,
        }));
      case "soaking_stage":
        return contextData.map((stage: any) => ({
          soaking_sku: stage.soaking_sku || "",
          min_time: stage.min_time || 0,
          max_time: stage.max_time || 0,
          min_temp: stage.min_temp || 0,
          max_temp: stage.max_temp || 0,
          yield_loss_threshold: stage.yield_loss_threshold || 0,
          accepted_yield: stage.accepted_yield || 0,
        }));
      default:
        return [];
    }
  }, []);

  // Sync with alert context when alertSettings changes
  useEffect(() => {
    try {
      // Update dynamic entries from context data
      const newDynamicEntries: Record<string, any[]> = {};

      // Sync grading stage data
      if (alertSettings?.stages?.grading?.length > 0) {
        newDynamicEntries["grading_stage"] = mapContextToComponent(alertSettings.stages.grading, "grading_stage");
      }

      // Sync cooking stage data
      if (alertSettings?.stages?.cooking?.length > 0) {
        newDynamicEntries["cooking_stage"] = mapContextToComponent(alertSettings.stages.cooking, "cooking_stage");
      }

      // Sync packing stage data
      if (alertSettings?.stages?.packing?.length > 0) {
        newDynamicEntries["packing_stage"] = mapContextToComponent(alertSettings.stages.packing, "packing_stage");
      }

      // Sync soaking stage data
      if (alertSettings?.stages?.soaking?.length > 0) {
        newDynamicEntries["soaking_stage"] = mapContextToComponent(alertSettings.stages.soaking, "soaking_stage");
      }

      if (Object.keys(newDynamicEntries).length > 0) {
        setDynamicEntries(prev => ({
          ...prev,
          ...newDynamicEntries
        }));
      }
    } catch (error) {
      console.error("Error syncing alert settings:", error);
    }
  }, [alertSettings, mapContextToComponent]);

  const handleFieldChange = useCallback((stageId: string, fieldId: string, value: any) => {
    // Validate the field
    const stage = stageThresholdConfig.stages.find(s => s.id === stageId);
    const field = stage?.fields.find(f => f.id === fieldId);
    
    if (field) {
      const validation = validateField(field, value);
      setValidationErrors(prev => ({
        ...prev,
        [stageId]: {
          ...prev[stageId],
          [fieldId]: validation.isValid ? "" : validation.error || ""
        }
      }));
    }

    setStageData((prev) => ({
      ...prev,
      [stageId]: {
        ...prev[stageId],
        [fieldId]: value,
      },
    }));
  }, []);

  const validateEntry = useCallback((entry: Record<string, any>, stageId: string): boolean => {
    const stage = stageThresholdConfig.stages.find(s => s.id === stageId);
    if (!stage) return false;

    let isValid = true;
    const errors: Record<string, string> = {};

    // Validate section fields
    stage.sections.forEach(section => {
      section.fields.forEach(field => {
        const validation = validateField(field, entry[field.id]);
        if (!validation.isValid) {
          isValid = false;
          errors[field.id] = validation.error || "";
        }
      });
    });

    // Validate main fields if they're required for this entry
    if (stageId === "grading_stage") {
      const minCount = stageData[stageId]?.min_count;
      const maxCount = stageData[stageId]?.max_count;
      const speciesName = stageData[stageId]?.species_name;

      if (!minCount || !maxCount || !speciesName) {
        isValid = false;
        errors["main_fields"] = "Please fill in all required main fields (Min Count, Max Count, Species)";
      }

      if (minCount && maxCount && Number(minCount) >= Number(maxCount)) {
        isValid = false;
        errors["count_range"] = "Minimum count must be less than maximum count";
      }
    }

    setValidationErrors(prev => ({
      ...prev,
      [stageId]: {
        ...prev[stageId],
        ...errors
      }
    }));

    return isValid;
  }, [stageData]);
  const addDynamicEntry = useCallback((stageId: string) => {
    const stage = stageThresholdConfig.stages.find((s) => s.id === stageId);
    if (!stage) return;

    // Validate main fields before adding entry
    // if (!validateEntry({}, stageId)) {
    //   console.log("validationErrors==>", validationErrors);
    //   return;
    // }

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
        [stageId]: prev[stageId] ? [...prev[stageId], newEntry] : [newEntry],
      };

      // Add to context based on stage type
      const index = prev[stageId] ? prev[stageId].length : 0;
      
      try {
        if (stageId === "grading_stage") {
          const gradingStage = {
            id: `grading_${index}`,
            grading_count: `${stageData[stageId]?.min_count}-${stageData[stageId]?.max_count}` || "",
            species_name: stageData[stageId]?.species_name || "",
            yield_loss_threshold: Number(newEntry.yield_loss_threshold) || 0,
            accepted_yield: Number(newEntry.accepted_yield) || 0,
            grading_yield_anomalies_recipients: { add: [], remove: [] },
            grading_quality_issues_recipients: { add: [], remove: [] },
            is_active: true,
          };
          console.log("gradingStage==>", gradingStage);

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
      } catch (error) {
        console.error("Error adding dynamic entry:", error);
      }

      return updatedEntries;
    });
  }, [stageData, validateEntry, updateGradingStage, updateCookingStage, updatePackingStage, updateSoakingStage]);

  const removeDynamicEntry = useCallback((stageId: string, index: number) => {
    setDynamicEntries((prev) => {
      const updatedEntries = {
        ...prev,
        [stageId]: prev[stageId].filter((_, i) => i !== index),
      };

      // Clear validation errors for the removed entry
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        if (newErrors[stageId]) {
          const filteredErrors: Record<string, string> = {};
          Object.keys(newErrors[stageId]).forEach(key => {
            if (!key.startsWith(`${index}_`)) {
              filteredErrors[key] = newErrors[stageId][key];
            }
          });
          newErrors[stageId] = filteredErrors;
        }
        return newErrors;
      });

      return updatedEntries;
    });
  }, []);

  const updateDynamicEntry = useCallback((
    stageId: string,
    index: number,
    fieldId: string,
    value: any
  ) => {
    // Validate the field
    const stage = stageThresholdConfig.stages.find(s => s.id === stageId);
    const sectionField = stage?.sections.find(s => s.fields.some(f => f.id === fieldId))?.fields.find(f => f.id === fieldId);
    
    if (sectionField) {
      const validation = validateField(sectionField, value);
      setValidationErrors(prev => ({
        ...prev,
        [stageId]: {
          ...prev[stageId],
          [`${index}_${fieldId}`]: validation.isValid ? "" : validation.error || ""
        }
      }));
    }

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
        try {
          if (stageId === "grading_stage") {
            const gradingStage = {
              id: `grading_${index}`,
              grading_count: `${stageData[stageId]?.min_count}-${stageData[stageId]?.max_count}` || "",
              species_name: stageData[stageId]?.species_name || "",
              yield_loss_threshold: Number(updatedEntry.yield_loss_threshold) || 0,
              accepted_yield: Number(updatedEntry.accepted_yield) || 0,
              grading_yield_anomalies_recipients: { add: [], remove: [] },
              grading_quality_issues_recipients: { add: [], remove: [] },
              is_active: true,
            };
            updateGradingStage(gradingStage);
          } else if (stageId === "cooking_stage") {
            const cookingStage = {
              id: `cooking_${index}`,
              cooking_sku: updatedEntry.cooking_sku || "",
              min_time: Number(updatedEntry.min_time) || 0,
              max_time: Number(updatedEntry.max_time) || 0,
              min_temp: Number(updatedEntry.min_temp) || 0,
              max_temp: Number(updatedEntry.max_temp) || 0,
              cooking_process_delays_recipients: { add: [], remove: [] },
              cooking_quality_issues_recipients: { add: [], remove: [] },
              is_active: true,
            };
            updateCookingStage(cookingStage);
          } else if (stageId === "packing_stage") {
            const packingStage = {
              id: `packing_${index}`,
              packing_sku: updatedEntry.packing_sku || "",
              yield_loss_threshold: Number(updatedEntry.yield_loss_threshold) || 0,
              accepted_yield: Number(updatedEntry.accepted_yield) || 0,
              packing_yield_anomalies_recipients: { add: [], remove: [] },
              packing_quality_issues_recipients: { add: [], remove: [] },
              is_active: true,
            };
            updatePackingStage(packingStage);
          } else if (stageId === "soaking_stage") {
            const soakingStage = {
              id: `soaking_${index}`,
              soaking_sku: updatedEntry.soaking_sku || "",
              min_time: Number(updatedEntry.min_time) || 0,
              max_time: Number(updatedEntry.max_time) || 0,
              min_temp: Number(updatedEntry.min_temp) || 0,
              max_temp: Number(updatedEntry.max_temp) || 0,
              yield_loss_threshold: Number(updatedEntry.yield_loss_threshold) || 0,
              accepted_yield: Number(updatedEntry.accepted_yield) || 0,
              soaking_yield_anomalies_recipients: { add: [], remove: [] },
              soaking_process_delays_recipients: { add: [], remove: [] },
              soaking_quality_issues_recipients: { add: [], remove: [] },
              is_active: true,
            };
            updateSoakingStage(soakingStage);
          }
        } catch (error) {
          console.error("Error updating dynamic entry:", error);
        }
      }

      return updatedEntries;
    });
  }, [stageData, updateGradingStage, updateCookingStage, updatePackingStage, updateSoakingStage]);

  const renderField = useCallback((
    field: Field,
    value: any,
    onChange: (value: any) => void,
    error?: string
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
              <SelectTrigger className={error ? "border-red-500" : ""}>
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
            {error && <p className="text-sm text-red-500">{error}</p>}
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
              className={error ? "border-red-500" : ""}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>
        );
    }
  }, []);

  const renderSection = useCallback((
    section: Section,
    stageId: string,
    isDynamic = false,
    dynamicIndex?: number
  ) => {
    const getValue = (fieldId: string) => {
      if (isDynamic && dynamicIndex !== undefined) {
        return dynamicEntries[stageId]?.[dynamicIndex]?.[fieldId] || "";
      }
      return stageData[stageId]?.[fieldId] || "";
    };

    const getError = (fieldId: string) => {
      if (isDynamic && dynamicIndex !== undefined) {
        return validationErrors[stageId]?.[`${dynamicIndex}_${fieldId}`] || "";
      }
      return validationErrors[stageId]?.[fieldId] || "";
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
      const entry = dynamicEntries[stageId]?.[dynamicIndex];
      if (entry) {
        title = title.replace("{sku}", entry.sku || entry.cooking_sku || entry.packing_sku || entry.soaking_sku || "SKU");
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
      }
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
                handleChange(field.id, value), getError(field.id)
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }, [dynamicEntries, stageData, validationErrors, updateDynamicEntry, handleFieldChange, renderField]);

  const renderStage = useCallback((stage: Stage) => (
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
              (value) => handleFieldChange(stage.id, field.id, value),
              validationErrors[stage.id]?.[field.id]
            )}
          </div>
        ))}
      </div>

      {/* Validation errors for main fields */}
      {validationErrors[stage.id]?.main_fields && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{validationErrors[stage.id].main_fields}</p>
        </div>
      )}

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
            disabled={!isOverrideEnabled}
          >
            <Plus className="h-4 w-4 mr-2" />
            {action.label}
          </Button>
        ))}
      </div>
      
      {/* Show message when disabled */}
      {!isOverrideEnabled && (
        <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-md">
          <p className="text-sm text-gray-600">
            Enable the toggle above to configure threshold settings for this stage.
          </p>
        </div>
      )}
    </div>
  ), [stageData, validationErrors, dynamicEntries, renderField, handleFieldChange, renderSection, removeDynamicEntry, addDynamicEntry, isOverrideEnabled]);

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
