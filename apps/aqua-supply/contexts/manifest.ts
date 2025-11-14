export const manifest = {
  manifests: [
    {
      id: "zz0a0721-28fg-417d-96b4-ewf22173d594",
      name: "alert_setting",
      description: "all alert setting and threshold config",
      alert_manifest_json: {
        alert_settings_screen: {
          title: "Alert Settings",
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
          sections: [
            {
              type: "section",
              title: "Alert Types",
              tool_tip: "Manage which alert types are active",
              items: [
                {
                  id: "yield_anomalies",
                  type: "toggle",
                  label: "Yield Anomalies",
                  description: "Weight loss threshold alerts",
                  default: true,
                  tool_tip: "Disable alerts for this type",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
                },
                {
                  id: "process_delays",
                  type: "toggle",
                  label: "Process Delays",
                  description: "Stage timing deviations",
                  default: true,
                  tool_tip: "Disable alerts for this type",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
                },
                {
                  id: "quality_issues",
                  type: "toggle",
                  label: "Quality Issues",
                  description: "Temperature & process anomalies",
                  default: true,
                  tool_tip: "Disable alerts for this type",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
                },
              ],
              dynamic_items: {
                type: "dynamic_toggles",
                query: {
                  dimensions: ["UNIT_CODES.unit_name"],
                  filters: [
                    {
                      values: ["Unit"],
                      member: "UNIT_CODES.unit_name",
                      operator: "contains",
                    },
                  ],
                },
                toggle_template: {
                  type: "toggle",
                  description: "Unit-based alert configuration",
                  default: true,
                  tool_tip: "Disable alerts for this unit type",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
                },
              },
            },
            {
              type: "section",
              title: "Alert Type & Stage-Specific Recipients",
              icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/message-circle.svg",
              toot_tip: "Add WhatsApp numbers to receive alerts",
              stages: [
                {
                  stage: "Grading Stage",
                  alerts: [
                    {
                      id: "grading_yield_anomalies",
                      type: "phone_list",
                      label: "Yield Anomalies",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                    {
                      id: "grading_quality_issues",
                      type: "phone_list",
                      label: "Quality Issues",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                  ],
                },
                {
                  stage: "Soaking Stage",
                  alerts: [
                    {
                      id: "soaking_yield_anomalies",
                      type: "phone_list",
                      label: "Yield Anomalies",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                    {
                      id: "soaking_process_delays",
                      type: "phone_list",
                      label: "Process Delays",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                    {
                      id: "soaking_quality_issues",
                      type: "phone_list",
                      label: "Quality Issues",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                  ],
                },
                {
                  stage: "Cooking Stage",
                  alerts: [
                    {
                      id: "cooking_process_delays",
                      type: "phone_list",
                      label: "Process Delays",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/clock.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                    {
                      id: "cooking_quality_issues",
                      type: "phone_list",
                      label: "Quality Issues",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                  ],
                },
                {
                  stage: "Packing Stage",
                  alerts: [
                    {
                      id: "packing_yield_anomalies",
                      type: "phone_list",
                      label: "Yield Anomalies",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/triangle-alert.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                    {
                      id: "packing_quality_issues",
                      type: "phone_list",
                      label: "Quality Issues",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/zap.svg",
                      input: {
                        type: "number",
                        placeholder: "Enter phone number",
                        validation: "^\\+?[1-9]\\d{7,14}$",
                      },
                      actions: [
                        {
                          type: "button",
                          label: "Add",
                          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                        },
                      ],
                    },
                  ],
                },
              ],
              dynamic_units: {
                type: "dynamic_units",
                query: {
                  dimensions: ["UNIT_CODES.unit_name"],
                  filters: [
                    {
                      values: ["Unit"],
                      member: "UNIT_CODES.unit_name",
                      operator: "contains",
                    },
                  ],
                },
                unit_template: {
                  id: "{unit_name}",
                  type: "phone_list",
                  label: "{unit_name}",
                  icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
                  input: {
                    type: "number",
                    placeholder: "Enter phone number",
                    validation: "^\\+?[1-9]\\d{7,14}$",
                  },
                  actions: [
                    {
                      type: "button",
                      label: "Add",
                      icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/plus.svg",
                    },
                  ],
                },
              },
            },
          ],
        },
        stage_threshold_config: {
          title: "Stage-Based Threshold Configuration",
          icon: "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/factory.svg",
          type: "toggle",
          label: "Override the source",
          default: true,
          tool_tip: "Enable to overrid settings from source ERP",
          stages: [
            {
              id: "grading",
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
                      label: "Accepted Yield (%)",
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
                  query: {
                    dimensions: ["PRODUCTS.product_id", "PRODUCTS.name"],
                  },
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
              id: "soaking",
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
                      label: "Accepted Yield (%)",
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
                    order: {
                      "ABNORMAL_YIELD.product_sku": "asc",
                    },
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
              id: "cooking",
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
                    order: {
                      "ABNORMAL_YIELD.product_sku": "asc",
                    },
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
              id: "packing",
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
                      label: "Accepted Yield (%)",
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
                    order: {
                      "ABNORMAL_YIELD.product_sku": "asc",
                    },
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
        },
      },
      is_active: true,
    },
  ],
};
