// Utility functions for building Cube.js queries for alerts

export interface CubeAlertQuery {
  dimensions: string[];
  order: Record<string, string>;
  filters: Array<{
    member: string;
    operator: string;
    values: string[];
  }>;
}

export interface CubeAlertCountQuery {
  order: Record<string, string>;
  filters: Array<{
    member: string;
    operator: string;
    values: string[];
  }>;
  measures: string[];
}

// Base dimensions for alert queries
export const ALERT_DIMENSIONS = [
  "ANOMALY_NUMBER.title",
  "ANOMALY_NUMBER.status",
  "ANOMALY_NUMBER.anomaly_type",
  "ANOMALY_NUMBER.anomaly_root_cause",
  "ANOMALY_NUMBER.lot_number",
  "ANOMALY_NUMBER.customer_po",
  "ANOMALY_NUMBER.anomaly_severity",
  "ANOMALY_NUMBER.process_stage",
  "ANOMALY_NUMBER.message",
  "ANOMALY_NUMBER.sku",
];

// Base filters for active alerts
export const ACTIVE_ALERT_FILTER = {
  member: "ANOMALY_NUMBER.status",
  operator: "equals",
  values: ["ACTIVE"],
};

// Build query for alerts by lot number
export const buildAlertsByLotQuery = (lotNumber: string): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.lot_number",
      operator: "equals",
      values: [lotNumber],
    },
  ],
});

// Build query for alert count by lot number
export const buildAlertCountByLotQuery = (
  lotNumber: string
): CubeAlertCountQuery => ({
  order: {
    "ANOMALY_NUMBER.created_at": "asc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.lot_number",
      operator: "equals",
      values: [lotNumber],
    },
  ],
  measures: ["ANOMALY_NUMBER.total_records"],
});

// Build query for alerts by customer PO
export const buildAlertsByCustomerPOQuery = (
  customerPO: string
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.customer_po",
      operator: "equals",
      values: [customerPO],
    },
  ],
});

// Build query for alert count by customer PO
export const buildAlertCountByCustomerPOQuery = (
  customerPO: string
): CubeAlertCountQuery => ({
  order: {
    "ANOMALY_NUMBER.created_at": "asc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.customer_po",
      operator: "equals",
      values: [customerPO],
    },
  ],
  measures: ["ANOMALY_NUMBER.total_records"],
});

// Build query for all active alerts
export const buildActiveAlertsQuery = (): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [ACTIVE_ALERT_FILTER],
});

// Build query for alerts by severity
export const buildAlertsBySeverityQuery = (
  severity: "high" | "medium" | "low"
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.anomaly_severity",
      operator: "equals",
      values: [severity.toUpperCase()],
    },
  ],
});

// Build query for alerts by process stage
export const buildAlertsByProcessStageQuery = (
  processStage: string
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.process_stage",
      operator: "equals",
      values: [processStage],
    },
  ],
});

// Build query for alerts by anomaly type
export const buildAlertsByAnomalyTypeQuery = (
  anomalyType: string
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.anomaly_type",
      operator: "equals",
      values: [anomalyType],
    },
  ],
});

// Build query for alerts with date range
export const buildAlertsByDateRangeQuery = (
  startDate: string,
  endDate: string
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [
    ACTIVE_ALERT_FILTER,
    {
      member: "ANOMALY_NUMBER.created_at",
      operator: "inDateRange",
      values: [startDate, endDate],
    },
  ],
});

// Build complex query with multiple filters
export const buildComplexAlertQuery = (
  filters: Array<{
    member: string;
    operator: string;
    values: string[];
  }>
): CubeAlertQuery => ({
  dimensions: ALERT_DIMENSIONS,
  order: {
    "ANOMALY_NUMBER.total_records": "desc",
  },
  filters: [ACTIVE_ALERT_FILTER, ...filters],
});

// Helper function to execute Cube.js query
export const executeCubeQuery = async (
  query: CubeAlertQuery | CubeAlertCountQuery
): Promise<any> => {
  const response = await fetch(
    "https://cube.ideaboxai.com/cubejs-api/v1/load",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query }),
    }
  );

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
};

// Helper function to get alert count from query result
export const getAlertCount = (data: any[]): number => {
  return data[0]?.["ANOMALY_NUMBER.total_records"] || 0;
};

// Helper function to validate lot number format
export const isValidLotNumber = (lotNumber: string): boolean => {
  // Add your lot number validation logic here
  return lotNumber.length > 0 && /^[A-Z0-9-]+$/.test(lotNumber);
};

// Helper function to validate customer PO format
export const isValidCustomerPO = (customerPO: string): boolean => {
  // Add your customer PO validation logic here
  return customerPO.length > 0 && /^[A-Z0-9]+$/.test(customerPO);
};
