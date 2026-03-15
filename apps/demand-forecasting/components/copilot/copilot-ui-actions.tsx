import { useCopilotAction, useCopilotReadable } from "@copilotkit/react-core";
import { useRouter } from "next/router";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";
import { useAlert } from "@/contexts/alert-context";

/**
 * Registers CopilotKit actions that let the AI assistant
 * interact with the application UI: navigate pages, set filters,
 * manage alerts, refresh data, etc.
 */
export function useCopilotUIActions() {
  const router = useRouter();
  const dashboardStore = useDashboardStore();

  // Provide current page context to the copilot
  useCopilotReadable({
    description:
      "Current page the user is viewing. Use this to understand context and offer relevant actions.",
    value: JSON.stringify({
      path: router.pathname,
      page:
        router.pathname === "/dashboard"
          ? "Dashboard"
          : router.pathname === "/alerts"
            ? "Alert Management"
            : router.pathname.startsWith("/agents")
              ? "AI Hub"
              : router.pathname,
    }),
  });

  // Provide current filter state
  useCopilotReadable({
    description:
      "Current dashboard filter values. Keys are filter labels, values are the selected filter values.",
    value: JSON.stringify({
      filters: dashboardStore.globalFilterValues,
      availableFilters: dashboardStore.globalFilterConfigs.map((c) => ({
        label: c.label,
        value: c.value,
      })),
      availableOptions: Object.fromEntries(
        Object.entries(dashboardStore.globalFilterOptions).map(
          ([key, opts]) => [key, opts.map((o) => o.label)],
        ),
      ),
    }),
  });

  // ── Navigation Actions ──────────────────────────────────────────

  useCopilotAction({
    name: "navigateTo",
    description:
      "Navigate the user to a different page in the application. " +
      "Available pages: 'dashboard' (main forecasting dashboard with KPI metrics, weekly planning matrix, shipment data), " +
      "'alerts' (alert management with active/acknowledged alerts, severity filters, threshold configuration), " +
      "'agents' or 'ai-hub' (AI Hub with agent listing and chat).",
    parameters: [
      {
        name: "page",
        type: "string",
        description:
          "Page to navigate to: 'dashboard', 'alerts', 'agents', or 'ai-hub'",
        required: true,
      },
    ],
    handler: async ({ page }: { page: string }) => {
      const routes: Record<string, string> = {
        dashboard: "/dashboard",
        alerts: "/alerts",
        agents: "/agents",
        "ai-hub": "/agents",
      };
      const route = routes[page.toLowerCase()];
      if (!route) {
        return `Unknown page "${page}". Available: dashboard, alerts, agents`;
      }
      router.push(route);
      return `Navigated to ${page}`;
    },
  });

  // ── Dashboard Filter Actions ────────────────────────────────────

  useCopilotAction({
    name: "setDashboardFilter",
    description:
      "Set a filter on the dashboard to narrow down the data. " +
      "First check the available filters and options from the dashboard context, " +
      "then use the exact filter label and option value.",
    parameters: [
      {
        name: "filterLabel",
        type: "string",
        description: "The filter label (e.g., 'Item Type', 'Vendor')",
        required: true,
      },
      {
        name: "value",
        type: "string",
        description: "The value to set for the filter",
        required: true,
      },
    ],
    handler: async ({
      filterLabel,
      value,
    }: {
      filterLabel: string;
      value: string;
    }) => {
      const store = useDashboardStore.getState();
      const configs = store.globalFilterConfigs;
      const options = store.globalFilterOptions;

      // Find matching filter config
      const matchedConfig = configs.find(
        (c) => c.label.toLowerCase() === filterLabel.toLowerCase(),
      );

      if (!matchedConfig) {
        const available = configs.map((c) => c.label);
        return JSON.stringify({
          error: `Filter "${filterLabel}" not found`,
          availableFilters: available,
        });
      }

      // Find matching option
      const filterOpts = options[matchedConfig.label] || [];
      const matchedOpt = filterOpts.find(
        (o) =>
          o.label.toLowerCase() === value.toLowerCase() ||
          o.value.toLowerCase() === value.toLowerCase(),
      );

      if (!matchedOpt && filterOpts.length > 0) {
        return JSON.stringify({
          error: `Value "${value}" not found for filter "${filterLabel}"`,
          availableOptions: filterOpts.map((o) => o.label),
        });
      }

      store.setGlobalFilterValue(
        matchedConfig.label,
        matchedOpt?.value || value,
      );
      return `Filter "${matchedConfig.label}" set to "${matchedOpt?.label || value}"`;
    },
  });

  useCopilotAction({
    name: "clearDashboardFilters",
    description:
      "Clear all dashboard filters to show unfiltered data. " +
      "Use when the user wants to reset or see all data.",
    parameters: [],
    handler: async () => {
      useDashboardStore.getState().clearGlobalFilters();
      return "All dashboard filters cleared";
    },
  });

  useCopilotAction({
    name: "getActiveFilters",
    description:
      "Get the currently active dashboard filters and their values.",
    parameters: [],
    handler: async () => {
      const store = useDashboardStore.getState();
      const activeFilters = Object.entries(store.globalFilterValues).filter(
        ([, v]) => v !== "",
      );
      if (activeFilters.length === 0) {
        return "No filters are currently active";
      }
      return JSON.stringify(
        Object.fromEntries(activeFilters),
      );
    },
  });

  // ── Dashboard Refresh ───────────────────────────────────────────

  useCopilotAction({
    name: "refreshDashboard",
    description:
      "Refresh the dashboard data to get the latest numbers. " +
      "Use when the user asks to update or reload the data.",
    parameters: [],
    handler: async () => {
      useDashboardStore.getState().triggerRefresh();
      return "Dashboard refresh triggered. Data will update shortly.";
    },
  });

  // ── Get Current Page Info ───────────────────────────────────────

  useCopilotAction({
    name: "getCurrentPageInfo",
    description:
      "Get information about the current page and what actions are available.",
    parameters: [],
    handler: async () => {
      const path = router.pathname;
      const store = useDashboardStore.getState();

      if (path === "/dashboard") {
        return JSON.stringify({
          page: "Dashboard",
          description:
            "Demand forecasting dashboard with KPI metrics, weekly planning matrix, shipment data, and container recommendations",
          activeFilters: store.globalFilterValues,
          availableFilters: store.globalFilterConfigs.map((c) => c.label),
          lastUpdated: store.lastUpdated?.toISOString(),
          actions: [
            "setDashboardFilter - Set a filter",
            "clearDashboardFilters - Clear all filters",
            "refreshDashboard - Refresh data",
            "navigateTo - Go to another page",
          ],
        });
      }
      if (path === "/alerts") {
        return JSON.stringify({
          page: "Alert Management",
          description:
            "View and manage alerts for inventory, shipments, and supply chain",
          actions: [
            "setAlertFilters - Filter alerts by stage/severity",
            "switchAlertTab - Switch between active/acknowledged",
            "acknowledgeAlert - Acknowledge an alert",
            "navigateTo - Go to another page",
          ],
        });
      }
      return JSON.stringify({
        page: path,
        actions: ["navigateTo - Go to another page"],
      });
    },
  });
}

/**
 * Registers alert-specific CopilotKit actions.
 * Separated because useAlert() requires AlertProvider context.
 */
export function useCopilotAlertActions() {
  let alertContext: ReturnType<typeof useAlert> | null = null;

  try {
    alertContext = useAlert();
  } catch {
    // Not inside AlertProvider — skip alert actions
    return;
  }

  const {
    alertStage,
    setAlertStage,
    alertSeverity,
    setAlertSeverity,
    processStage,
    setProcessStage,
    selectedAlertStatusTab,
    setSelectedAlertStatusTab,
    activeAlerts,
    acknowledgedAlerts,
    pagination,
  } = alertContext;

  // Provide alert context to copilot
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useCopilotReadable({
    description:
      "Current alert management state including active filters, tab, and alert counts.",
    value: JSON.stringify({
      currentTab: selectedAlertStatusTab,
      filters: {
        alertStage,
        alertSeverity,
        processStage,
      },
      counts: {
        activeAlerts: activeAlerts?.length ?? 0,
        acknowledgedAlerts: acknowledgedAlerts?.length ?? 0,
        totalCount: pagination?.totalCount ?? 0,
      },
    }),
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useCopilotAction({
    name: "setAlertFilters",
    description:
      "Filter alerts by stage, severity, or process stage. " +
      "Alert stages: 'all', 'Inventory Status', 'Shipment Issues'. " +
      "Severities: 'all', 'Critical', 'Warning'. " +
      "Process stages: 'all', 'Customer Recommendation', 'Shipment Delays', 'Red Alert', 'Orange Alert'.",
    parameters: [
      {
        name: "stage",
        type: "string",
        description:
          "Alert stage filter: 'all', 'Inventory Status', 'Shipment Issues'",
        required: false,
      },
      {
        name: "severity",
        type: "string",
        description: "Alert severity filter: 'all', 'Critical', 'Warning'",
        required: false,
      },
      {
        name: "process",
        type: "string",
        description:
          "Process stage filter: 'all', 'Customer Recommendation', 'Shipment Delays', 'Red Alert', 'Orange Alert'",
        required: false,
      },
    ],
    handler: async ({
      stage,
      severity,
      process,
    }: {
      stage?: string;
      severity?: string;
      process?: string;
    }) => {
      const changes: string[] = [];
      if (stage) {
        setAlertStage(stage === "all" ? "" : stage);
        changes.push(`stage → ${stage}`);
      }
      if (severity) {
        setAlertSeverity(severity === "all" ? "" : severity);
        changes.push(`severity → ${severity}`);
      }
      if (process) {
        setProcessStage(process === "all" ? "" : process);
        changes.push(`process → ${process}`);
      }
      return changes.length > 0
        ? `Alert filters updated: ${changes.join(", ")}`
        : "No filter changes specified";
    },
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useCopilotAction({
    name: "switchAlertTab",
    description:
      "Switch between viewing active or acknowledged alerts.",
    parameters: [
      {
        name: "tab",
        type: "string",
        description: "'active' or 'acknowledged'",
        required: true,
      },
    ],
    handler: async ({ tab }: { tab: string }) => {
      const normalizedTab = tab.toLowerCase();
      if (normalizedTab !== "active" && normalizedTab !== "acknowledged") {
        return "Invalid tab. Use 'active' or 'acknowledged'";
      }
      setSelectedAlertStatusTab(normalizedTab);
      return `Switched to ${normalizedTab} alerts tab`;
    },
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useCopilotAction({
    name: "getAlertsSummary",
    description:
      "Get a summary of current alerts including counts by severity and type.",
    parameters: [],
    handler: async () => {
      const alerts =
        selectedAlertStatusTab === "active"
          ? activeAlerts
          : acknowledgedAlerts;

      if (!alerts || alerts.length === 0) {
        return JSON.stringify({
          tab: selectedAlertStatusTab,
          message: "No alerts found with current filters",
          filters: { alertStage, alertSeverity, processStage },
        });
      }

      const bySeverity: Record<string, number> = {};
      const byType: Record<string, number> = {};

      alerts.forEach((alert: any) => {
        const sev = alert.severity || "unknown";
        const type = alert.type || alert.alert_type || "unknown";
        bySeverity[sev] = (bySeverity[sev] || 0) + 1;
        byType[type] = (byType[type] || 0) + 1;
      });

      return JSON.stringify({
        tab: selectedAlertStatusTab,
        totalAlerts: alerts.length,
        bySeverity,
        byType,
        filters: { alertStage, alertSeverity, processStage },
        sampleAlerts: alerts.slice(0, 5).map((a: any) => ({
          title: a.title,
          severity: a.severity,
          type: a.type || a.alert_type,
          description: a.description?.substring(0, 100),
        })),
      });
    },
  });
}
