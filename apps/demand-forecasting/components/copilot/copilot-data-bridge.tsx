import { useState, useEffect, useCallback, useMemo } from "react";
import { useCopilotReadable, useCopilotAction } from "@copilotkit/react-core";
import { useCopilotDataCapture } from "@/hooks/use-copilot-data-capture";
import { useCopilotDataStore } from "@/lib/copilot-data-store";
import { ChartRenderer } from "@/components/charts/chart-renderer";
import { getAuthToken } from "@workspace/shared-lib/auth";
import {
  useCopilotUIActions,
  useCopilotAlertActions,
} from "@/components/copilot/copilot-ui-actions";

/**
 * Hook that scrapes visible dashboard metrics from the DOM.
 * Cube queries bypass React Query, so we read rendered values instead.
 */
function useDashboardMetrics() {
  const [metrics, setMetrics] = useState<string>("");

  const scrape = useCallback(() => {
    const main = document.querySelector("main");
    if (!main) return;

    const cards: Record<string, string> = {};

    // Scrape KPI metric cards (number + label pattern)
    main.querySelectorAll("[class*='card'], [class*='Card'], [class*='metric'], [class*='Metric']").forEach((el) => {
      const text = el.textContent?.trim() || "";
      if (text && text.length < 200 && text.length > 3) {
        const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length >= 2) {
          const label = lines.find((l) => /[a-zA-Z]{3,}/.test(l)) || lines[lines.length - 1];
          const value = lines.find((l) => /\d/.test(l)) || lines[0];
          if (label && value) cards[label] = value;
        }
      }
    });

    // Fallback: scrape headings + adjacent values
    if (Object.keys(cards).length === 0) {
      main.querySelectorAll("h2, h3, h4").forEach((heading) => {
        const section = heading.closest("div");
        if (section) {
          const text = section.textContent?.trim() || "";
          if (text.length < 500 && text.length > 5) {
            cards[heading.textContent?.trim() || "section"] = text;
          }
        }
      });
    }

    // Scrape table data (first 10 rows)
    const tables: string[] = [];
    main.querySelectorAll("table").forEach((table) => {
      const headers = Array.from(table.querySelectorAll("th")).map((th) => th.textContent?.trim() || "");
      const rows = Array.from(table.querySelectorAll("tbody tr")).slice(0, 10);
      if (headers.length > 0 && rows.length > 0) {
        const rowData = rows.map((row) => {
          const cells = Array.from(row.querySelectorAll("td")).map((td) => td.textContent?.trim() || "");
          return Object.fromEntries(headers.map((h, i) => [h, cells[i] || ""]));
        });
        tables.push(JSON.stringify({ headers, rows: rowData }));
      }
    });

    const result = JSON.stringify({ dashboardMetrics: cards, tables: tables.slice(0, 3) });
    if (result !== metrics) setMetrics(result);
  }, [metrics]);

  useEffect(() => {
    // Scrape after initial render and periodically
    const timer = setInterval(scrape, 5000);
    const initial = setTimeout(scrape, 3000);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, [scrape]);

  return metrics;
}

/**
 * Renderless component that bridges captured network data to CopilotKit context
 * and registers frontend actions for chart/table rendering.
 */
export function CopilotDataBridge() {
  // Register UI interaction actions (navigation, filters, refresh)
  useCopilotUIActions();
  useCopilotAlertActions();

  // Pass auth token to backend so it can make Cube.js API calls on behalf of the user
  useCopilotReadable({
    description: "__auth_token__",
    value: getAuthToken() || "",
  });

  // Start capturing all React Query network responses
  useCopilotDataCapture();

  // Feed captured data as readable context to the copilot
  const snapshot = useCopilotDataStore((s) => s.getSnapshot());

  useCopilotReadable({
    description:
      "Current application data from API responses including forecasting detail data for all visible SKUs. " +
      "Contains week-by-week breakdown: Forecast, Open Orders, WHI Quantity, Weekly Receipts, " +
      "On Water Receipts, On Hold Quantity, Incoming Recommendation, Net Quantity, WOS (Weeks of Supply), " +
      "and WOS Status for each item — even for collapsed/minimized rows. " +
      "Use this data to answer user questions, generate charts, and create tables.",
    value: snapshot,
  });

  // Feed dashboard metrics scraped from the DOM (Cube data bypasses React Query)
  const dashboardMetrics = useDashboardMetrics();

  useCopilotReadable({
    description:
      "Dashboard KPI metrics and table data currently visible on screen. These are the actual rendered values from Cube queries including inventory levels, WOS metrics, shipment data, and forecasting tables.",
    value: dashboardMetrics,
  });

  // Compact per-SKU weekly metrics — bypasses the 50KB snapshot truncation
  // so the LLM can answer questions about ANY SKU's weekly data directly.
  const expandedResp = useCopilotDataStore((s) => s.responses["forecasting-expanded-data"]);
  const mainResp = useCopilotDataStore((s) => s.responses["forecasting-main-data"]);

  const compactSkuMetrics = useMemo(() => {
    if (!expandedResp?.data || !mainResp?.data) return "";
    const expanded = expandedResp.data as Record<string, any[]>;
    const main = mainResp.data as Array<any>;

    const skuData = main.map((item) => {
      const itemNumber = item.itemNumber;
      let weeks: any[] = [];
      for (const [key, data] of Object.entries(expanded)) {
        if (key.startsWith(`${itemNumber}-`)) {
          weeks = (data as any[])
            .sort((a: any, b: any) => Number(a.wm_yr_wk_nbr || a["WEEKWISE_CAL.wm_yr_wk_nbr"]) - Number(b.wm_yr_wk_nbr || b["WEEKWISE_CAL.wm_yr_wk_nbr"]))
            .map((w: any) => ({
              wk: w.wm_yr_wk_nbr ?? w["WEEKWISE_CAL.wm_yr_wk_nbr"],
              fc: w.forecast ?? w["WEEKWISE_CAL.forecast"],
              oo: w.open_order_quantity ?? w["WEEKWISE_CAL.open_order_quantity"],
              whi: w.whi_quantity ?? w["WEEKWISE_CAL.whi_quantity"],
              wr: w.weekly_receipts ?? w["WEEKWISE_CAL.weekly_receipts"],
              owr: w.on_water_receipts ?? w["WEEKWISE_CAL.on_water_receipts"],
              ir: w.incoming_recommendation ?? w["WEEKWISE_CAL.incoming_recommendation"],
              nq: w.net_quantity ?? w["WEEKWISE_CAL.net_quantity"],
              wos: w.wos ?? w["WEEKWISE_CAL.wos"],
              ws: w.wos_status ?? w["WEEKWISE_CAL.wos_status"],
            }));
          break;
        }
      }
      return {
        item: itemNumber,
        sku: item.sku,
        name: item.itemName,
        vendor: item.vendor,
        weeks,
      };
    });

    return JSON.stringify(skuData);
  }, [expandedResp, mainResp]);

  useCopilotReadable({
    description:
      "Per-SKU weekly metrics for ALL items on the current forecasting page. " +
      "Field key: wk=week (YYYYWW), fc=forecast, oo=open orders, whi=WHI quantity, " +
      "wr=weekly receipts, owr=on water receipts, ir=incoming recommendation, " +
      "nq=net quantity, wos=weeks of supply, ws=WOS status. " +
      "Use this data to answer ANY question about a SKU's weekly metrics.",
    value: compactSkuMetrics,
  });

  // Container matrix data: shipment, on-water, and recommendations by item type
  const shipmentMatrix = useCopilotDataStore((s) => s.responses["matrix-weekly-shipment"]);
  const onWaterMatrix = useCopilotDataStore((s) => s.responses["matrix-on-water"]);
  const recommendationsMatrix = useCopilotDataStore((s) => s.responses["matrix-recommendations"]);

  const compactMatrixData = useMemo(() => {
    const matrices: Record<string, unknown> = {};
    if (shipmentMatrix?.data) matrices.shipment = shipmentMatrix.data;
    if (onWaterMatrix?.data) matrices.onWater = onWaterMatrix.data;
    if (recommendationsMatrix?.data) matrices.recommendations = recommendationsMatrix.data;
    if (Object.keys(matrices).length === 0) return "";
    return JSON.stringify(matrices);
  }, [shipmentMatrix, onWaterMatrix, recommendationsMatrix]);

  useCopilotReadable({
    description:
      "Container matrix data by Item Type (Fish, Raw Shrimp, Cooked Shrimp, Ring) and week. " +
      "Three matrices: 'shipment' = Weekly Shipment Matrix (actual containers arriving each week from weekly receipts), " +
      "'onWater' = On Water Container Matrix (containers currently in ocean transit), " +
      "'recommendations' = Total Container Recommendations (recommended container orders to meet demand). " +
      "Each entry: t=item type, weeks=[{wk=YYYYWW, v=container count}]. " +
      "Use this to compare actual vs recommended, answer 'how many Fish containers in week 10', " +
      "or 'compare shipments vs on-water for Cooked Shrimp'.",
    value: compactMatrixData,
  });

  // Action: Structured matrix data lookup
  useCopilotAction({
    name: "getMatrixData",
    description:
      "Get container matrix data (shipments, on-water, recommendations) for a specific item type and/or week. " +
      "Use when the user asks about container counts, shipment numbers, on-water containers, " +
      "recommended containers, or wants to compare actual vs recommended by item type and week.",
    parameters: [
      {
        name: "itemType",
        type: "string",
        description: "Item type (e.g., Fish, Raw Shrimp, Cooked Shrimp, Ring). Optional — returns all if omitted.",
        required: false,
      },
      {
        name: "weekNumber",
        type: "string",
        description: "Week number in YYYYWW format (e.g., 202510). Optional — returns all weeks if omitted.",
        required: false,
      },
      {
        name: "matrixType",
        type: "string",
        description: "Which matrix: 'shipment', 'onWater', 'recommendations', or 'all'. Defaults to 'all'.",
        required: false,
      },
    ],
    handler: async ({
      itemType,
      weekNumber,
      matrixType,
    }: {
      itemType?: string;
      weekNumber?: string;
      matrixType?: string;
    }) => {
      const store = useCopilotDataStore.getState();
      const result: Record<string, unknown> = {};

      const matrices: Record<string, string> = {
        shipment: "matrix-weekly-shipment",
        onWater: "matrix-on-water",
        recommendations: "matrix-recommendations",
      };

      const selected =
        matrixType && matrixType !== "all"
          ? { [matrixType]: matrices[matrixType] }
          : matrices;

      for (const [name, key] of Object.entries(selected)) {
        if (!key) continue;
        const data = store.responses[key]?.data as
          | Array<{ t: string; weeks: Array<{ wk: string; v: number }> }>
          | undefined;
        if (!data) continue;

        let filtered = data;
        if (itemType) {
          filtered = data.filter((d) =>
            d.t.toLowerCase().includes(itemType.toLowerCase()),
          );
        }
        if (weekNumber) {
          filtered = filtered.map((d) => ({
            ...d,
            weeks: d.weeks.filter((w) =>
              String(w.wk).includes(weekNumber),
            ),
          }));
        }
        result[name] = filtered;
      }

      if (Object.keys(result).length === 0) {
        return JSON.stringify({
          error: "Matrix data not available. The dashboard matrices may not have loaded yet.",
        });
      }

      return JSON.stringify(result);
    },
  });

  // Action: List all available SKUs with basic info
  useCopilotAction({
    name: "listAvailableSkus",
    description:
      "List all SKUs currently visible on the forecasting table with their basic info (item number, SKU, item name, type, MOQ, vendor). " +
      "Call this first to see what SKUs are available before looking up weekly detail data.",
    parameters: [],
    handler: async () => {
      const store = useCopilotDataStore.getState();
      const storeKeys = Object.keys(store.responses);
      console.log("[listAvailableSkus] Store keys:", storeKeys);
      const mainData = store.responses["forecasting-main-data"];
      const expandedData = store.responses["forecasting-expanded-data"];
      console.log("[listAvailableSkus] mainData items:", Array.isArray(mainData?.data) ? (mainData.data as any[]).length : "N/A");
      console.log("[listAvailableSkus] expandedData keys:", expandedData?.data ? Object.keys(expandedData.data as object) : "N/A");
      if (mainData?.data) {
        return JSON.stringify(mainData.data);
      }
      return JSON.stringify({
        error: "No forecasting data available on this screen",
        storeKeys,
        hint: "The forecasting table may not have loaded yet. Available store keys are listed above.",
      });
    },
  });

  // Action: Get weekly detail data for a specific SKU
  useCopilotAction({
    name: "getSkuWeeklyData",
    description:
      "Get week-by-week detail data for a specific SKU or item number. Returns Forecast, Open Orders, " +
      "WHI Quantity, Weekly Receipts, On Water Receipts, On Hold Quantity, Incoming Recommendation, " +
      "Net Quantity, WOS (Weeks of Supply), and WOS Status for each week. " +
      "You MUST call this tool whenever the user asks about any weekly metric for any SKU. " +
      "Pass either the SKU number or item number.",
    parameters: [
      {
        name: "identifier",
        type: "string",
        description: "The SKU number or item number to look up",
        required: true,
      },
    ],
    handler: async ({ identifier }: { identifier: string }) => {
      const store = useCopilotDataStore.getState();

      // Debug: log all store keys so we can diagnose data availability
      const storeKeys = Object.keys(store.responses);
      console.log("[getSkuWeeklyData] Store keys:", storeKeys);

      // Get the expanded data cache and main data
      const expandedData = store.responses["forecasting-expanded-data"];
      const mainData = store.responses["forecasting-main-data"];

      console.log("[getSkuWeeklyData] mainData exists:", !!mainData?.data, "expandedData exists:", !!expandedData?.data);

      const allExpanded = (expandedData?.data as Record<string, any>) || {};
      const allMain = (mainData?.data as Array<any>) || [];

      const id = String(identifier).trim().toLowerCase();

      // If main data is available, search by SKU, item number, or name
      let matchedItem: any = null;
      if (allMain.length > 0) {
        // First try exact match, then partial/substring match
        matchedItem =
          allMain.find(
            (item: any) =>
              String(item.sku ?? "").toLowerCase() === id ||
              String(item.itemNumber ?? "").toLowerCase() === id,
          ) ||
          allMain.find(
            (item: any) =>
              String(item.sku ?? "").toLowerCase().includes(id) ||
              String(item.itemNumber ?? "").toLowerCase().includes(id) ||
              String(item.itemName ?? "").toLowerCase().includes(id),
          );
      }

      // Also search expanded data keys directly (format: "itemNumber-vendorId")
      let weeklyData = null;
      if (Object.keys(allExpanded).length > 0) {
        if (matchedItem) {
          // Search by matched item number
          const itemNumber = matchedItem.itemNumber;
          for (const [key, data] of Object.entries(allExpanded)) {
            if (key.startsWith(`${itemNumber}-`)) {
              weeklyData = data;
              break;
            }
          }
        }
        // Also try direct search on expanded data keys (in case main data doesn't have the item)
        if (!weeklyData) {
          for (const [key, data] of Object.entries(allExpanded)) {
            if (key.toLowerCase().includes(id)) {
              weeklyData = data;
              if (!matchedItem) {
                matchedItem = { itemNumber: key.split("-")[0], matchedVia: "expandedDataKey" };
              }
              break;
            }
          }
        }
        // Search inside expanded data rows for wm_item_nbr containing the identifier
        if (!weeklyData) {
          for (const [key, data] of Object.entries(allExpanded)) {
            const rows = Array.isArray(data) ? data : [];
            const match = rows.find((row: any) => {
              const itemNbr = String(row.wm_item_nbr ?? row["WEEKWISE_CAL.wm_item_nbr"] ?? "").toLowerCase();
              return itemNbr === id || itemNbr.includes(id);
            });
            if (match) {
              weeklyData = rows;
              if (!matchedItem) {
                matchedItem = { itemNumber: key.split("-")[0], matchedVia: "expandedDataRow" };
              }
              break;
            }
          }
        }
      }

      // No data sources available at all
      if (allMain.length === 0 && Object.keys(allExpanded).length === 0) {
        return JSON.stringify({
          error: "No forecasting data available yet. The dashboard may still be loading. Please wait a moment and try again.",
          storeKeys,
        });
      }

      // Item not found anywhere
      if (!matchedItem) {
        const availableItems = allMain.length > 0
          ? allMain.map((item: any) => ({
              sku: item.sku,
              itemNumber: item.itemNumber,
              itemName: item.itemName,
            }))
          : Object.keys(allExpanded).map((key) => ({ itemNumber: key.split("-")[0] }));
        return JSON.stringify({
          error: `SKU/item "${identifier}" not found`,
          availableItems,
        });
      }

      // Item found but no weekly data
      if (!weeklyData) {
        return JSON.stringify({
          item: matchedItem,
          weeklyData: null,
          message: "Item found but weekly detail data has not been loaded yet. The row may need to be expanded first.",
        });
      }

      return JSON.stringify({
        item: matchedItem,
        weeklyData,
      });
    },
  });

  // Action: Render an ECharts chart inline in the chat
  useCopilotAction({
    name: "renderChart",
    description:
      "Render an ECharts chart inline in the chat. Provide a valid ECharts option object as chartConfig.",
    parameters: [
      {
        name: "chartType",
        type: "string",
        description:
          "Type of chart: bar, line, pie, scatter, stacked_bar, area",
        required: true,
      },
      {
        name: "chartConfig",
        type: "object",
        description:
          "Complete ECharts option object with title, xAxis, yAxis, series, legend, tooltip, etc.",
        required: true,
      },
    ],
    handler: async ({ chartType, chartConfig }) => {
      return { chartType, chartConfig };
    },
    render: ({ args, status }) => {
      if (status === "complete" && args.chartConfig) {
        return (
          <div style={{ width: "100%", minHeight: 300 }}>
            <ChartRenderer
              chartType={args.chartType as string}
              chartConfig={args.chartConfig}
              style={{ height: "300px" }}
            />
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
          <span className="animate-spin">&#9696;</span> Generating chart...
        </div>
      );
    },
  });

  // Action: Render a data table inline in the chat
  useCopilotAction({
    name: "renderTable",
    description:
      "Render a data table inline in the chat. Provide column definitions and row data.",
    parameters: [
      {
        name: "columns",
        type: "object[]",
        description:
          'Array of column definitions, each with "header" (display name) and "accessorKey" (data field key)',
        required: true,
      },
      {
        name: "data",
        type: "object[]",
        description: "Array of row data objects matching the column accessorKeys",
        required: true,
      },
      {
        name: "title",
        type: "string",
        description: "Optional title for the table",
        required: false,
      },
    ],
    handler: async ({ columns, data, title }) => {
      return { columns, data, title };
    },
    render: ({ args, status }) => {
      if (status === "complete" && args.columns && args.data) {
        const columns = args.columns as Array<{
          header: string;
          accessorKey: string;
        }>;
        const data = args.data as Array<Record<string, unknown>>;
        const title = args.title as string | undefined;

        return (
          <div className="w-full overflow-x-auto my-2">
            {title && (
              <h4 className="text-sm font-semibold mb-2">{title}</h4>
            )}
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b">
                  {columns.map((col) => (
                    <th
                      key={col.accessorKey}
                      className="text-left p-2 font-medium text-muted-foreground"
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, rowIdx) => (
                  <tr key={rowIdx} className="border-b last:border-0">
                    {columns.map((col) => (
                      <td key={col.accessorKey} className="p-2">
                        {String(row[col.accessorKey] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      return (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
          <span className="animate-spin">&#9696;</span> Generating table...
        </div>
      );
    },
  });

  return null;
}
