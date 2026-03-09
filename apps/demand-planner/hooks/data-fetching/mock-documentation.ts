export const MOCK_DOCUMENTATION_CONFIGURE_SOURCES = `# Source {#source-overview}

## Overview {#overview}

The Source page is the central configuration hub where planners and administrators manage all demand sources, data sources, and connection profiles. It provides a complete list of configured demand sources along with their execution status, allowing users to monitor, manage, and create new forecasting configurations.

---

## Page Tabs {#page-tabs}

Three tabs organize the source configurations into distinct categories:

| Tab | Description |
|---|---|
| **Demand Source** | Lists all demand sources configured for forecasting. A demand source defines how demand data is grouped, which models to use, and how forecasts are generated. This is the primary tab used by planners. |
| **Data Source** | Manages the underlying historical data connections — defining where raw demand data is pulled from for each demand source. |
| **Connection Profile** | Manages the credentials and connection settings used to access external data systems. These profiles are referenced by Data Sources. |

## Search Bar {#search-bar}

Located below the tabs. Type any part of a demand source name to instantly filter the list. Useful when managing a large number of demand sources.

## Demand Source List {#demand-source-list}

The main table displays all configured demand sources with the following columns:

- **Source Name** – The unique, human-readable name assigned to the demand source at the time of creation (e.g., \`xgboost test aldi\`, \`wma test\`). Click the sort icon (↕) to sort alphabetically. Use this name to identify demand sources across the Workbench and Publish workflows.
- **Type** – Categorizes the demand source. Currently all sources shown are of type \`Customer\`, meaning the demand source is associated with a specific customer's demand data (e.g., Walmart). The type is used for organizational grouping and access control.
- **Planning Bucket** – Defines the time granularity used for forecasting. \`Weekly\` means forecasts are generated and aggregated on a week-by-week basis. Other possible values (depending on configuration) include \`Monthly\`.
- **Status** – Indicates the outcome of the most recent forecast execution for that demand source.

---

# Add Demand Source {#add-demand-source}

## Overview {#add-demand-source-overview}

The Add Demand Source dialog allows users to create a new demand forecasting configuration. It is organized into seven sections accessible via the left-side navigation panel. Each section must be completed before saving. Fields marked with a red asterisk (*) are required.

Use the left navigation to jump between sections. Click **Back to the Top** (bottom left) to return to the first section at any time.

| Section | Purpose |
|---|---|
| **Demand Source Setup** | Basic identity and data routing of the demand source |
| **Planning Flags** | Calendar and planning cycle settings |
| **Forecasting Parameters** | Time window and horizon settings for the forecast engine |
| **Adjustment Settings** | Factors for holiday, promotion, and safety stock adjustments |
| **Select Forecasting Models** | Choose which statistical or ML models to run |
| **Select Accuracy Metrics** | Choose how model accuracy will be measured |
| **Table Configuration** | Customize column labels displayed in the Workbench tables |

---

## Demand Source Setup {#demand-source-setup}

This section defines the identity and data routing of the demand source.

| Field | Description |
|---|---|
| **Demand Source Name** | A unique, human-readable name for this demand source (e.g., \`walmartv2\`). This name appears across the Workbench, Summary View, and Publish workflows. Choose a name that clearly identifies the customer or use case. |
| **Description** | Optional free-text field to describe the purpose or scope of this demand source. Useful for team clarity when managing multiple sources. |
| **Data Source** | Select the historical data connection that supplies raw demand data for this source. The selected data source determines which SKUs and historical periods are available for forecasting. Must be configured in advance under the Data Source tab on the Source page. |
| **Publish Target** | Select the destination where the finalized, approved forecast will be sent after publishing. This connects the demand source to the downstream supply planning system that will consume the forecast. |
| **Type** | Categorizes the demand source for organizational grouping and access control. Default value is \`Customer\`, which indicates this source is tied to a specific customer's demand (e.g., Walmart). |

---

## Planning Flags {#planning-flags}

This section configures the fiscal calendar and planning cycle boundaries used by the forecasting engine.

| Field | Description |
|---|---|
| **Planning Bucket** | Defines the time granularity for forecasting. \`Weekly\` means all demand data and forecasts are aggregated by week. Other possible values: \`Monthly\`. |
| **Fiscal Year Start Month** | The month in which the organization's fiscal year begins (e.g., January). This aligns seasonality calculations and reporting periods with the company's financial calendar. |
| **Fiscal Year Start Day** | The specific day of the month on which the fiscal year begins (e.g., \`1\` for the 1st of the month). Works in conjunction with the Fiscal Year Start Month. |
| **Day of the Week** | Defines the first day of the planning week (e.g., Sunday). This determines how weekly data is aggregated — all periods will begin on this day. |

---

## Forecasting Parameters {#forecasting-parameters}

This section defines the time windows that control how much historical data the model uses and how far into the future it forecasts.

| Field | Description |
|---|---|
| **Rolling Window Length** | The number of historical periods (weeks) used as input for model training. A value of \`52\` means the model uses the last 52 weeks of demand history. A longer window captures more seasonal patterns; a shorter window makes the model more responsive to recent trends. |
| **Planning Horizon** | The total number of future periods the system considers for planning purposes (e.g., 26 weeks = 6 months). This is the full forward-looking window available in the system, even if not all periods are actively forecasted. |
| **Future Forecast Period** | The number of future periods for which the system actively generates and displays forecast values in the Workbench (e.g., 12 weeks). Must be less than or equal to the Planning Horizon. |
| **Freeze Window Length** | The number of near-term periods that are locked and not recalculated during each forecast run (e.g., 4 weeks). Frozen periods protect short-term execution plans from being disrupted by new forecast updates. |

---

## Adjustment Settings {#adjustment-settings}

This section configures multipliers and buffer values that fine-tune the system forecast to account for real-world demand influences.

| Field | Description |
|---|---|
| **Holiday Impact Factor** | A multiplier applied to the forecast during weeks that contain holidays or special events. A value of \`0.1\` adds a 10% uplift to the base forecast for holiday weeks. |
| **Promotion Impact Factor** | A multiplier applied to the forecast during weeks where promotions are active. A value of \`0.1\` represents a 10% demand uplift during promotional periods. |
| **Safety Stock (units)** | A fixed number of buffer units added to every forecasted period to guard against demand variability and supply risk. A value of \`0\` means no buffer is applied. |

---

## Select Forecasting Models {#select-forecasting-models}

This section allows you to choose which forecasting models the engine will run for this demand source. Multiple models can be selected simultaneously — the system will run all selected models and determine the best-performing one based on the accuracy metrics configured in the next section.

### Model Type Filter {#model-type-filter}

| Tab | Description |
|---|---|
| **All** | Shows all available models across all categories. |
| **Custom** | Customer-specific models (e.g., Walmart custom SQL-based model). |
| **ML** | Machine Learning models (e.g., XGBoost). |
| **Statistical** | Traditional statistical models (e.g., Holt, Holt-Winters, SMA, WMA, SES). |

### Available Models {#available-models}

| Model | Description |
|---|---|
| **Simple Moving Average (SMA)** | Calculates the average demand over a fixed number of past periods. Best for stable demand with no strong trend or seasonality. |
| **Weighted Moving Average (WMA)** | Similar to SMA but assigns greater weight to more recent periods. More responsive to recent demand changes. |
| **Simple Exponential Smoothing (SES)** | Applies exponentially decreasing weights to past observations. Suitable for demand with no trend or seasonality. |
| **Holt's Linear Trend (Holt)** | Extends SES to also capture linear trends in demand. Uses alpha (level) and beta (trend) parameters. |
| **Holt-Winters (Seasonal)** | Extends Holt's method to also capture seasonal patterns. Best for demand with clear weekly or annual seasonality. |
| **XGBoost** | A gradient-boosted decision tree model that captures complex, non-linear demand patterns. |
| **Walmart Custom Model** | A customer-specific model that executes a predefined SQL query against Walmart's historical demand data. Select this model only for Walmart demand sources. |

---

## Select Accuracy Metrics {#select-accuracy-metrics}

This section defines the metrics used to evaluate and compare the performance of selected forecasting models.

| Metric | Description |
|---|---|
| **MAPE** | Mean Absolute Percentage Error. Measures the average percentage difference between forecasted and actual demand. Lower is better. |
| **RMSE** | Root Mean Square Error. Penalizes large errors more heavily than MAPE. Useful for identifying SKUs with occasional large forecast misses. |
| **Bias** | Measures the systematic directional error — whether the model consistently over-forecasts or under-forecasts. |
| **WAPE** | Weighted Absolute Percentage Error. A volume-weighted version of MAPE. Preferred when demand volumes vary significantly across SKUs. |

---

## Table Configuration {#table-configuration}

This section allows you to customize the display labels for metric rows shown in the Workbench's Historical Table and Future Table.

### Historical Table {#historical-table-config}

| Field | Default Label | Description |
|---|---|---|
| \`final forecast\` | Final Forecast | The confirmed demand value after all adjustments for a historical period. |
| \`notes\` | Notes | A free-text annotation field for planners to add comments. |
| \`safety stock\` | Safety Stock | The buffer inventory units applied during historical periods. |
| \`system forecast\` | System Forecast | The model-generated forecast for a historical period. |
| \`historical forecast\` | Historical Forecast | The forecast generated in a prior planning cycle for reference. |
| \`demand\` | Actual Demand | The true, realized demand for a historical week. |
| \`promotion\` | Promotion | Indicates whether a promotion was active during that historical period. |
| \`adjustments\` | Adjustment / Coverage | The manual override or coverage-based adjustment applied to the historical forecast. |
`;

export const MOCK_DOCUMENTATION_WORKBENCH = `# Workbench {#workbench-overview}

## Overview {#overview}

The Workbench is the primary analysis screen where demand planners review historical demand, analyze system-generated forecasts, and finalize values before publishing. It is designed for SKU-level review within a selected demand source.

---

## Demand Source {#demand-source}

A dropdown to select the active demand source (e.g., \`walmartv2\`). Each demand source represents a logical grouping of demand data, such as a specific customer or business unit. Changing the demand source reloads all SKUs, historical data, and forecasts associated with it.

## Forecast Version {#forecast-version}

A dropdown to select the forecast version (e.g., \`v1\`, \`v2\`). Each version represents a forecast run from a previous planning cycle (e.g., last week or last month). Use this to compare the current forecast against prior runs for trend analysis or validation.

## Search SKUs {#search-skus}

A search bar to quickly locate a specific SKU by number or name. Hover over any item number to see the full item name.

## SKU List {#sku-list}

Displays all SKUs (Stock Keeping Units) available under the selected demand source. Each row shows:

- **SKU** – Internal planning identifier
- **Item Number** – The customer-facing product identifier (e.g., Walmart item number)

Click any SKU row to load its historical data and forecast in the center and right panels.

## Generate Forecast {#generate-forecast}

Triggers a new forecast run for the selected demand source using the configured models and parameters. This button is disabled when a run is already in progress or when the forecast is in a published state.

## Save {#save}

Saves any manual adjustments or overrides made in the workbench for the selected SKU without publishing.

## Status Bar {#status-bar}

| Field | Description |
|---|---|
| **Last Refreshed** | The timestamp of the most recent forecast data load (e.g., Mar 03, 2026 4:00 AM). Indicates data freshness. |
| **Execution Status** | Shows the current state of the forecast run. \`Completed\` means the latest forecast generation finished successfully. Other possible statuses: \`Running\`, \`Failed\`. |

---

## Insights & Recommendations Panel {#insights-recommendations}

A collapsible section that surfaces system-generated alerts and observations. The badge number (e.g., \`0\`) indicates how many active insights exist for the current SKU. Insights may include:

- Data consistency warnings between training and testing periods
- Model comparison highlights
- Anomalies in historical demand patterns

---

## Historical Data Panel {#historical-data}

Displays past demand data for the selected SKU across recent historical weeks. This panel is read-only and serves as the baseline reference for the forecast. Column headers represent fiscal week identifiers (e.g., \`202604\`, \`202603\`). The lock icon on each column indicates the data is finalized and cannot be edited.

### Metric Definitions {#historical-metrics}

| Metric | Description |
|---|---|
| **Historical Forecast** | The system-generated forecast value that was produced in a prior planning cycle for that historical week. Useful for evaluating how accurate past forecasts were. A value of \`0\` may indicate no forecast was generated for that period. |
| **Actual Demand** | The true, realized demand (units sold or orders received) for that week. This is the ground truth used to evaluate forecast accuracy. Trend indicators (↑/↓) show week-over-week change. |
| **System Forecast** | The forecast generated by the selected model for that historical week. Compare this against Actual Demand to gauge model accuracy. |
| **Safety Stock** | The buffer inventory units configured for the demand source to manage demand uncertainty. A value of \`0\` means no safety stock buffer was applied for that period. |
| **Adjustment / Coverage** | A coverage-based adjustment applied to the forecast. A dash (–) indicates no adjustment was made. |
| **Adjustment** | Any manual override value entered by a planner to correct the system forecast. A dash (–) means no manual adjustment was applied. |
| **Final Forecast** | The confirmed demand value for that historical week after applying all adjustments. This is the value used for supply planning. Highlighted in blue for visibility. |
| **Weekly Sales** | Actual sales units recorded for that week. May differ from Actual Demand if demand includes unfulfilled orders or returns. |
| **Replenish in Stock (%)** | The percentage of time the product was available (in stock) during the week. A high value (e.g., \`98.45%\`) indicates good availability; a low value may signal stockout risk. |

The Historical Data panel contains 15 metrics total. Scroll down to view additional metrics beyond those listed above.

---

## Future Forecast Panel {#future-forecast}

Displays system-generated demand forecasts for upcoming planning weeks. The \`PUBLISHED\` badge indicates this forecast version has been finalized and released to downstream systems. The \`CURRENT\` column (e.g., \`202605\`) highlights the active planning week. The lock icon indicates published weeks are read-only.

### Metric Definitions {#future-forecast-metrics}

| Metric | Description |
|---|---|
| **Source Forecast** | The raw forecast value retrieved from the demand source's forecasting logic (e.g., Walmart's custom SQL-based model output). This is the input before any system adjustments are applied. |
| **Actual Demand** | For future weeks, this will typically show \`0\` as actual demand has not yet occurred. Once the week passes, this updates with realized demand values. |
| **System Forecast** | The forecast generated by the system's selected statistical or ML model for that future week. This is the primary system-computed demand estimate. Trend indicators show week-over-week directional changes. |
| **Safety Stock** | Buffer inventory units added to account for demand uncertainty during that future week. A value of \`0\` indicates no buffer is currently applied. |
| **Adjustment / Coverage** | A coverage-based modification to the forecast. A dash (–) indicates no coverage adjustment is applied for that week. |
| **Adjustment** | A manual override entered by the planner to increase or decrease the system forecast (e.g., for a promotion or expected demand spike). A dash (–) means no adjustment has been applied. |
| **Final Forecast** | The definitive demand value for that future week, calculated as: \`System Forecast + Safety Stock + Adjustment\`. This is the value submitted to supply planning. Highlighted in blue. |
| **Number of Holidays** | The count of holidays falling within that planning week. Used to assess potential demand volatility for that period. |
| **Holiday Weights** | A multiplier or weight applied to the forecast to account for holiday-driven demand shifts, based on the Holiday Impact Factor configured in the demand source settings. A value of \`0\` means no holiday adjustment is active. |

The Future Forecast panel contains 24 metrics total. Scroll down within the panel to view all additional metrics such as seasonality indices, trend components, and model confidence values.

---

# Workbench – Summary View {#summary-view}

## Overview {#summary-overview}

The Summary View provides a consolidated, multi-SKU forecast table across the selected demand source. Unlike the Detailed View (which focuses on a single SKU), the Summary View lets planners quickly scan and compare forecasts across all SKUs in one place — making it ideal for high-level validation before publishing.

## Switching Between Views {#switching-views}

At the top left of the Workbench, two tabs control the display mode:

| Tab | Description |
|---|---|
| **Detailed View** | Shows the full metric breakdown for a single selected SKU. Use this for in-depth SKU-level analysis and manual adjustments. |
| **Summary View** | Shows a consolidated multi-SKU table across the demand source. Use this for a quick cross-SKU review before publishing. |

## Status Bar (Summary View) {#summary-status-bar}

| Field | Description |
|---|---|
| **Last Refreshed** | The date and time the forecast data was last loaded (e.g., Mar 03, 2026 4:00 AM). Confirms the data you are reviewing is up to date. Click the refresh icon to manually reload the latest data. |
| **Execution Status** | Indicates the state of the most recent forecast run. \`Completed\` means the forecast engine finished successfully and results are ready for review. Other possible states: \`Running\` (forecast in progress), \`Failed\` (an error occurred during generation). |

## Publish Button {#publish-button}

Located at the top right of the summary area. Use this to finalize and release the reviewed forecasts to downstream supply planning systems.

- The button is **active** when forecasts are not published for that week.
- The button is **grayed out** (disabled) when the forecast is already published or no forecast has been generated yet.
- Publishing is **irreversible** for that version. Once published, forecast values become read-only and a timestamped snapshot is saved for traceability.

## Summary Panel {#summary-panel}

This panel displays the aggregated forecast table across all SKUs for the selected demand source and version.

| Element | Description |
|---|---|
| **PUBLISHED badge** | Indicates the currently displayed forecast version has been finalized and released. Values in this state are read-only. |
| **25 metrics** | The total number of forecast and demand metrics displayed per SKU row in the summary table. |
| **52 weeks** | The planning horizon covered by the summary — representing one full year of weekly data. |

### Summary Panel Controls {#summary-panel-controls}

- **Demand Source** – A dropdown to select which demand source (e.g., \`walmartv2\`) the summary table should display. Changing the demand source reloads the summary with SKUs and forecasts belonging to the newly selected source.
- **Version** – A dropdown to select the forecast version to display. Understanding versions is important for comparison and validation:
  - \`v1\` – The forecast generated in the current planning period. This is the latest, most up-to-date forecast run. Use this as the primary forecast for review and publishing.
  - \`v2\` – The forecast generated in the previous planning week. Use this as a reference to compare how demand estimates have shifted week-over-week. Helpful for identifying large swings or validating stability of the current forecast.
- **Download Icon** – Exports the full summary table — all SKUs and metrics — as a file for offline analysis, reporting, or sharing with stakeholders.
- **Expand Icon** – Opens the summary table in a full-screen view for easier reading when working with many SKUs or wide metric columns.
`;
