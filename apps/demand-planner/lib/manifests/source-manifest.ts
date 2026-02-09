import { MainResponse } from "@/hooks/data-fetching/types";
import type { SourceManifest } from "@/hooks/data-fetching/useSourceManifest";

// Static manifest data - replace with API call when backend is ready
export const staticSourceManifest: MainResponse<SourceManifest> = {
  "status": 200,
  "message": "Planner manifests retrieved successfully.",
  "code": 200,
  "data": {
      "id": "b0e7c239-fe1a-4f6e-bc2e-78afcd19bafe",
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
                                "id": "name",
                                "type": "text",
                                "label": "Demand Source Name",
                                "description": "Enter a unique name for this demand source",
                                "placeholder": "Enter demand source name",
                                "default": "New Demand Source",
                                "required": true
                            },
                            {
                                "id": "description",
                                "type": "text",
                                "label": "Description",
                                "description": "Enter a description for this demand source",
                                "placeholder": "Enter description",
                                "default": "",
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
                                    "apiEndpoint": "/ml-engine/data-sources?category=source",
                                    "method": "GET"
                                }
                            },
                            {
                                "id": "publish_target_id",
                                "type": "dropdown",
                                "label": "Publish Target Source",
                                "description": "Select the publish target for this demand source",
                                "placeholder": "Select a publish target",
                                "required": true,
                                "options": [],
                                "apiConfig": {
                                    "apiEndpoint": "/ml-engine/data-sources?category=target",
                                    "method": "GET"
                                }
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
                                ]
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
                                ]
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
                                "required": true
                            },
                            {
                                "id": "planning_horizon",
                                "type": "number",
                                "label": "Planning Horizon",
                                "description": "Number of periods for planning horizon",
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
                                "min": 0,
                                "max": 52,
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
                                "required": false,
                                "apiConfig": {
                                    "apiEndpoint": "/ml-engine/ml-models",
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
                    }
                ]
            }
        }
    },
      "is_active": true
  }
}
