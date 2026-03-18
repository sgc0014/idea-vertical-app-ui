import {
  ForecastData,
  WeekData,
} from "@/components/workbench/forecasting-table";
import { ForecastDataItem } from "@/hooks/data-fetching/useForecastData";

export interface TableColumnConfig {
  historical_table: Record<string, string>;
  future_table: Record<string, string>;
}

type TableType = "historical" | "future";

/**
 * Default metric names keyed by their API/config key.
 * Used as fallback when no table_config is provided.
 */
const DEFAULT_METRIC_NAMES: Record<string, string> = {
  historical_forecast: "Historical Forecast",
  source_forecast: "Source Forecast",
  demand: "Actual Demand",
  system_forecast: "System Forecast",
  safety_stock: "Safety Stock",
  final_forecast: "Final Forecast",
  notes: "Notes",
  seasonality: "Seasonality",
  promotion: "Promotion",
  adjustments: "Adjustment/ Coverage",
  holiday_weights: "Holiday Weights",
  number_of_holidays: "Number of Holidays",
  promotion_weights: "Promotion Weights",
  weekly_sales: "Weekly Sales",
  Curr_Repl_Instock:"Replenish in Stock (%)",
};

/**
 * Resolves a display name for a given config key from table_config,
 * falling back to the built-in default.
 */
function resolveMetricName(
  key: string,
  configMap: Record<string, string> | undefined,
): string {
  if (configMap && key in configMap) return configMap[key];
  if (key in DEFAULT_METRIC_NAMES) return DEFAULT_METRIC_NAMES[key];
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Transforms API forecast data into the format expected by ForecastingTable
 * @param apiData Array of forecast data items from API
 * @param weeks Array of week data for the table headers
 * @param tableConfig Optional table column name configuration from demand source
 * @param tableType Which table type to use for config lookup
 * @returns Transformed ForecastData array
 */
export function transformForecastData(
  apiData: ForecastDataItem[],
  weeks: WeekData[],
  tableConfig?: TableColumnConfig,
  tableType: TableType = "historical",
): ForecastData[] {
  const configMap = tableConfig
    ? tableType === "historical"
      ? tableConfig.historical_table
      : tableConfig.future_table
    : undefined;
  // Create a map of yr_wk_number to data for quick lookup
  // This ensures we can find data regardless of API data order
  const weekDataMapByYrWk = new Map<string, ForecastDataItem>();
  apiData.forEach((item) => {
    weekDataMapByYrWk.set(item.yr_wk_number, item);
  });

  // Create a map of normalized week key (W1, W2, etc.) to data
  // Use the weeks array order (which preserves API order) to ensure correct mapping
  const weekDataMap = new Map<string, ForecastDataItem>();
  weeks.forEach((week) => {
    if (week.yr_wk_number) {
      const item = weekDataMapByYrWk.get(week.yr_wk_number);
      if (item) {
        weekDataMap.set(week.week, item);
      }
    }
  });

  // Initialize weeks object for each metric
  const initializeWeeks = () => {
    const weeksObj: {
      [key: string]: string | number | { value: number; version?: string };
    } = {};
    weeks.forEach((week) => {
      weeksObj[week.week] = 0;
    });
    return weeksObj;
  };

  // Historical Forecast - not in API, return zeros
  const historicalForecastWeeks = initializeWeeks();

  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    const historicalForecast = item?.historical_forecast;
    historicalForecastWeeks[week.week] =
      historicalForecast != null ? Math.round(historicalForecast) : 0;
  });
  const sourceForecastWeeks = initializeWeeks();

  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    const sourceForecast = item?.source_forecast;
    sourceForecastWeeks[week.week] =
      sourceForecast != null ? Math.round(sourceForecast) : 0;
  });

  // Actual Demand - not in API, return zeros
  // Safety Stock - from API
  const actualDemandWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    actualDemandWeeks[week.week] = item?.demand ?? 0;
  });

  // System Forecast - from API
  const systemForecastWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    if (item) {
      systemForecastWeeks[week.week] = {
        value: item.system_forecast,
        version: `v${week.week}`,
      };
    } else {
      systemForecastWeeks[week.week] = 0;
    }
  });

  // Final Forecast - from API
  const finalForecastWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    finalForecastWeeks[week.week] = item?.final_forecast ?? 0;
  });

  // Safety Stock - from API
  const safetyStockWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    safetyStockWeeks[week.week] = item?.safety_stock ?? 0;
  });

  // Adjustment - from API
  const adjustmentWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    const adjustment = item?.adjustments ?? 0;
    adjustmentWeeks[week.week] =
      adjustment === 0
        ? "-"
        : adjustment >= 0
          ? `+${adjustment}`
          : `${adjustment}`;
  });

  // Frozen - from API (is_locked)
  const frozenWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    frozenWeeks[week.week] = item?.is_locked ? "Frozen" : "-";
  });

  // Promotion - from API
  const promotionWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    promotionWeeks[week.week] = item?.promotions ? "Promotion" : "-";
  });

  // Notes - from API
  const notesWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  weeks.forEach((week) => {
    const item = weekDataMap.get(week.week);
    notesWeeks[week.week] = item?.notes && item.notes.trim() ? item.notes : "-";
  });

  // Check if Curr_Repl_Instock exists in any item
  const hasCurrReplInstock = apiData.some(
    (item) => "Curr_Repl_Instock" in item || "curr_repl_instock" in item,
  );
  // Check if Curr_Repl_Instock exists in any item
  const hasCustomerItemNumber = apiData.some(
    (item) => "customer_item_number" in item,
  );
  const hasCustomerItemName = apiData.some((item) => "item_name" in item);
  const customerItemNumberWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasCustomerItemNumber) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      customerItemNumberWeeks[week.week] = item?.customer_item_number ?? 0;
    });
  }
  const customerItemNameWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasCustomerItemName) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      customerItemNameWeeks[week.week] = item?.item_name ?? "-";
    });
  }
  const hasSKU = apiData.some((item) => "sku" in item);
  const skuWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasSKU) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      skuWeeks[week.week] = item?.sku ?? "-";
    });
  }

  const hasRepleshment = apiData.some((item) => "Replenishment" in item);
  const replenishmentWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasRepleshment) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      replenishmentWeeks[week.week] = item?.Replenishment ?? "-";
    });
  }
  const hasSeasonality = apiData.some((item) => "Seasonality" in item);
  const seasonalityWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasSeasonality) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      seasonalityWeeks[week.week] = item?.Seasonality ?? "-";
    });
  }
  const hasAvg13WeekAverageSales = apiData.some(
    (item) => "avg_13_week_sales" in item,
  );
  const avg13WeekAverageSalesWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasAvg13WeekAverageSales) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      avg13WeekAverageSalesWeeks[week.week] = item?.avg_13_week_sales ?? "-";
    });
  }

  const hasAvg52WeekFcst = apiData.some((item) => "avg_52_week_fcst" in item);
  const avg52WeekFcstWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasAvg52WeekFcst) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      avg52WeekFcstWeeks[week.week] = item?.avg_52_week_fcst ?? "-";
    });
  }

  const hasStoreCount = apiData.some((item) => "store_count" in item);
  const storeCountWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasStoreCount) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      storeCountWeeks[week.week] = item?.store_count ?? "-";
    });
  }

  const hasAvgUSWeek = apiData.some((item) => "avg_u_s_wk" in item);
  const avgUSWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasStoreCount) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      avgUSWeeks[week.week] = item?.avg_u_s_wk ?? "-";
    });
  }
  const hasAdjustmentUSWeek = apiData.some((item) => "adj_u_s_wk" in item);
  const adjustmentUSWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasStoreCount) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      adjustmentUSWeeks[week.week] = item?.adj_u_s_wk ?? "-";
    });
  }

  const hasHolidayWeights = apiData.some((item) => "holiday_weights" in item);
  const holidayWeightsWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasHolidayWeights) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      holidayWeightsWeeks[week.week] = item?.holiday_weights ?? 0;
    });
  }

  const hasNumberOfHolidays = apiData.some(
    (item) => "number_of_holidays" in item,
  );
  const numberOfHolidaysWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasNumberOfHolidays) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      numberOfHolidaysWeeks[week.week] = item?.number_of_holidays ?? 0;
    });
  }

  const hasPromotionWeights = apiData.some(
    (item) => "promotion_weights" in item,
  );
  const promotionWeightsWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasPromotionWeights) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      promotionWeightsWeeks[week.week] = item?.promotion_weights ?? 0;
    });
  }

  const currReplInstockWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasCurrReplInstock) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      const value =
        (item as any)?.Curr_Repl_Instock ?? (item as any)?.curr_repl_instock;
      currReplInstockWeeks[week.week] = value ?? 0;
    });
  }

  // Check if weekly_sales exists in any item
  const hasWeeklySales = apiData.some(
    (item) => "weekly_sales" in item || "Weekly_Sales" in item,
  );
  const weeklySalesWeeks: {
    [key: string]: string | number | { value: number; version?: string };
  } = {};
  if (hasWeeklySales) {
    weeks.forEach((week) => {
      const item = weekDataMap.get(week.week);
      const value = (item as any)?.weekly_sales ?? (item as any)?.Weekly_Sales;
      weeklySalesWeeks[week.week] = value ?? 0;
    });
  }

  // Build adjustment rows: "adjustments" is always present, plus adjustment_0..N from config
  const adjustmentRowKeys: string[] = ["adjustments"];
  if (configMap) {
    Object.keys(configMap)
      .filter((k) => /^adjustment_\d+$/.test(k))
      .sort((a, b) => {
        const numA = parseInt(a.split("_").pop()!, 10);
        const numB = parseInt(b.split("_").pop()!, 10);
        return numA - numB;
      })
      .forEach((k) => adjustmentRowKeys.push(k));
  }
  const adjustmentRows: ForecastData[] = adjustmentRowKeys.map((adjKey) => ({
    metric: resolveMetricName(adjKey, configMap),
    configKey: adjKey,
    weeks: { ...adjustmentWeeks },
  }));

  const result: ForecastData[] = [
    {
      metric: resolveMetricName("historical_forecast", configMap),
      configKey: "historical_forecast",
      weeks: historicalForecastWeeks,
    },
    {
      metric: resolveMetricName("source_forecast", configMap),
      configKey: "source_forecast",
      weeks: sourceForecastWeeks,
    },
    {
      metric: resolveMetricName("demand", configMap),
      configKey: "demand",
      weeks: actualDemandWeeks,
    },
    {
      metric: resolveMetricName("system_forecast", configMap),
      configKey: "system_forecast",
      weeks: systemForecastWeeks,
    },

    {
      metric: resolveMetricName("safety_stock", configMap),
      configKey: "safety_stock",
      weeks: safetyStockWeeks,
    },

    {
      metric: resolveMetricName("final_forecast", configMap),
      configKey: "final_forecast",
      weeks: finalForecastWeeks,
      highlight: true,
    },
    {
      metric: "Frozen",
      configKey: "frozen",
      weeks: frozenWeeks,
    },
    {
      metric: resolveMetricName("promotion", configMap),
      configKey: "promotion",
      weeks: promotionWeeks,
    },
    {
      metric: resolveMetricName("notes", configMap),
      configKey: "notes",
      weeks: notesWeeks,
    },
  ];

  // Insert adjustment rows right before Final Forecast
  const finalForecastMetric = resolveMetricName("final_forecast", configMap);
  if (adjustmentRows.length > 0) {
    const ffIdx = result.findIndex(
      (item) => item.metric === finalForecastMetric,
    );
    if (ffIdx !== -1) {
      result.splice(ffIdx, 0, ...adjustmentRows);
    } else {
      result.push(...adjustmentRows);
    }
  }

  // Add optional fields if they exist (after Final Forecast)
  const finalForecastIndex = result.findIndex(
    (item) => item.metric === finalForecastMetric,
  );
  let insertIndex =
    finalForecastIndex !== -1 ? finalForecastIndex + 1 : result.length;

  if (hasWeeklySales) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("weekly_sales", configMap),
      configKey: "weekly_sales",
      weeks: weeklySalesWeeks,
    });
    insertIndex++; // Adjust index for next insertion
  }

  if (hasCurrReplInstock) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("replenish_in_stock", configMap),
      configKey: "replenish_in_stock",
      weeks: currReplInstockWeeks,
    });
  }

  if (hasCustomerItemNumber) {
    result.splice(insertIndex, 0, {
      metric: "Customer Item Number",
      weeks: customerItemNumberWeeks,
    });
  }
  if (hasCustomerItemName) {
    result.splice(insertIndex, 0, {
      metric: "Customer Item Name",
      weeks: customerItemNameWeeks,
    });
  }
  if (hasSKU) {
    result.splice(insertIndex, 0, {
      metric: "SKU",
      weeks: skuWeeks,
    });
  }

  if (hasSeasonality) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("seasonality", configMap),
      weeks: seasonalityWeeks,
    });
  }
  if (hasAvg13WeekAverageSales) {
    result.splice(insertIndex, 0, {
      metric: "13 Week Average Sales",
      weeks: avg13WeekAverageSalesWeeks,
    });
  }
  if (hasAvg52WeekFcst) {
    result.splice(insertIndex, 0, {
      metric: "52 Week Forecast",
      weeks: avg52WeekFcstWeeks,
    });
  }
  if (hasRepleshment) {
    result.splice(insertIndex, 0, {
      metric: "Replenishment",
      weeks: replenishmentWeeks,
    });
  }
  if (hasStoreCount) {
    result.splice(insertIndex, 0, {
      metric: "Store Count",
      weeks: storeCountWeeks,
    });
  }
  if (hasAvgUSWeek) {
    result.splice(insertIndex, 0, {
      metric: "Avg US Week",
      weeks: avgUSWeeks,
    });
  }
  if (hasAdjustmentUSWeek) {
    result.splice(insertIndex, 0, {
      metric: "Adjustment US Week",
      weeks: adjustmentUSWeeks,
    });
  }
  if (hasHolidayWeights) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("holiday_weights", configMap),
      configKey: "holiday_weights",
      weeks: holidayWeightsWeeks,
    });
  }
  if (hasNumberOfHolidays) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("number_of_holidays", configMap),
      configKey: "number_of_holidays",
      weeks: numberOfHolidaysWeeks,
    });
  }
  if (hasPromotionWeights) {
    result.splice(insertIndex, 0, {
      metric: resolveMetricName("promotion_weights", configMap),
      configKey: "promotion_weights",
      weeks: promotionWeightsWeeks,
    });
  }
  return result;
}

/**
 * Generates WeekData array from API forecast data
 * Extracts unique week numbers and creates WeekData objects
 * Preserves the order of data as received from the API
 */
export function generateWeeksFromApiData(
  apiData: ForecastDataItem[],
  baseDate?: Date,
): WeekData[] {
  if (apiData.length === 0) {
    return [];
  }

  // Preserve order by tracking first occurrence of each yr_wk_number
  const weekMap = new Map<string, ForecastDataItem>();
  const weekOrder: string[] = [];

  apiData.forEach((item) => {
    if (!weekMap.has(item.yr_wk_number)) {
      weekMap.set(item.yr_wk_number, item);
      weekOrder.push(item.yr_wk_number);
    }
  });

  // Use week numbers in the order they appear in the API data
  const weekNumbers = weekOrder;
  // Parse week numbers and generate WeekData
  const weeks: WeekData[] = weekNumbers.map((yrWkNumber, index) => {
    // Extract week number for display (W1, W2, W3, etc.)
    // Use sequential numbering based on sorted order
    const weekNum = index + 1;

    // Try to parse date from yr_wk_number
    // Format: "202503" = year 2025, week 03
    let date: Date;
    const matchYYYYWW = yrWkNumber.match(/^(\d{4})(\d{2})$/);
    if (matchYYYYWW) {
      const year = parseInt(matchYYYYWW[1], 10);
      const weekNumFromApi = parseInt(matchYYYYWW[2], 10);
      // Calculate date from year and week number
      // Week 1 starts on January 1st of that year
      const jan1 = new Date(year, 0, 1);
      const daysToAdd = (weekNumFromApi - 1) * 7;
      date = new Date(jan1);
      date.setDate(jan1.getDate() + daysToAdd);
    } else {
      // Fallback: use baseDate or default, then add weeks based on index
      date = baseDate ? new Date(baseDate) : new Date(2026, 0, 7);
      date.setDate(date.getDate() + index * 7);
    }

    // Check if this week is locked from the API data
    const weekData = weekMap.get(yrWkNumber);
    const isLocked = weekData?.is_locked ?? false;
    const isCurrent = index === 0;

    return {
      week: `W${weekNum}`,
      yr_wk_number: yrWkNumber,
      isCurrent,
      isLocked,
    };
  });

  return weeks;
}
