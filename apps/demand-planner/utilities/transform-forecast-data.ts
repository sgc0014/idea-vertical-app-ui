import {
  ForecastData,
  WeekData,
} from "@/components/workbench/forecasting-table";
import { ForecastDataItem } from "@/hooks/data-fetching/useForecastData";

/**
 * Transforms API forecast data into the format expected by ForecastingTable
 * @param apiData Array of forecast data items from API
 * @param weeks Array of week data for the table headers
 * @returns Transformed ForecastData array
 */
export function transformForecastData(
  apiData: ForecastDataItem[],
  weeks: WeekData[]
): ForecastData[] {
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
    (item) => "Curr_Repl_Instock" in item || "curr_repl_instock" in item
  );
  // Check if Curr_Repl_Instock exists in any item
  const hasCustomerItemNumber = apiData.some(
    (item) => "customer_item_number" in item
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
    (item) => "weekly_sales" in item || "Weekly_Sales" in item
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

  const result: ForecastData[] = [
    {
      metric: "Historical Forecast",
      weeks: historicalForecastWeeks,
    },
    {
      metric: "Source Forecast",
      weeks: sourceForecastWeeks,
    },
    {
      metric: "Actual Demand",
      weeks: actualDemandWeeks,
    },
    {
      metric: "System Forecast",
      weeks: systemForecastWeeks,
    },

    {
      metric: "Safety Stock",
      weeks: safetyStockWeeks,
    },
    {
      metric: "Adjustment",
      weeks: adjustmentWeeks,
    },
    {
      metric: "Final Forecast",
      weeks: finalForecastWeeks,
      highlight: true,
    },
    {
      metric: "Frozen",
      weeks: frozenWeeks,
    },
    {
      metric: "Promotion",
      weeks: promotionWeeks,
    },
    {
      metric: "Notes",
      weeks: notesWeeks,
    },
  ];

  // Add optional fields if they exist (after Final Forecast)
  const finalForecastIndex = result.findIndex(
    (item) => item.metric === "Final Forecast"
  );
  let insertIndex =
    finalForecastIndex !== -1 ? finalForecastIndex + 1 : result.length;

  if (hasWeeklySales) {
    result.splice(insertIndex, 0, {
      metric: "Weekly sales",
      weeks: weeklySalesWeeks,
    });
    insertIndex++; // Adjust index for next insertion
  }

  if (hasCurrReplInstock) {
    result.splice(insertIndex, 0, {
      metric: "Replenish in stock (%)",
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
  return result;
}

/**
 * Generates WeekData array from API forecast data
 * Extracts unique week numbers and creates WeekData objects
 * Preserves the order of data as received from the API
 */
export function generateWeeksFromApiData(
  apiData: ForecastDataItem[],
  baseDate?: Date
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
