import { MainResponse } from "@/hooks/data-fetching/types";
import type { DataSourceManifest } from "@/hooks/data-fetching/useDataSourceManifest";

// Static manifest data - replace with API call when backend is ready
export const staticDataSourceManifest: MainResponse<DataSourceManifest> = {
  "code": 200,
  "message": "Planner manifests retrieved successfully.",
  "data": {
      "manifest_json": {
          "id": "b0e7c239-fe1a-4f6e-bc2e-78afcd19bafe",
          "name": "data_source",
          "description": "Data source configuration for demand planning",
          "data_source_manifest_json": {
            "data_source_setup_screen": {
                "title": "Data Source Configuration",
                "icon": "https://ideaboxai-public-assets.s3.us-east-1.amazonaws.com/supply-chain-icons/settings.svg",
                "sections": [
                    {
                        "type": "section",
                        "title": "Basic Information",
                        "tool_tip": "Configure basic data source information",
                        "fields": [
                            {
                                "id": "name",
                                "type": "text",
                                "label": "Data Source Name",
                                "description": "Enter a unique name for this data source",
                                "placeholder": "Enter data source name",
                                "default": "",
                                "required": true
                            },
                            {
                                "id": "type",
                                "type": "dropdown",
                                "label": "Data Source Type",
                                "description": "Select the type of data source",
                                "placeholder": "Select data source type",
                                "default": "database",
                                "required": true,
                                "options": [
                                    {
                                        "value": "database",
                                        "label": "Database"
                                    },
                                    {
                                        "value": "csv",
                                        "label": "CSV / XLS"
                                    }
                                ]
                            },
                            {
                                "id": "connection_profile_id",
                                "type": "dropdown",
                                "label": "Connection Profile",
                                "description": "Select the connection profile for this data source",
                                "placeholder": "Select a connection profile",
                                "required": true,
                                "options": [],
                                "apiConfig": {
                                    "apiEndpoint": "/connection-profiles/profiles",
                                    "method": "GET",
                                    "useHorizonUrl": true,
                                    "valueKey": "id",
                                    "labelKey": "name"
                                }
                            },
                            {
                                "id": "incremental_load",
                                "type": "toggle",
                                "label": "Incremental Load",
                                "description": "Enable incremental data loading",
                                "default": false,
                                "required": false
                            },
                            {
                                "id": "category",
                                "type": "dropdown",
                                "label": "Category",
                                "description": "Select the category for this data source",
                                "placeholder": "Select category",
                                "default": "source",
                                "required": true,
                                "options": [
                                    {
                                        "value": "source",
                                        "label": "Source"
                                    },
                                    {
                                        "value": "target",
                                        "label": "Target"
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Refresh Frequency",
                        "tool_tip": "Configure data refresh schedule",
                        "fields": [
                            {
                                "id": "data_refresh_frequency",
                                "type": "dropdown",
                                "label": "Data Refresh Frequency",
                                "description": "Select how often data should be refreshed",
                                "placeholder": "Select refresh frequency",
                                "default": "monthly",
                                "required": true,
                                "options": [
                                    {
                                        "value": "monthly",
                                        "label": "Monthly"
                                    },
                                    {
                                        "value": "weekly",
                                        "label": "Weekly"
                                    }
                                ]
                            },
                            {
                                "id": "refresh_day",
                                "type": "dropdown",
                                "label": "Refresh Day",
                                "description": "Select the day of the week for data refresh",
                                "placeholder": "Select refresh day",
                                "default": "monday",
                                "required": true,
                                "options": [
                                    {
                                        "value": "sunday",
                                        "label": "Sunday"
                                    },
                                    {
                                        "value": "monday",
                                        "label": "Monday"
                                    },
                                    {
                                        "value": "tuesday",
                                        "label": "Tuesday"
                                    },
                                    {
                                        "value": "wednesday",
                                        "label": "Wednesday"
                                    },
                                    {
                                        "value": "thursday",
                                        "label": "Thursday"
                                    },
                                    {
                                        "value": "friday",
                                        "label": "Friday"
                                    },
                                    {
                                        "value": "saturday",
                                        "label": "Saturday"
                                    }
                                ]
                            },
                            {
                                "id": "refresh_time",
                                "type": "time",
                                "label": "Refresh Time (UTC)",
                                "description": "Select the time for data refresh",
                                "placeholder": "HH:MM",
                                "default": "06:00",
                                "required": true
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Data Quality Checks",
                        "tool_tip": "Configure data quality validation checks",
                        "fields": [
                            {
                                "id": "null_value_check",
                                "type": "toggle",
                                "label": "Null Value Check",
                                "description": "Check for null values in data",
                                "default": true,
                                "required": false
                            },
                            {
                                "id": "anomaly_detection",
                                "type": "toggle",
                                "label": "Anomaly Detection",
                                "description": "Enable anomaly detection",
                                "default": false,
                                "required": false
                            },
                            {
                                "id": "date_format",
                                "type": "toggle",
                                "label": "Date Format Check",
                                "description": "Validate date format in data",
                                "default": true,
                                "required": false
                            },
                            {
                                "id": "negative_value_check",
                                "type": "toggle",
                                "label": "Negative Value Check",
                                "description": "Check for negative values in numeric fields",
                                "default": true,
                                "required": false
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Query Configuration",
                        "tool_tip": "Configure SQL queries for different data types",
                        "fields": [
                            {
                                "id": "historical_data_query",
                                "type": "query_config",
                                "label": "Historical Data Query",
                                "description": "Configure query for historical data",
                                "required": true,
                                "query_config_fields": [
                                    {
                                        "id": "query",
                                        "type": "textarea",
                                        "label": "SQL Query",
                                        "description": "Enter SQL query",
                                        "placeholder": "Enter SQL query",
                                        "default": "",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "database"
                                        }
                                    },
                                    {
                                        "id": "file_url",
                                        "type": "csv_file_upload",
                                        "label": "CSV / XLS File",
                                        "description": "Upload a CSV or XLS file",
                                        "default": "",
                                        "accept": ".csv,.xls,.xlsx",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "csv"
                                        }
                                    },
                                    {
                                        "id": "target_column",
                                        "type": "target_column_array",
                                        "label": "Target Column",
                                        "description": "Add target columns with name and type",
                                        "default": [],
                                        "required": false,
                                        "target_column_type_options": [
                                            {
                                                "value": "sum",
                                                "label": "Sum"
                                            },
                                            {
                                                "value": "avg",
                                                "label": "Average"
                                            },
                                            {
                                                "value": "min",
                                                "label": "Min"
                                            },
                                            {
                                                "value": "max",
                                                "label": "Max"
                                            },
                                            {
                                                "value": "count",
                                                "label": "Count"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "date_column",
                                        "type": "text",
                                        "label": "Date Column",
                                        "description": "Enter date column name",
                                        "placeholder": "Enter date column name",
                                        "default": "",
                                        "required": true
                                    },
                                    {
                                        "id": "grouping_column",
                                        "type": "grouping_column_array",
                                        "label": "Grouping Column",
                                        "description": "Add grouping columns",
                                        "default": [],
                                        "required": false
                                    },
                                    {
                                        "id": "grouping_period",
                                        "type": "dropdown",
                                        "label": "Grouping Period",
                                        "description": "Select grouping period",
                                        "placeholder": "Select grouping period",
                                        "default": "monthly",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "monthly",
                                                "label": "Monthly"
                                            },
                                            {
                                                "value": "weekly",
                                                "label": "Weekly"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "rolling_window",
                                        "type": "number",
                                        "label": "Rolling Window",
                                        "description": "Enter rolling window",
                                        "placeholder": "Enter rolling window",
                                        "default": 12,
                                        "required": true,
                                        "min": 1
                                    },
                                    {
                                        "id": "null_value_strategy",
                                        "type": "dropdown",
                                        "label": "Null Value Handling strategy",
                                        "description": "Select strategy",
                                        "placeholder": "Select strategy",
                                        "default": "zero_fill",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "zero_fill",
                                                "label": "Zero Fill"
                                            },
                                            {
                                                "value": "interpolation",
                                                "label": "Interpolation"
                                            }
                                        ]
                                    }
                                ]
                            },
                            {
                                "id": "approved_future_demand_query",
                                "type": "query_config",
                                "label": "Approved Future Demand Query",
                                "description": "Configure query for approved future demand",
                                "required": true,
                                "query_config_fields": [
                                    {
                                        "id": "query",
                                        "type": "textarea",
                                        "label": "SQL Query",
                                        "description": "Enter SQL query",
                                        "placeholder": "Enter SQL query",
                                        "default": "",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "database"
                                        }
                                    },
                                    {
                                        "id": "file_url",
                                        "type": "csv_file_upload",
                                        "label": "CSV / XLS File",
                                        "description": "Upload a CSV or XLS file",
                                        "default": "",
                                        "accept": ".csv,.xls,.xlsx",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "csv"
                                        }
                                    },
                                    {
                                        "id": "target_column",
                                        "type": "target_column_array",
                                        "label": "Target Column",
                                        "description": "Add target columns with name and type",
                                        "default": [],
                                        "required": false,
                                        "target_column_type_options": [
                                            {
                                                "value": "sum",
                                                "label": "Sum"
                                            },
                                            {
                                                "value": "avg",
                                                "label": "Average"
                                            },
                                            {
                                                "value": "min",
                                                "label": "Min"
                                            },
                                            {
                                                "value": "max",
                                                "label": "Max"
                                            },
                                            {
                                                "value": "count",
                                                "label": "Count"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "date_column",
                                        "type": "text",
                                        "label": "Date Column",
                                        "description": "Enter date column name",
                                        "placeholder": "Enter date column name",
                                        "default": "",
                                        "required": true
                                    },
                                    {
                                        "id": "grouping_column",
                                        "type": "grouping_column_array",
                                        "label": "Grouping Column",
                                        "description": "Add grouping columns",
                                        "default": [],
                                        "required": false
                                    },
                                    {
                                        "id": "grouping_period",
                                        "type": "dropdown",
                                        "label": "Grouping Period",
                                        "description": "Select grouping period",
                                        "placeholder": "Select grouping period",
                                        "default": "monthly",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "monthly",
                                                "label": "Monthly"
                                            },
                                            {
                                                "value": "weekly",
                                                "label": "Weekly"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "rolling_window",
                                        "type": "number",
                                        "label": "Rolling Window",
                                        "description": "Enter rolling window",
                                        "placeholder": "Enter rolling window",
                                        "default": 12,
                                        "required": true,
                                        "min": 1
                                    },
                                    {
                                        "id": "null_value_strategy",
                                        "type": "dropdown",
                                        "label": "Null Value Handling strategy",
                                        "description": "Select strategy",
                                        "placeholder": "Select strategy",
                                        "default": "zero_fill",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "zero_fill",
                                                "label": "Zero Fill"
                                            },
                                            {
                                                "value": "interpolation",
                                                "label": "Interpolation"
                                            }
                                        ]
                                    }
                                ]
                            },
                            {
                                "id": "future_forecast_query",
                                "type": "query_config",
                                "label": "Future Forecast Query",
                                "description": "Configure query for future forecast",
                                "required": true,
                                "query_config_fields": [
                                    {
                                        "id": "query",
                                        "type": "textarea",
                                        "label": "SQL Query",
                                        "description": "Enter SQL query",
                                        "placeholder": "Enter SQL query",
                                        "default": "",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "database"
                                        }
                                    },
                                    {
                                        "id": "file_url",
                                        "type": "csv_file_upload",
                                        "label": "CSV / XLS File",
                                        "description": "Upload a CSV or XLS file",
                                        "default": "",
                                        "accept": ".csv,.xls,.xlsx",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "csv"
                                        }
                                    },
                                    {
                                        "id": "target_column",
                                        "type": "target_column_array",
                                        "label": "Target Column",
                                        "description": "Add target columns with name and type",
                                        "default": [],
                                        "required": false,
                                        "target_column_type_options": [
                                            {
                                                "value": "sum",
                                                "label": "Sum"
                                            },
                                            {
                                                "value": "avg",
                                                "label": "Average"
                                            },
                                            {
                                                "value": "min",
                                                "label": "Min"
                                            },
                                            {
                                                "value": "max",
                                                "label": "Max"
                                            },
                                            {
                                                "value": "count",
                                                "label": "Count"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "date_column",
                                        "type": "text",
                                        "label": "Date Column",
                                        "description": "Enter date column name",
                                        "placeholder": "Enter date column name",
                                        "default": "",
                                        "required": true
                                    },
                                    {
                                        "id": "grouping_column",
                                        "type": "grouping_column_array",
                                        "label": "Grouping Column",
                                        "description": "Add grouping columns",
                                        "default": [],
                                        "required": false
                                    },
                                    {
                                        "id": "grouping_period",
                                        "type": "dropdown",
                                        "label": "Grouping Period",
                                        "description": "Select grouping period",
                                        "placeholder": "Select grouping period",
                                        "default": "monthly",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "monthly",
                                                "label": "Monthly"
                                            },
                                            {
                                                "value": "weekly",
                                                "label": "Weekly"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "rolling_window",
                                        "type": "number",
                                        "label": "Rolling Window",
                                        "description": "Enter rolling window",
                                        "placeholder": "Enter rolling window",
                                        "default": 12,
                                        "required": true,
                                        "min": 1
                                    },
                                    {
                                        "id": "null_value_strategy",
                                        "type": "dropdown",
                                        "label": "Null Value Handling strategy",
                                        "description": "Select strategy",
                                        "placeholder": "Select strategy",
                                        "default": "zero_fill",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "zero_fill",
                                                "label": "Zero Fill"
                                            },
                                            {
                                                "value": "interpolation",
                                                "label": "Interpolation"
                                            }
                                        ]
                                    }
                                ]
                            },
                            {
                                "id": "historical_forecast_query",
                                "type": "query_config",
                                "label": "Historical Forecast Query",
                                "description": "Configure query for historical forecast",
                                "required": true,
                                "query_config_fields": [
                                    {
                                        "id": "query",
                                        "type": "textarea",
                                        "label": "SQL Query",
                                        "description": "Enter SQL query",
                                        "placeholder": "Enter SQL query",
                                        "default": "",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "database"
                                        }
                                    },
                                    {
                                        "id": "file_url",
                                        "type": "csv_file_upload",
                                        "label": "CSV / XLS File",
                                        "description": "Upload a CSV or XLS file",
                                        "default": "",
                                        "accept": ".csv,.xls,.xlsx",
                                        "visible_when": {
                                            "field": "type",
                                            "value": "csv"
                                        }
                                    },
                                    {
                                        "id": "target_column",
                                        "type": "target_column_array",
                                        "label": "Target Column",
                                        "description": "Add target columns with name and type",
                                        "default": [],
                                        "required": false,
                                        "target_column_type_options": [
                                            {
                                                "value": "sum",
                                                "label": "Sum"
                                            },
                                            {
                                                "value": "avg",
                                                "label": "Average"
                                            },
                                            {
                                                "value": "min",
                                                "label": "Min"
                                            },
                                            {
                                                "value": "max",
                                                "label": "Max"
                                            },
                                            {
                                                "value": "count",
                                                "label": "Count"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "date_column",
                                        "type": "text",
                                        "label": "Date Column",
                                        "description": "Enter date column name",
                                        "placeholder": "Enter date column name",
                                        "default": "",
                                        "required": true
                                    },
                                    {
                                        "id": "grouping_column",
                                        "type": "grouping_column_array",
                                        "label": "Grouping Column",
                                        "description": "Add grouping columns",
                                        "default": [],
                                        "required": false
                                    },
                                    {
                                        "id": "grouping_period",
                                        "type": "dropdown",
                                        "label": "Grouping Period",
                                        "description": "Select grouping period",
                                        "placeholder": "Select grouping period",
                                        "default": "monthly",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "monthly",
                                                "label": "Monthly"
                                            },
                                            {
                                                "value": "weekly",
                                                "label": "Weekly"
                                            }
                                        ]
                                    },
                                    {
                                        "id": "rolling_window",
                                        "type": "number",
                                        "label": "Rolling Window",
                                        "description": "Enter rolling window",
                                        "placeholder": "Enter rolling window",
                                        "default": 12,
                                        "required": true,
                                        "min": 1
                                    },
                                    {
                                        "id": "null_value_strategy",
                                        "type": "dropdown",
                                        "label": "Null Value Handling strategy",
                                        "description": "Select strategy",
                                        "placeholder": "Select strategy",
                                        "default": "zero_fill",
                                        "required": true,
                                        "options": [
                                            {
                                                "value": "zero_fill",
                                                "label": "Zero Fill"
                                            },
                                            {
                                                "value": "interpolation",
                                                "label": "Interpolation"
                                            }
                                        ]
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        "type": "section",
                        "title": "Additional Configuration",
                        "tool_tip": "Configure additional settings",
                        "fields": [
                            {
                                "id": "additional_config",
                                "type": "json_object",
                                "label": "Additional Config",
                                "description": "Enter additional configuration as JSON object",
                                "placeholder": "{\n  \"customer_name\": \"Walmart\"\n}",
                                "default": "{}",
                                "required": false
                            }
                        ]
                    }
                ]
            }
        }
      }
  }
};
