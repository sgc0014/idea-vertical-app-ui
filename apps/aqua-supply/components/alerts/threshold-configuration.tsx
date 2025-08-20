import { useState } from "react";
import InputWithLabel, { InputType } from "@workspace/ui/components/input-with-label";

const stageThresholdConfig = {
  "stageThresholdConfig": {
    "id": "stage_threshold_config",
    "label": "Stage-Based Threshold Configuration",
    "stages": [
      {
        "id": "grading_stage",
        "label": "Grading Stage",
        "description": "Count & Species Based Yield Loss Thresholds (%)",
        "type": "count_species",
        "fields": [
          {
            "id": "count_number",
            "label": "Enter Count Number",
            "inputType": "number",
            "required": true,
            "minLimit": 1,
            "maxLimit": 200
          },
          {
            "id": "species",
            "label": "Species",
            "inputType": "dropdown",
            "options": ["Vannamei", "Black Tiger", "Other"],
            "required": true
          },
          {
            "id": "yield_loss_threshold",
            "label": "Yield Loss Threshold (%)",
            "inputType": "range",
            "minInput": {
              "id": "yield_loss_min",
              "label": "Min (%)",
              "inputType": "number"
            },
            "maxInput": {
              "id": "yield_loss_max",
              "label": "Max (%)",
              "inputType": "number"
            },
            "required": true
          },
          {
            "id": "acceptable_yield",
            "label": "Acceptable Yield (%)",
            "inputType": "number",
            "required": true,
            "minLimit": 0,
            "maxLimit": 100
          }
        ],
        "actions": [
          {
            "id": "add_count_species",
            "label": "Add Count & Species",
            "type": "button",
            "dynamic": true
          }
        ]
      },
      {
        "id": "soaking_stage",
        "label": "Soaking Stage",
        "description": "SKU-Based Time, Temperature & Yield Thresholds",
        "type": "sku_time_temp_yield",
        "fields": [
          {
            "id": "sku",
            "label": "SKU",
            "inputType": "dropdown",
            "options": ["3-5/SSOP1/S2S2/3-5/120Min", "Other SKU"],
            "required": true
          },
          {
            "id": "min_time",
            "label": "Min Time (min)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "max_time",
            "label": "Max Time (min)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "min_temp",
            "label": "Min Temp (°C)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "max_temp",
            "label": "Max Temp (°C)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "yield_loss_threshold",
            "label": "Yield Loss Threshold (%)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "acceptable_yield",
            "label": "Acceptable Yield (%)",
            "inputType": "number",
            "required": true
          }
        ],
        "actions": [
          {
            "id": "add_sku",
            "label": "Add SKU",
            "type": "button",
            "dynamic": true
          }
        ]
      },
      {
        "id": "cooking_stage",
        "label": "Cooking Stage",
        "description": "SKU-Based Time & Temperature Thresholds",
        "type": "sku_time_temp",
        "fields": [
          {
            "id": "sku",
            "label": "SKU",
            "inputType": "dropdown",
            "options": ["3-5/SSOP1/S2S2/3-5/120Min", "Other SKU"],
            "required": true
          },
          {
            "id": "min_time",
            "label": "Min Time (min)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "max_time",
            "label": "Max Time (min)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "min_temp",
            "label": "Min Temp (°C)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "max_temp",
            "label": "Max Temp (°C)",
            "inputType": "number",
            "required": true
          }
        ],
        "actions": [
          {
            "id": "add_sku",
            "label": "Add SKU",
            "type": "button",
            "dynamic": true
          }
        ]
      },
      {
        "id": "packing_stage",
        "label": "Packing Stage",
        "description": "SKU-Based Yield Thresholds",
        "type": "sku_yield",
        "fields": [
          {
            "id": "sku",
            "label": "SKU",
            "inputType": "dropdown",
            "options": ["3-5/SSOP1/S2S2/3-5/120Min", "Other SKU"],
            "required": true
          },
          {
            "id": "yield_loss_threshold",
            "label": "Yield Loss Threshold (%)",
            "inputType": "number",
            "required": true
          },
          {
            "id": "acceptable_yield",
            "label": "Acceptable Yield (%)",
            "inputType": "number",
            "required": true
          }
        ],
        "actions": [
          {
            "id": "add_sku",
            "label": "Add SKU",
            "type": "button",
            "dynamic": true
          }
        ]
      }
    ]
  }
};

interface Field {
  id: string;
  label: string;
  inputType: string;
  options?: string[];
  required?: boolean | string;
  tooltip?: string;
  minLimit?: number;
  maxLimit?: number;
  minInput?: Field;
  maxInput?: Field;
  regex_validation?: string;
}

interface Action {
  id: string;
  label: string;
  type: string;
  dynamic?: boolean;
}

interface Stage {
  id: string;
  label: string;
  description: string;
  fields: Field[];
  actions: Action[];
}

export default function ThresholdConfiguration() {
  const [formData, setFormData] = useState<{ [key: string]: any }>({});

  const handleChange = (stageId: string, fieldId: string, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [stageId]: {
        ...(prev[stageId] || {}),
        [fieldId]: value,
      },
    }));
  };


  const renderStage = (stage: Stage) => (
    <div
      key={stage.id}
      className="bg-white border border-gray-200 rounded-2xl  p-4 mb-6"
    >
      <h3 className="font-semibold text-gray-800 mb-2">{stage.label}</h3>
      <p className="text-sm text-gray-500 mb-4">{stage.description}</p>
      <div className="grid grid-cols-2 gap-4">
        {stage.fields.map((field) => {
          // Transform options from string array to object array for dropdown
          const transformedOptions = field.options 
            ? field.options.map(option => ({ label: option, value: option }))
            : undefined;

          return (
            <div key={field.id}>
              <InputWithLabel
                key={field.id}
                label={field.label}
                type={field.inputType as InputType}
                placeholder={field?.tooltip ?? ""}
                isRequired={
                  field?.required === "true" || field?.required === true
                }
                pattern={field?.regex_validation}
                options={transformedOptions}
                onChange={(value) => handleChange(stage.id, field.id, value)}
                value={formData[stage.id]?.[field.id] || ""}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-2">
        {stage.actions.map((action) => (
          <button
            key={action.id}
            className="bg-brand-primary text-white text-sm px-4 py-2 rounded-lg shadow-soft-2 hover:bg-primary-lighter transition"
          >
            + {action.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 py-8">
      <h2 className="text-xl font-bold flex items-center gap-2 mb-6">
        <span className="text-brand-primary">📊</span>{" "}
        {stageThresholdConfig.stageThresholdConfig.label}
      </h2>
      {stageThresholdConfig.stageThresholdConfig.stages.map(renderStage)}
    </div>
  );
}
