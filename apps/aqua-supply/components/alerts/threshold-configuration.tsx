'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Badge } from '@/components/ui/badge';
import { X, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

// Define the structure based on the manifest
interface Field {
  id: string;
  label: string;
  inputType: string;
  required?: boolean;
  minLimit?: number;
  maxLimit?: number;
  minInput?: {
    id: string;
    label: string;
    inputType: string;
  };
  maxInput?: {
    id: string;
    label: string;
    inputType: string;
  };
  query?: {
    dimensions?: string[];
    timeDimensions?: string[];
    order?: Record<string, string>;
  };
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
  actions: Action[];
}

interface StageThresholdConfig {
  title: string;
  icon: string;
  stages: Stage[];
}

// Manifest data structure
const stageThresholdConfig: StageThresholdConfig = {
  title: "Stage-Based Threshold Configuration",
  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
  stages: [
    {
      id: "grading_stage",
      label: "Grading Stage",
      description: "Count & Species Based Yield Loss Thresholds (%)",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
      type: "count_species",
      fields: [
        {
          id: "count_number",
          label: "Enter Count Number",
          inputType: "number",
          required: true,
          minLimit: 1,
          maxLimit: 200
        },
        {
          id: "species",
          label: "Species",
          inputType: "dropdown",
          query: {},
          required: true
        },
        {
          id: "yield_loss_threshold",
          label: "Yield Loss Threshold (%)",
          inputType: "range",
          minInput: {
            id: "yield_loss_min",
            label: "Min (%)",
            inputType: "number"
          },
          maxInput: {
            id: "yield_loss_max",
            label: "Max (%)",
            inputType: "number"
          },
          required: true
        },
        {
          id: "acceptable_yield",
          label: "Acceptable Yield (%)",
          inputType: "number",
          required: true,
          minLimit: 0,
          maxLimit: 100
        }
      ],
      actions: [
        {
          id: "add_count_species",
          label: "Add Count & Species",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg"
        }
      ]
    },
    {
      id: "soaking_stage",
      label: "Soaking Stage",
      description: "SKU-Based Time, Temperature & Yield Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
      type: "sku_time_temp_yield",
      fields: [
        {
          id: "sku",
          label: "SKU",
          inputType: "dropdown",
          query: {
            dimensions: [
              "ABNORMAL_YIELD.product_sku"
            ],
            timeDimensions: [],
            order: {
              "ABNORMAL_YIELD.product_sku": "asc"
            }
          },
          required: true
        },
        {
          id: "min_time",
          label: "Min Time (min)",
          inputType: "number",
          required: true
        },
        {
          id: "max_time",
          label: "Max Time (min)",
          inputType: "number",
          required: true
        },
        {
          id: "min_temp",
          label: "Min Temp (°C)",
          inputType: "number",
          required: true
        },
        {
          id: "max_temp",
          label: "Max Temp (°C)",
          inputType: "number",
          required: true
        },
        {
          id: "yield_loss_threshold",
          label: "Yield Loss Threshold (%)",
          inputType: "number",
          required: true
        },
        {
          id: "acceptable_yield",
          label: "Acceptable Yield (%)",
          inputType: "number",
          required: true
        }
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg"
        }
      ]
    },
    {
      id: "cooking_stage",
      label: "Cooking Stage",
      description: "SKU-Based Time & Temperature Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
      type: "sku_time_temp",
      fields: [
        {
          id: "sku",
          label: "SKU",
          inputType: "dropdown",
          query: {
            dimensions: [
              "ABNORMAL_YIELD.product_sku"
            ],
            timeDimensions: [],
            order: {
              "ABNORMAL_YIELD.product_sku": "asc"
            }
          },
          required: true
        },
        {
          id: "min_time",
          label: "Min Time (min)",
          inputType: "number",
          required: true
        },
        {
          id: "max_time",
          label: "Max Time (min)",
          inputType: "number",
          required: true
        },
        {
          id: "min_temp",
          label: "Min Temp (°C)",
          inputType: "number",
          required: true
        },
        {
          id: "max_temp",
          label: "Max Temp (°C)",
          inputType: "number",
          required: true
        }
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg"
        }
      ]
    },
    {
      id: "packing_stage",
      label: "Packing Stage",
      description: "SKU-Based Yield Thresholds",
      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg",
      type: "sku_yield",
      fields: [
        {
          id: "sku",
          label: "SKU",
          inputType: "dropdown",
          query: {
            dimensions: [
              "ABNORMAL_YIELD.product_sku"
            ],
            timeDimensions: [],
            order: {
              "ABNORMAL_YIELD.product_sku": "asc"
            }
          },
          required: true
        },
        {
          id: "yield_loss_threshold",
          label: "Yield Loss Threshold (%)",
          inputType: "number",
          required: true
        },
        {
          id: "acceptable_yield",
          label: "Acceptable Yield (%)",
          inputType: "number",
          required: true
        }
      ],
      actions: [
        {
          id: "add_sku",
          label: "Add SKU",
          type: "button",
          dynamic: true,
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/mcp-tools-icons/gmail.svg"
        }
      ]
    }
  ]
};

// Mock data for dropdowns (in real app, this would come from API)
const mockSKUOptions = ["3-5/SSOP1/S2S2/3-5/120Min", "4-6/SSOP1/S2S2/4-6/90Min", "5-7/SSOP1/S2S2/5-7/60Min"];
const mockSpeciesOptions = ["Vannamei", "Black Tiger", "Other"];

export default function ThresholdConfiguration() {
  // Dynamic state management for each stage
  const [stageData, setStageData] = useState<Record<string, Record<string, any>>>(() => {
    const initialData: Record<string, Record<string, any>> = {};
    stageThresholdConfig.stages.forEach(stage => {
      initialData[stage.id] = {};
      stage.fields.forEach(field => {
        if (field.inputType === 'range') {
          initialData[stage.id][field.minInput!.id] = '';
          initialData[stage.id][field.maxInput!.id] = '';
        } else {
          initialData[stage.id][field.id] = '';
        }
      });
    });
    return initialData;
  });

  // State for dynamic entries (e.g., multiple SKUs, count & species combinations)
  const [dynamicEntries, setDynamicEntries] = useState<Record<string, any[]>>(() => {
    const initialEntries: Record<string, any[]> = {};
    stageThresholdConfig.stages.forEach(stage => {
      initialEntries[stage.id] = [];
    });
    return initialEntries;
  });

  const handleFieldChange = (stageId: string, fieldId: string, value: any) => {
    setStageData(prev => ({
      ...prev,
      [stageId]: {
        ...prev[stageId],
        [fieldId]: value
      }
    }));
  };

  const handleRangeChange = (stageId: string, fieldId: string, minMax: 'min' | 'max', value: any) => {
    const field = stageThresholdConfig.stages.find(s => s.id === stageId)?.fields.find(f => f.id === fieldId);
    if (!field || !field.minInput || !field.maxInput) return;

    const targetFieldId = minMax === 'min' ? field.minInput.id : field.maxInput.id;
    setStageData(prev => ({
      ...prev,
      [stageId]: {
        ...prev[stageId],
        [targetFieldId]: value
      }
    }));
  };

  const addDynamicEntry = (stageId: string) => {
    const stage = stageThresholdConfig.stages.find(s => s.id === stageId);
    if (!stage) return;

    const newEntry: Record<string, any> = {};
    stage.fields.forEach(field => {
      if (field.inputType === 'range') {
        newEntry[field.minInput!.id] = '';
        newEntry[field.maxInput!.id] = '';
      } else {
        newEntry[field.id] = '';
      }
    });

    setDynamicEntries(prev => ({
      ...prev,
      [stageId]: [...prev[stageId], newEntry]
    }));
  };

  const removeDynamicEntry = (stageId: string, index: number) => {
    setDynamicEntries(prev => ({
      ...prev,
      [stageId]: prev[stageId].filter((_, i) => i !== index)
    }));
  };

  const updateDynamicEntry = (stageId: string, index: number, fieldId: string, value: any) => {
    setDynamicEntries(prev => ({
      ...prev,
      [stageId]: prev[stageId].map((entry, i) => 
        i === index ? { ...entry, [fieldId]: value } : entry
      )
    }));
  };

  const updateDynamicRangeEntry = (stageId: string, index: number, fieldId: string, minMax: 'min' | 'max', value: any) => {
    const stage = stageThresholdConfig.stages.find(s => s.id === stageId);
    if (!stage) return;

    const field = stage.fields.find(f => f.id === fieldId);
    if (!field || !field.minInput || !field.maxInput) return;

    const targetFieldId = minMax === 'min' ? field.minInput.id : field.maxInput.id;
    setDynamicEntries(prev => ({
      ...prev,
      [stageId]: prev[stageId].map((entry, i) => 
        i === index ? { ...entry, [targetFieldId]: value } : entry
      )
    }));
  };

  const renderField = (stageId: string, field: Field, isDynamic = false, dynamicIndex?: number) => {
    const getValue = (fieldId: string) => {
      if (isDynamic && dynamicIndex !== undefined) {
        return dynamicEntries[stageId][dynamicIndex]?.[fieldId] || '';
      }
      return stageData[stageId]?.[fieldId] || '';
    };

    const handleChange = (value: any) => {
      if (isDynamic && dynamicIndex !== undefined) {
        updateDynamicEntry(stageId, dynamicIndex, field.id, value);
      } else {
        handleFieldChange(stageId, field.id, value);
      }
    };

    const handleRangeChangeWrapper = (minMax: 'min' | 'max', value: any) => {
      if (isDynamic && dynamicIndex !== undefined) {
        updateDynamicRangeEntry(stageId, dynamicIndex, field.id, minMax, value);
      } else {
        handleRangeChange(stageId, field.id, minMax, value);
      }
    };

    switch (field.inputType) {
      case 'dropdown':
        const options = field.id === 'sku' ? mockSKUOptions : mockSpeciesOptions;
        return (
          <div className="space-y-2">
            <Label className="text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Select value={getValue(field.id)} onValueChange={handleChange}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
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

      case 'range':
        return (
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">{field.minInput!.label}</Label>
                <Input
                  type="number"
                  value={getValue(field.minInput!.id)}
                  onChange={(e) => handleRangeChangeWrapper('min', e.target.value)}
                  placeholder="Min"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">{field.maxInput!.label}</Label>
                <Input
                  type="number"
                  value={getValue(field.maxInput!.id)}
                  onChange={(e) => handleRangeChangeWrapper('max', e.target.value)}
                  placeholder="Max"
                />
              </div>
            </div>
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
              value={getValue(field.id)}
              onChange={(e) => handleChange(e.target.value)}
              min={field.minLimit}
              max={field.maxLimit}
              placeholder={`Enter ${field.label.toLowerCase()}`}
            />
          </div>
        );
    }
  };

  const renderStage = (stage: Stage) => (
    <div key={stage.id} className="bg-background-second rounded-lg border border-border p-6 mb-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-text mb-2">{stage.label}</h3>
        <p className="text-sm text-muted-foreground">{stage.description}</p>
      </div>

      {/* Main form fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {stage.fields.map((field) => (
          <div key={field.id} className="col-span-1">
            {renderField(stage.id, field)}
          </div>
        ))}
      </div>

      {/* Dynamic entries */}
      {dynamicEntries[stage.id].length > 0 && (
        <div className="space-y-4 mb-6">
          <h4 className="text-sm font-medium text-text">Added Entries</h4>
          {dynamicEntries[stage.id].map((entry, index) => (
            <div key={index} className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm font-medium text-text">Entry {index + 1}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeDynamicEntry(stage.id, index)}
                  className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {stage.fields.map((field) => (
                  <div key={field.id} className="col-span-1">
                    {renderField(stage.id, field, true, index)}
                  </div>
                ))}
              </div>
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
      <div className="flex items-center gap-2 mb-6">
        <span className="text-2xl">📊</span>
        <h2 className="text-xl font-bold text-text">{stageThresholdConfig.title}</h2>
      </div>
      
      {stageThresholdConfig.stages.map(renderStage)}
    </div>
  );
}
