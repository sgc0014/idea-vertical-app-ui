export const MOCK_DOCUMENTATION = `# Documentation

# Production Lifecycle Overview {#production-lifecycle-overview}

This screen provides a real-time, end-to-end view of a production lot as it progresses through all major processing stages in the plant. It is designed for production supervisors, quality assurance teams, plant managers, and traceability coordinators to monitor yields, identify losses instantly, and ensure critical process parameters stay within specification.

## Top Filters (Applicable to All Stages)

| Filter | Description |
|-------|-------------|
| Lot | Displays data for a single selected production lot |
| Start Date – End Date | View historical or date-range data instead of real-time |
| SKU | Filter by product type/code |
| Customer PO | Filter by customer purchase order number |
| Lot Number | Direct search box for a specific lot |

## Standard Process Stages (1–6)

The dashboard is divided into six sequential stages. Each card shows the most important metric(s) for that step.

| Stage | Typical Name | What is Usually Measured | Common KPIs Displayed |
|-------|--------------|---------------------------|------------------------|
| 1 | Raw Material Receipt / Farmer Notification | Total incoming raw material (as declared or weighed at gate) | Total incoming quantity; Average yield from previous step |
| 2 | Goods Receipt Note (GRN) | Actual weight after unloading, cleaning, and initial checks | Received quantity; Receiving yield % vs. Stage 1 |
| 3 | Grading and Sizing / Sorting | Weight after removing defects, off-spec, undersized items | Usable weight; Grading yield % |
| 4 | Soaking / Hydration / Pre-treatment | Weight after water uptake or any hydration step | Soaked weight; Soaking yield % |
| 5 | Cooking / Blanching / Thermal Treatment (Optional) | Temperature compliance and sometimes post-cook weight | Max or average cooking temperature; Chilling temperature; Cooking yield |
| 6 | Packing and Pouches / Final Packaging | Final packed product weight ready for dispatch | Total packed weight; Packing yield %; Overall process yield |

## Understanding the Numbers

- Quantity values are always shown in kilograms.
- Yield percentage = (Output of current stage ÷ Input from previous stage) × 100
- Red downward arrow indicates yield is below target or historical average.
- Green upward arrow indicates yield is above target.
- Some stages, especially soaking, can show yields above 100 percent because of water or ingredient addition.

## Typical Workflow

1. Select a lot number or date range using the filters.
2. Identify where material is being lost by checking for low yield percentages.
3. In the live system, click or hover on any stage card for a detailed breakdown, timestamps, operator names, or remarks.
4. Use the data for:
   - Daily production meetings
   - Root-cause analysis of low-yield batches
   - Customer or audit traceability reports
   - Continuous improvement projects

# Farmer Performance Rankings {#farmer-performance-rankings}

## Purpose of the Screen

This dashboard ranks all raw material suppliers (farmers, cooperatives, traders, or agents) based on their performance over a rolling 24-month period. It uses the TOPSIS multi-criteria decision methodology to create a weighted ranking that combines quality, reliability, volume, and accuracy metrics.

Primary users include:
- Procurement managers
- Quality assurance teams
- Supply chain planners
- Senior management

## How the Ranking is Calculated

The system applies the TOPSIS (Technique for Order of Preference by Similarity to Ideal Solution) algorithm using the following weighted criteria. (Weights can be adjusted by administrators.)

| Criterion | What it Measures | Desired Direction |
|----------|------------------|-------------------|
| Avg Grading Yield (%) | Average % of raw material accepted after grading | Higher is better |
| Avg Time to GRN (hours) | Average time from farmer notification to goods receipt | Lower is better |
| Total Quantity Supplied (kg) | Volume contribution over 24 months | Higher is better |
| Indent Count | Number of deliveries or purchase orders | Higher is better |
| Avg Count Variance (Indent–GRN per kg) | Accuracy of declared vs. actual weight per delivery | Lower is better |
| Service Period (months) | How long the supplier has been active | Longer is better |

## Column Definitions

| Column | Description |
|--------|-------------|
| Farmer / Supplier | Legal or registered name of the supplier |
| Rank | Current TOPSIS rank (1 = best performer) |
| Crown Icon | Gold (1st), Silver (2nd), Bronze (3rd) for top three suppliers |
| Service Period (Months) | Number of months the supplier has delivered material in the last 24 months |
| Avg Time to GRN (hrs) | Average hours from indent/notification to actual receipt at plant |
| Avg Grading Yield (%) | Average percentage of received material that passes grading |
| Total Quantity (kg) | Cumulative raw material supplied in the 24-month window |
| Indent Count | Total number of deliveries or indents in the period |
| Avg Count Variance Indent–GRN (per kg) | Difference between declared and actual weight (lower = more accurate) |

# Lots with Abnormal Yield Performance {#total-lots-graded-with-yield-deviation}

## Purpose of the Section

This is an early-warning dashboard that automatically flags any production lot showing significant deviation from the expected or target yield at any process stage. It allows production supervisors, plant managers, and quality teams to detect problems in real time before the lot is completed and shipped.

## When a Lot Appears Here

A lot is automatically listed if any single stage yield deviates from its historical or SKU-specific target by more than the configured threshold (typically ±15–25%, depending on the stage). The system continuously monitors all active and recently completed lots.

## Column Definitions

| Column | Description |
|--------|-------------|
| Date | Production or start date of the lot |
| Lot Number | Unique batch or lot identifier (clickable – opens full lot traceability report) |
| Manufacturing Unit | Plant or production line where the lot is or was processed |
| SKU | Product code and specification (e.g., size grade, packing type) |
| Customer PO | Purchase order number, useful for prioritizing customer-critical lots |
| Created At | Timestamp when the lot was first created in the system |
| Current Stage | The processing stage the lot is currently in (or last completed stage) |
| Yield Deviation | Percentage difference between actual stage yield and target or historical average |
| Accepted Yield | Current calculated yield of the problematic stage |

### Yield Deviation Indicators

- Red circle + negative % = significantly below target  
- Grey circle + moderate negative % = moderately below target  
- Green + positive % = significantly above target (may need investigation for incorrect recording or material addition)

## Common Scenarios You Will See

| Situation | Typical Cause | Action Required |
|-----------|----------------|------------------|
| Grading stage yield –25% | Poor raw material quality, excessive trimming | Check farmer or supplier; reject lot if needed |
| Soaking stage +100% or more | Normal water uptake | Usually no action; just monitoring |
| Soaking stage –60% or worse | Incorrect soaking time, temperature, or drainage issue | Immediate floor investigation |
| Packing yield suddenly drops | Leakage, overfilling or underfilling, sealing defects | Stop packing line; quarantine affected pouches |

## Key Features and Best Practices

- The list auto-refreshes every 5–10 minutes (or in real time).  
- Clicking any row opens the full Production Lifecycle Overview for that lot with the problematic stage highlighted.  
- Use the top filters (date range, unit, SKU, PO) to focus on critical products or customers.  
- Export function available for escalation or daily production meetings.  
- Lots automatically disappear once the deviation returns to acceptable limits or the lot is closed or rejected.


**Purpose:** To explain all operational KPI enhancements used in the **Production Monitoring** **Dashboard** for tracking delays, deviations, and process inefficiencies in grading, soaking, cooking, and packing stages.

---

## 1. DELAYED GRADING {#delayed-grading}

**Definition:** Identifies lots where grading has been significantly delayed beyond acceptable time windows.

**Conditions (OR Logic):**

- **Condition 1:**
  |GRN Date – MAX(Grading Created Date for Lot)| > 24 hours
  → Grading was initiated more than 24 hours after Goods Receipt Note (GRN).

- **Condition 2:**
  |GRN Date – Current Timestamp| > 24 hours **AND** no grading record exists
  → More than 24 hours have passed since GRN, but grading has not started.

***Business Impact:*** Risk of material spoilage, inventory blockage, and production delays.

## 2. UNGRADED GRN {#ungraded-grn}

**Definition:** GRNs received but not yet graded.

**Criteria:**

- GRN exists in system
- No grading record linked to the lot
- Status ≠ 'CLOSED' (optional filter)

***Use Case:*** Prioritize grading for long-pending GRNs to avoid quality degradation.

## 3. GRADING WEIGHT WITHOUT PO {#grading-weight-without-po}

**Definition:** Total weight of graded lots not yet assigned to a Purchase Order.

**Calculation:**

SUM(Grading_Weight)

WHERE PO_Number IS NULL OR PO_Number = ''

***Insight:*** Highlights unallocated inventory that cannot proceed to sales/dispatch.

## 4. TOTAL LOTS GRADED {#total-lots-graded}

**Definition:** Count of lots fully graded within a selected timeframe.

**Filter:**

- Status = 'CLOSED'
- Grading Completion Date within selected period

***Visualization Tip:*** Use bar chart with daily/weekly trends.

## 5. TOTAL LOTS GRADED WITH YIELD DEVIATION {#total-lots-graded-with-yield-deviation}

**Definition:** Closed lots where actual yield deviates beyond acceptable threshold.

**Logic:**

IF ABS(Actual_Yield% – Expected_Yield%) > Yield_Threshold
   AND Actual_Yield% < Acceptable_Yield_Min
THEN Flag as Deviation

**Parameters (Configurable):**

| Parameter | Default Value |
|-----------|---------------|
| Yield Threshold | ±5% |
| Acceptable Yield (Min) | 85% |

***Actionable:*** Trigger root cause analysis (e.g., raw material quality, operator error).

## 6. QUANTITY UNDER SOAKING (RAW) {#quantity-under-soaking-raw}

**Definition:** Total weight currently in **RAW soaking** process (in progress).

**Filters:**

- Status ≠ 'CLOSED'
- Process_Type = 'RAW'
- Active in **Soaking Module**

SUM(Current_Weight)

WHERE Process_Type = 'RAW' AND Status ≠ 'CLOSED'

## 7. QUANTITY UNDER SOAKING (COOKING) {#quantity-under-soaking-cooking}

**Definition:** Total weight currently in **COOKING soaking** process (in progress).

**Filters:**

- Status ≠ 'CLOSED'
- Process_Type = 'COOKING'

SUM(Current_Weight)

WHERE Process_Type = 'COOKING' AND Status ≠ 'CLOSED'

## 8. SOAKING TEMP DEVIATIONS {#soaking-temp-deviations}

**Definition:** Count of lots where **minimum recorded soaking temperature** dropped below critical limit.

**Rule:**

MIN(Soaking_Temperature) < 5°C → Count as 1 deviation instance

- Source Table: soaking_temperature_log
- Grouped by **Lot ID**

***Critical Alert:*** Low temperature compromises microbial safety and texture.

## 9. SOAKING WEIGHT SENT FOR FREEZING (RAW) {#soaking-weight-sent-for-freezing-raw}

**Definition:** Total weight from **RAW soaking** that has completed and moved to freezing.

**Criteria:**

- Status = 'CLOSED'
- Process_Type = 'RAW'
- Freezing entry exists

SUM(Soaking_Output_Weight)

WHERE Process_Type = 'RAW' AND Status = 'CLOSED'

## 10. SOAKING WEIGHT SENT FOR FREEZING (COOKING) {#soaking-weight-sent-for-freezing-cooking}

**Definition:** Total weight from **COOKING soaking** moved to freezing with final temp validation.

**Criteria:**

- Status = 'CLOSED'
- Process_Type = 'COOKING'
- Exists record in cooking_temperature_log with Temperature_Type = 3 (Final Hold)

*Ensures cooked product reached safe internal temperature before freezing.*

## 11. LOTS WITH SOAKING TIME DEVIATION {#lots-with-soaking-time-deviation}

**Definition:** Lots where soaking duration falls outside defined tolerance.

**Threshold Rules:**

| Soak Time Threshold | Acceptable Range | Deviation Logic |
|---------------------|------------------|-----------------|
| **240 minutes** | 90 – 270 mins | Flag if <90 or >270 |
| **All Others** | N/A | Ignored |

***Note:*** Only 240-minute protocol is monitored for time compliance.

## 12. GRADED BUT NOT SOAKED (OVER 2 DAYS) {#graded-but-not-soaked-over-2-days}

**Definition:** Graded lots idle for >2 days without entering soaking.

**Conditions (OR):**

- |Grading_Completion_Date – Soaking_Start_Date| > 48 hours
- OR |Grading_Completion_Date – NOW()| > 48 hours AND no soaking record

***Risk:*** Quality deterioration, moisture loss, off-odors.

## 13. COOKING TEMP DEVIATIONS {#cooking-temp-deviations}

**Definition:** Instances where **minimum cooking temperature** fell below safe limit.

**Rule:**

MIN(Cooking_Temperature) < 5°C → Count per lot

- Source: cooking_temperature_log
- Applies only during active cooking phase

***Note:*** Differs from Soaking Temp — monitors **cooking block** separately.

## 14. GRN TO SOAKING DELAY > 3 DAYS {#grn-to-soaking-delay-greater-than-3-days}

**Definition:** End-to-end delay from receipt to soaking start exceeding 3 days.

**Calculation:**

Soaking_Created_Date – GRN_Date > 72 hours

***SLA Breach Indicator:*** Target turnaround < 72 hours from receipt to soak.

## 15. DUMMY PACKING {#dummy-packing}

**Definition:** SKUs packed against internal/testing sale order labeled **'DUMMY'**.

**Identification:**

- Packing_Sale_Order = 'DUMMY'
- Usually linked to trials, QC samples, or rework

## 16. TOTAL WEIGHT PACKED (RAW) {#total-weight-packed-raw}

**Definition:** Total quantity (RAW) packed in the packing stage.

**Criteria:**

Process_Type = 'RAW'

## 17. TOTAL WEIGHT PACKED (COOKING) {#total-weight-packed-cooking}

**Definition:** Total quantity (COOKING) packed in the packing stage.

**Criteria:**

Process_Type = 'COOKING'

---

## Dashboard Layout Recommendation

| Section | Metrics Included |
|---------|------------------|
| **Intake & Grading** | Delayed Grading, Ungraded GRN, Grading Weight w/o PO |
| **Grading Output** | Total Lots Graded, Yield Deviations |
| **Soaking (RAW)** | Qty Under Soaking (RAW), Soaking Weight to Freezing (RAW) |
| **Soaking (COOKING)** | Qty Under Soaking (COOKING), Soaking Weight to Freezing (COOKING) |
| **Compliance Alerts** | Soaking Temp Dev, Cooking Temp Dev, Soaking Time Dev |
| **Pipeline Delays** | Graded Not Soaked (>2d), GRN to Soak (>3d) |
| **Packing** | Dummy Packing |

## Data Sources Summary

| Metric | Primary Table(s) |
|--------|------------------|
| GRN/Grading | grn_header, grading_header, grading_lot |
| Soaking | soaking_header, soaking_temperature_log |
| Cooking | cooking_temperature_log |
| Yield | grading_yield_summary |
| Packing | packing_header, sale_order_master |

## Alerts & Notifications

| Trigger | Suggested Action |
|---------|------------------|
| Delayed Grading >24h | Escalate to Procurement/Planning |
| Soaking Temp <5°C | Immediate line stoppage + QC hold |
| Yield Deviation | Trigger material review |
| GRN to Soak >3d | Management escalation |

# Customer PO Assignment {#po-assignment}

## Purpose of the Section

PO Assignment involves identifying relevant Purchase Orders and searching for matching Lots to assign when no POs exist, based on SKU similarity.

## How it Works

When a user enters a PO, for example, 'AZXXXXX', the system first checks for assigned POs in the packing stage. If multiple lots are assigned to the PO, it aggregates all lots, calculates the total weight, and obtains the weight per lot. In the packing stage, the lot ID must map to the grading lot name. The final result provides a detailed overview of the PO if found.

If the PO is not present in the packing stage, the system checks the soaking stage for relevant lot numbers. It retrieves data from the soaking stage, aggregates all lots, calculates the total weight, and obtains lot-wise weights.

If the PO is not present in the Soaking stage, the system checks the Grading stage for relevant lot numbers. It retrieves data from the Grading stage, aggregates all lots, calculates the total weight, and obtains the lot-wise weight.

If the PO is not linked to any stage, it will have an associated SKU. If the PO is unassigned, the system suggests similar DUMMY Lots in the packing stage based on the SKU. If no suggestions appear in packing, the system searches similar data in the soaking stage, then in the grading stage.


## Results

In the results, there will be the comma seperated values of lot that are associated with the PO. The section will have following fields :

### Fields

| Field | Meaning |
|-------|---------|
| **Species** | Species assigned to the PO |
| **Weight** | Total weight associated with the PO at the stage during search or suggestion |
| **Grade** | Grade assigned to the PO (e.g., 21–30, 41–50) |
| **Last Updated Date** | Last update date of the PO at the specified stage |
| **Variant** | SKU assigned to the PO |
| **PO Start Date** | Start date of the PO |
| **PO End Date** | End date of the PO |

`;

export const MOCK_DOCUMENTATION_ALERTS = `# Documentation

# Alert Management {#alert-management}

## Alert Settings

This panel is used only by authorized personnel (Quality Manager, Plant Manager, Food Safety Team, or System Admin) to define and fine-tune the rules that automatically trigger alerts throughout the plant.

### Sections and How to Use Them

| Section | What It Controls | Typical Users |
|---------|------------------|----------------|
| Alert Types (top dropdown) | Choose which category you want to configure (Yield Loss, Temperature, Quality Anomaly, Time, etc.) | Quality Manager / Food Safety |
| Alert Type & Stage-Specific Recipients | Set who receives push SMS for each combination of Alert Type + Production Stage | Quality + IT / Admin |
| Stage-Based Threshold Configuration | Define numerical limits that trigger an alert for each production stage | Quality Manager + Production Head |
| Override Toggle | Temporarily disable all alerts for a specific stage (used during maintenance, trials, or startups) | Plant Manager / Production Supervisor |
| Grading / Soaking / Cooking / Packing tabs | Stage-specific settings (e.g., max water zone temp, min cooking time, max yield deviation %) | Quality + Technical Team |
| Count & Species Based Yield Loss Thresholds | Set different acceptable loss percentages depending on species (shrimp, fish, etc.) | Quality Manager |
| Select species dropdown + "Add" button | Add or edit thresholds for a new species or size grade | Quality Manager |

### Key Actions

- Adjust sliders or type numbers; changes save automatically (or click "Save" if prompted).  
- Turn Override **ON** only when necessary and always document the reason.  
- After changing thresholds, inform production floor teams so they understand why alerts may appear or disappear.  
- Access level is usually restricted to 3–5 senior users per plant.

---

# System Alerts (Monitoring and Response) {#system-alerts}

## Purpose

This is the real-time alert dashboard that supervisors, managers, and quality staff should keep open (or receive notifications from). It shows every active problem in the plant that requires human action.

## Main Elements

| Element | Meaning and What to Do |
|---------|-------------------------|
| Date filter (Nov 13 – Nov 20) | Quickly switch between current and historical alerts |
| Active / Acknowledged tabs | Active = needs attention; Acknowledged = someone has taken responsibility |
| Severity | Critical (red) = immediate action; High/Medium/Low = investigate soon |
| Type | Category (Quality Issues, Process Delays, Yield Loss, etc.) |
| Stage | Production stage that triggered the alert (e.g., COOKING_STAGE, SOAKING_STAGE) |
| Details column | Summary with lot number, unit, and failing parameter (e.g., "Water Zone Temperature 89 °C") |
| Show AI Analysis button | One-click root-cause ideas, trend charts, and probable reasons |
| Acknowledge button | Marks the alert as seen |

## Immediate Workflow When a Critical Alert Appears

1. Read the **Details** to identify which unit and lot are affected.  
2. Click **Show AI Analysis** — often provides the most probable cause.  
3. Go to the floor or contact the supervisor of the affected stage immediately.  
4. Fix the issue (adjust temperature, stop the line, reject material, etc.).  
5. Click **Acknowledge** to confirm the issue has been reviewed and acted upon.  
6. Once acknowledged, the alert moves from **Active** to **Acknowledged**.

**Access Level:** Viewable by all supervisors and above.  
Acknowledgement permission is for team leaders and higher.

---

These two panels work together:  
- **Alert Settings** prevents issues by defining limits.  
- **System Alerts** ensures nothing is missed when those limits are breached.

`;
