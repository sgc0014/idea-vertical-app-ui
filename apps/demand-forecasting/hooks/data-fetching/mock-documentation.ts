export const MOCK_DOCUMENTATION = `# Inventory Dashboard Metrics – User Documentation

---

## Metrics Overview

###Current WOS Below Target (23 items): {#current-wos-below-target}
Number of SKUs where the current Weeks of Supply (WOS) is below the defined target WOS. This creates a risk of near-term stock-outs that can lead to lost sales or production delays. **Action:** Prioritize or expedite purchase orders for these 23 items.

###Current WOS Above Target (3 items): {#current-wos-above-target}
Number of SKUs where the current Weeks of Supply (WOS) is above the defined target WOS. This indicates excess inventory that ties up capital and increases the risk of obsolescence. **Action:** Slow replenishment, consider promotions or markdowns.

###Open Orders (197 items): {#open-orders}
Total SKUs that have at least one open (confirmed) purchase order that has not been fully received yet. This shows committed future supply beyond the immediate week.

###On Hand Inventory (800,000 lbs): {#on-hand-inventory}
Total physical inventory currently in warehouses, measured in pounds. This is a core indicator of stock availability and should be monitored against demand to maintain balanced inventory levels.

###Weekly Receipts Expected (77 items): {#weekly-receipts-expected}
Number of SKUs expected or scheduled to be received in upcoming weeks. This helps with planning warehouse receiving, labor, and storage space.

###On Water Inventory (77 items): {#on-water-inventory}
Number of SKUs currently in ocean transit (“on the water”), where containers have departed the origin port but not yet arrived. This provides visibility into the inbound supply pipeline—critical for import-dependent supply chains.

###Unshipped Quantity (134 items): {#unshipped-quantity}
Number of SKUs with confirmed customer orders that are allocated but not yet shipped. This directly impacts On-Time In Full (OTIF) performance and overall customer satisfaction. **Action:** Expedite picking, packing, and shipping.


# Weekly Shipment Matrix {#weekly-shipment-matrix}

**Description:** Refers to all containers to be received in the current or upcoming weeks categorized by item type.

## Rows and their visible meaning

### Item type – Item type is Categorized based on item name as below:

| Condition on item_name | Assigned Category |
|------------------------|-------------------|
| Contains CPD          | Cooked Shrimp     |
| Starts with VRPD      | Raw Shrimp        |
| Contains CSRPD        | Ring              |
| Equals VCEPI          | Cooked Shrimp     |
| Equals VREPI          | Raw Shrimp        |
| Anything else         | Fish              |

- **Item number** – Item identifier referred by customer.  
- **AZ SKU** – Internal Item identifier referred by AZGems.  
- **Item Name** – Name of the Item.  
- **Customer Name** – Name of the customer.  
- **Week** - Week number.  
- **Weekly Receipts** - expected quantity (in Lbs) from suppliers for the corresponding weeks  
- **MOQ** - Minimum ordered quantity. This value will be 35000 Lbs accross all suppliers.  
- **Total Containers** - Total weekly receipt containers  

**Total Containers = weekly receipts / MOQ**

---

# On Water Container Matrix {#on-water-container-matrix}

**Description:** Shows the current number of containers on water.

## Rows and their visible meaning

### Item type – Categorized based on item name:


| Condition on item_name | Assigned Category |
|------------------------|-------------------|
| Contains CPD          | Cooked Shrimp     |
| Starts with VRPD      | Raw Shrimp        |
| Contains CSRPD        | Ring              |
| Equals VCEPI          | Cooked Shrimp     |
| Equals VREPI          | Raw Shrimp        |
| Anything else         | Fish              |

- **Item number** – Item identifier referred by customer.  
- **AZ SKU** – Internal Item identifier referred by AZGems.  
- **Item Name** – Name of the Item.  
- **Customer Name** – Name of the customer.  
- **Week** - Refers to the week number.  
- **On Water receipts** - Total number of quantity (Lbs) which are on water but expected to deliver to corresponding week.  
- **MOQ** - Minimum ordered quantity. This value will be 35000 Lbs across all suppliers.  
- **Total Containers** - Total on water containers  

**Total Containers = On Water receipts / MOQ**

---

# Total Container (Recommended) {#total-container-recommended}

**Description:** Refers to the number of containers that is required to fullfill the demands.

## Rows and their meaning

### Item type – Categorized based on item name:

| Condition on item_name | Assigned Category |
|------------------------|-------------------|
| Contains CPD          | Cooked Shrimp     |
| Starts with VRPD      | Raw Shrimp        |
| Contains CSRPD        | Ring              |
| Equals VCEPI          | Cooked Shrimp     |
| Equals VREPI          | Raw Shrimp        |
| Anything else         | Fish              |

- **Item number** – Item identifier referred by customer.  
- **AZ SKU** – Internal Item identifier referred by AZGems.  
- **Item Name** – Name of the Item.  
- **Customer Name** – Name of the customer.  
- **Week** - Refers to the week number.  
- **Incoming Recommendation** - Total number of quantity(Lbs) that are required on that weeks.  
- **MOQ** - Minimum ordered quantity. This value will be 35000 Lbs across all suppliers.  
- **Total Containers** - Total weekly receipt containers  

**Total Containers = Incoming Recommendation / MOQ**

---

# Weekly Planning Matrix {#weekly-planning-matrix}

**Description:** Detailed item-level (SKU-level) planning table showing exactly which items drive the recommended container and shipment numbers.

## Fixed columns (always visible on the left)

- **ITEM #** – Internal material or product code  
- **ITEM NAME** – Full description of the item  
- **TYPE** – Item category or classification  
- **MOQ** – Minimum Ordered Quantity  

---

## Key metric {#key-metric}

- **Forecast** - Represents the customer demand forecast per week, expressed in quantity(lbs).  
- **Open Orders** – Represents confirmed orders that have been placed but not yet delivered.  
- **WHI quantity** - Represents the current on-hand inventory quantity available in the warehouse (in-hand stock).  
- **Weekly Receipts** - Represents the quantity expected to be received during a specific week from suppliers.  
- **On Water Receipts** - Represents the quantity currently in transit (on water) expected to arrive in a specific week (Bill status = ‘Draft’)  
- **Container on Water** - Represents the number of containers currently in transit:  
  **container on water = On-Water Receipts / 35000**  
- **Container Weekly** - Represents containers expected to arrive in a given week:  
  **Container Weekly = Weekly Receipts / 35000**  
- **Order Quantity**  
  Represents the calculated quantity to be ordered, based on projected demand, existing open orders, and current inventory position.  

  **Order Quantity = Forecast * 12 + (Open Order Quantity / Forecast) - WHI Quantity**

---

## Incoming Recommendation {#incoming-recommendation}

Determines the recommended incoming order quantity using container-level logic (35,000 lbs per container).  
Values Either 0 or Below Value Whichever Greater:

- When **order_quantity <= 35000**  
  → **CEIL(Order Quantity / 35000) * 35000**

- When **order_quantity - 35000 <= 35000 * 0.8**  
  → **FLOOR(Order Quantity / 35000) * 35000**

- When **order_quantity - 35000 > 35000 * 0.8**  
  → **CEIL(Order Quantity / 35000) * 35000**

---

## Container Incoming Recommendation {#container-incoming-recommendation}

**Container Incoming Recommendation = Incoming Recommendation / 35,000**

---

## Net Quantity {#net-quantity}

Represents the ending inventory quantity for the current week:

**Net Quantity = WHI Quantity + Weekly Receipts − (Open Orders or Forecast)**  
This Net Quantity becomes next week's WHI Quantity.

---

## WOS {#wos}

Represents the number of weeks the available inventory can support future demand:

**WOS = Net Quantity / Forecast**

# Contact Support {#contact-support}

The Contact Support screen allows users to report issues or request assistance from the support team.

## Issue Summary
A short title describing the problem. Use this field to briefly state what the issue is about.

## Description / Details
A detailed explanation of the issue. Include:

- Steps to reproduce the issue  
- Expected behavior vs. actual behavior  
- Any additional context that may help the support team  

## Screenshots / Images (Optional)
Allows users to upload supporting images to help explain the issue.

- Supported formats: PNG, JPG, JPEG, GIF, WEBP  
- Maximum file size: 5 MB per image  
- Up to 5 images can be uploaded  

## Actions
**Submit Request** – Sends the support request to the support team for review and follow-up.  
**Cancel** – Closes the form without submitting the request.

`;

export const MOCK_DOCUMENTATION_ALERTS = `# Alert Management

## Alert Types & Configuration {#alert-management}

### 1. Alert Types {#alert-types}

**Inventory status** – Indicates the current inventory health based on Weeks of Supply (WOS). The status reflects whether inventory levels fall into Red, Orange or Customer Recommendation risk states.

**Shipment Issues** – Represents a predictive, statistical evaluation of whether a shipment is likely to be delayed, based on historical patterns and current shipment data.

---

### 2. Recipients {#recipients}

Shows the list of alert recipients.

**Input Type** – A toggle that allows selection of the alert delivery channel, either WhatsApp or Email.

**Recipient Fields** – Input fields for entering email addresses or WhatsApp numbers. Multiple recipients are supported.

**Add Button** – Allows users to add additional recipients to the alert list.

---

### 3. Threshold Configuration {#threshold-configuration}

#### a. Red Alert

If **All Item Numbers** is selected along with one or more specific item numbers, the configured rule will apply to all items **except** the explicitly selected item numbers. The selected item numbers will follow their own individual rule configurations.

Configure threshold value for Red Alert (currently **0 to 3** inclusively).

- **Customer** → Dropdown to select the customer for the rule.  
- **Item number** → Dropdown used to select the applicable item number.  
- **Min Red (WOS)** → Lower bound of the WOS range that triggers a Red Alert.  
- **Max Red (WOS)** → Upper bound of the WOS range that triggers a Red Alert.  
- **Add button** → Allows users to create and apply multiple alert rules.

---

#### b. Orange Alert

If **All Item Numbers** is selected along with one or more specific item numbers, the configured rule will apply to all items **except** the explicitly selected item numbers. The selected item numbers will follow their own individual rule configurations.

Configure threshold value for Orange Alert (currently **4 to 7** inclusively).

- **Customer** → Dropdown used to select the customer for whom the rule applies.  
- **Item number** → Dropdown used to select the applicable item number.  
- **Min Orange (WOS)** → Lower bound of the WOS range that triggers an Orange Alert.  
- **Max Orange (WOS)** → Upper bound of the WOS range that triggers an Orange Alert.  
- **Add button** → Allows users to create and apply multiple alert rules.

---

#### c. Customer Recommendation Alert

If **All Item Numbers** is selected along with one or more specific item numbers, the configured rule will apply to all items **except** the explicitly selected item numbers. The selected item numbers will follow their own individual rule configurations.

Configure threshold value for Customer Recommendation Alert (currently **8 to 12** inclusively). Customer can set the value to any number they want to get alert as it’s for the customer.

- **Customer** → Dropdown used to select the customer for whom the rule applies (currently Walmarts).  
- **Item number** → Dropdown used to select the applicable item number.  
- **Min customer recommendation (WOS)** → Lower bound of the WOS range that triggers a Customer Recommendation Alert.  
- **Max customer recommendation (WOS)** → Upper bound of the WOS range that triggers a Customer Recommendation Alert.  
- **Add button** → Allows users to create and apply multiple alert rules.

---

## System Alerts Log (Active & Historical Alerts) {#system-alerts}

### Table Columns

**Severity** – Indicates the level of importance:  
- **Critical (Red Alert)** – High-priority issues requiring immediate attention  
- **Critical (Orange Alert)** – Moderate-priority issues that may soon require action  
- **Warning (Shipment Issues Alert)** – Potential shipment-related risks or delays  
- **Warning (Customer Recommendation Alert)** – Advisory notifications or customer-specific recommendations  

**Details** – Complete description explaining the condition that triggered the alert.

**Forecast Year-Week Number** – The year and week for which the alert was generated.

**Time** – Timestamp indicating when the alert was created.

**Actions** – Action controls available for each alert entry:  
- **Show AI Analysis** – Displays an AI-generated natural-language explanation of the alert.  
- **Acknowledge** – Indicates that the alert has been reviewed and appropriate action has been taken.

---

### Sample Alert Entries Visible

| Severity | Type             | Stage         | Details (partial)   | Year Week Number | SKU  | Time                  | Actions                          |
|---------|------------------|---------------|----------------------|------------------|------|------------------------|----------------------------------|
| Critical | Inventory status | RED ALERT     | Details of the alert | 202545           | 2100 | Dec 1 2024, 14:32     | View & Acknowledge / Acknowledge |
| Critical | Inventory status | ORANGE ALERT  | Details of the alert | 202545           | 2100 | Dec 1 2024, 13:15     | View & Acknowledge / Acknowledge |


# Contact Support {#contact-support}

The Contact Support screen allows users to report issues or request assistance from the support team.

## Issue Summary
A short title describing the problem. Use this field to briefly state what the issue is about.

## Description / Details
A detailed explanation of the issue. Include:

- Steps to reproduce the issue  
- Expected behavior vs. actual behavior  
- Any additional context that may help the support team  

## Screenshots / Images (Optional)
Allows users to upload supporting images to help explain the issue.

- Supported formats: PNG, JPG, JPEG, GIF, WEBP  
- Maximum file size: 5 MB per image  
- Up to 5 images can be uploaded  

## Actions
**Submit Request** – Sends the support request to the support team for review and follow-up.  
**Cancel** – Closes the form without submitting the request.
`;
