import { MainResponse } from "@/hooks/data-fetching/types";
import type { SourceManifest } from "@/hooks/data-fetching/useSourceManifest";

// Static manifest data - replace with API call when backend is ready
export const staticSourceManifest: MainResponse<SourceManifest> = {
  status: 200,
  message: "Planner manifests retrieved successfully.",
  code: 200,
  data: {
    "id": "b0e7c239-fe1a-4f6e-bc2e-78afcd11bafg",
    "name": "demand_source",
    "description": "demand forecasting(demand planning)",
    "manifest_json": {
        "id": "source-manifest-001",
        "name": "source_setting",
        "description": "Demand source configuration for demand planning",
        "is_active": true,
        "source_manifest_json": {
            "source_setup_screen": {
                "title": "Demand Source Configuration",
                "icon": "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
                "sections": [
                    {
                        "type": "section",
                        "title": "Demand Source Setup",
                        "tool_tip": "Configure basic demand source information",
                        "fields": [
                            {
                                "id": "display_name",
                                "type": "text",
                                "label": "Demand Source Name",
                                "description": "Enter a unique name for this demand source",
                                "placeholder": "Enter demand source name",
                                "default": "New Demand Source",
                                "tool_tip": "Name of the demand source",
                                "required": true
                            },
                            {
                                "id": "description",
                                "type": "text",
                                "label": "Description",
                                "description": "Enter a description for this demand source",
                                "placeholder": "Enter description",
                                "default": "",
                                "tool_tip": "Description of the demand source",
                                "required": false
                            },
                            {
                                "id": "data_source_ids",
                                "type": "multi_select",
                                "label": "Data Source",
                                "description": "Select the data source for this demand source",
                                "placeholder": "Select a data source",
                                "required": true,
                                "options": [],
                                "apiConfig": {
                                    "apiEndpoint": "/ml-builder/data-sources?category=source",
                                    "method": "GET"
                                },
                                "tool_tip": "Select data sources that provide demand demand source configuration"
                            },
                            {
                                "id": "publish_target_id",
                                "type": "dropdown",
                                "label": "Publish Target",
                                "description": "Select the publish target for this demand source",
                                "placeholder": "Select a publish target",
                                "required": true,
                                "options": [],
                                "apiConfig": {
                                    "apiEndpoint": "/ml-builder/data-sources?category=target",
                                    "method": "GET"
                                },
                                "tool_tip": "Select the publish target where the forecast will be published"
                            },
                            {
                                "id": "type",
                                "type": "dropdown",
                                "label": "Type",
                                "description": "Select the type of demand source",
                                "default": "Customer",
                                "required": true,
                                "options": [
                                    {
                                        "value": "Customer",
                                        "label": "Customer"
                                    }
                                ],
                                "tool_tip": "Type of demand source, e.g. Customer"
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Planning Flags",
                        "tool_tip": "Configure planning behavior flags",
                        "fields": [
                            {
                                "id": "planning_bucket",
                                "type": "dropdown",
                                "label": "Planning Bucket",
                                "description": "Select the planning time bucket",
                                "default": "weekly",
                                "required": true,
                                "options": [
                                    {
                                        "value": "weekly",
                                        "label": "Weekly"
                                    }
                                ],
                                "tool_tip": "Time bucket for planning, It will scheduled the forecast generation based on the selected time bucket"
                            },
                            {
                                "id": "generate_forecast",
                                "type": "toggle",
                                "label": "Generate Forecast",
                                "description": "Enable Generation of Forecast",
                                "default": true,
                                "required": true,
                                "tool_tip": "Enable or disable forecast generation for this demand source"
                            },
                            {
                                "id": "compare_with_custom_logic",
                                "type": "toggle",
                                "label": "Compare with Custom Logic",
                                "description": "Enable Comparison of Forecast with Custom Logic",
                                "default": false,
                                "required": true,
                                "tool_tip": "Enable or disable comparison of forecast with custom logic."
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Forecasting Parameters",
                        "tool_tip": "Configure forecasting calculation parameters",
                        "fields": [
                            {
                                "id": "month_from_which_year_starts_from",
                                "type": "dropdown",
                                "label": "Fiscal Year Start Month",
                                "description": "From when the Calendar Year Starts From",
                                "default": "1",
                                "required": true,
                                "tool_tip": "Fiscal year start month, which will be used to determine the start of the year for forecasting calculations",
                                "options": [
                                    {
                                        "value": "1",
                                        "label": "January"
                                    },
                                    {
                                        "value": "2",
                                        "label": "February"
                                    },
                                    {
                                        "value": "3",
                                        "label": "March"
                                    },
                                    {
                                        "value": "4",
                                        "label": "April"
                                    },
                                    {
                                        "value": "5",
                                        "label": "May"
                                    },
                                    {
                                        "value": "6",
                                        "label": "June"
                                    },
                                    {
                                        "value": "7",
                                        "label": "July"
                                    },
                                    {
                                        "value": "8",
                                        "label": "August"
                                    },
                                    {
                                        "value": "9",
                                        "label": "September"
                                    },
                                    {
                                        "value": "10",
                                        "label": "October"
                                    },
                                    {
                                        "value": "11",
                                        "label": "November"
                                    },
                                    {
                                        "value": "12",
                                        "label": "December"
                                    }
                                ]
                            },
                            {
                                "id": "date_from_which_month_starts_from",
                                "type": "number",
                                "label": "Fiscal Year Start Day",
                                "description": "From when the Calendar Month Starts From",
                                "default": "1",
                                "min": 1,
                                "tool_tip": "Fiscal year start day, which will be used to determine the start of the month for forecasting calculations",
                                "max": 30,
                                "required": true
                            },
                            {
                                "id": "day_of_the_week",
                                "type": "dropdown",
                                "label": "Day Of the Week",
                                "description": "Day Of the Week",
                                "default": "Sunday",
                                "required": true,
                                "tool_tip": "Day of the week for weekly forecasting calculations",
                                "options": [
                                    {
                                        "value": "Sunday",
                                        "label": "Sunday"
                                    },
                                    {
                                        "value": "Monday",
                                        "label": "Monday"
                                    },
                                    {
                                        "value": "Tuesday",
                                        "label": "Tuesday"
                                    },
                                    {
                                        "value": "Wednesday",
                                        "label": "Wednesday"
                                    },
                                    {
                                        "value": "Thursday",
                                        "label": "Thursday"
                                    },
                                    {
                                        "value": "Friday",
                                        "label": "Friday"
                                    },
                                    {
                                        "value": "Saturday",
                                        "label": "Saturday"
                                    }
                                ]
                            },
                            {
                                "id": "rolling_window_length",
                                "type": "number",
                                "label": "Rolling Window Length",
                                "description": "Length of the rolling window for calculations",
                                "default": "52",
                                "min": 1,
                                "max": 365,
                                "tool_tip": "Period of the historical sales data.",
                                "required": true
                            },
                            {
                                "id": "planning_horizon",
                                "type": "number",
                                "label": "Planning Horizon",
                                "description": "Number of periods for planning horizon",
                                "tool_tip": "Number of periods to forecast into the future.",
                                "default": "26",
                                "min": 1,
                                "max": 104,
                                "required": true
                            },
                            {
                                "id": "future_forecast_period",
                                "type": "number",
                                "label": "Future Forecast Period",
                                "description": "Number of periods to forecast into the future",
                                "tool_tip": "Number of future forecast period Provided by planner.",
                                "default": "12",
                                "min": 0,
                                "max": 52,
                                "required": true
                            },
                            {
                                "id": "freeze_window_length",
                                "type": "number",
                                "label": "Freeze Window Length",
                                "description": "Length of the freeze window",
                                "default": "4",
                                "tool_tip": "Number of periods for which the forecast is frozen and cannot be changed.",
                                "min": 0,
                                "max": 52,
                                "required": true
                            },
                            {
                                "id": "adjustment_count",
                                "type": "number",
                                "label": "Adjustment Count",
                                "description": "Number of adjustment column needed",
                                "default": "0",
                                "min": 0,
                                "max": 10,
                                "tool_tip": "Number of adjustments column needed in workbench.",
                                "required": true
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Adjustment Settings",
                        "tool_tip": "Configure adjustment factors and safety stock",
                        "fields": [
                            {
                                "id": "holiday_impact_factor",
                                "type": "number",
                                "label": "Holiday Impact Factor",
                                "description": "Multiplier for holiday impact on demand",
                                "default": "0.1",
                                "min": 0.1,
                                "max": 5,
                                "tool_tip": "Multiplier for holiday impact on demand",
                                "step": 0.1,
                                "required": true
                            },
                            {
                                "id": "promotion_factor",
                                "type": "number",
                                "label": "Promotion Impact Factor",
                                "description": "Multiplier for Promotion impact on demand",
                                "default": "0.1",
                                "min": 0.1,
                                "max": 5,
                                "tool_tip": "Multiplier for promotion impact on demand",
                                "step": 0.1,
                                "required": true
                            },
                            {
                                "id": "safety_stock",
                                "type": "number",
                                "label": "Safety Stock (units)",
                                "description": "Minimum stock level to maintain",
                                "default": "0",
                                "min": 0,
                                "tool_tip": "Minimum stock level to maintain to prevent stockouts",
                                "required": true
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Select Forecasting Models",
                        "tool_tip": "Select multiple forecasting models including Statistical, Machine Learning, and Hybrid models.",
                        "fields": [
                            {
                                "id": "forecasting_models",
                                "type": "forecasting_models_selector",
                                "label": "Forecasting Models",
                                "description": "Select multiple forecasting models including Statistical, Machine Learning, and Hybrid models.",
                                "tool_tip": "Select forecasting models to use for generating forecasts.",
                                "required": true,
                                "apiConfig": {
                                    "apiEndpoint": "/ml-builder/ml-models",
                                    "method": "GET"
                                }
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Select Accuracy Metrics",
                        "tool_tip": "Choose which accuracy metrics to use for model evaluation.",
                        "fields": [
                            {
                                "id": "accuracy_metrics",
                                "type": "multi_select",
                                "label": "Accuracy Metrics",
                                "tool_tip": "Select accuracy metrics to evaluate forecasting model performance.",
                                "description": "Choose which accuracy metrics to use for model evaluation.",
                                "required": false,
                                "options": [
                                    {
                                        "value": "mape",
                                        "label": "MAPE (Mean Absolute Percentage Error)"
                                    },
                                    {
                                        "value": "bias",
                                        "label": "Bias"
                                    },
                                    {
                                        "value": "rmse",
                                        "label": "RMSE (Root Mean Square Error)"
                                    },
                                    {
                                        "value": "wape",
                                        "label": "Weighted Absolute Percentage Error"
                                    }
                                ],
                                "default": [
                                    "mape",
                                    "rmse",
                                    "bias",
                                    "wape"
                                ]
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Label Change",
                        "tool_tip": "Customize column display names for historical and future tables",
                        "fields": [
                            {
                                "id": "table_config",
                                "type": "table_config",
                                "label": "Table Column Names",
                                "description": "Customize column display names for the forecasting tables",
                                "required": false,
                                "adjustment_config": {
                                    "key_prefix": "adjustment",
                                    "section_label": "Adjustment Columns",
                                    "add_button_label": "Add Adjustment",
                                    "remove_button_label": "Remove",
                                    "default_new_label": "Adjustment",
                                    "min_count": 1
                                },
                                "default": {
                                    "historical_table": {
                                        "adjustments": "Adjustment / Coverage",
                                        "final_forecast": "Final Forecast",
                                        "notes": "Notes",
                                        "safety_stock": "Safety Stock",
                                        "system_forecast": "System Forecast",
                                        "historical_forecast": "Historical Forecast",
                                        "demand": "Actual Demand",
                                        "promotion": "Promotion"
                                    },
                                    "future_table": {
                                        "adjustments": "Adjustment / Coverage",
                                        "final_forecast": "Final Forecast",
                                        "notes": "Notes",
                                        "safety_stock": "Safety Stock",
                                        "system_forecast": "System Forecast",
                                        "source_forecast": "Source Forecast",
                                        "seasonality": "Seasonality",
                                        "promotion": "Promotion"
                                    }
                                }
                            }
                        ]
                    }
                ]
            }
        }
    },
    "is_active": true
}
};
