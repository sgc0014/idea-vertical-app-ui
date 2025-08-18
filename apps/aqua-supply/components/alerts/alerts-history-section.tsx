// AlertsHistorySection.tsx
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Check, Clock, Info } from "lucide-react";

const alertManifest = {
  alertHistory: {
    title: "Recent Alert History",
    actions: [
      {
        id: "view_all",
        label: "View All",
        icon: "clock",
        action: "navigateToAlertHistory",
      },
    ],
    layout: {
      sections: [
        {
          id: "recent_alerts",
          type: "list",
          itemComponent: "alertHistoryCard",
          dataSource: "alertHistory",
          fields: [
            {
              id: "severity",
              type: "icon",
              styleMapping: {
                critical: "red",
                warning: "yellow",
                info: "green",
              },
            },
            {
              id: "title",
              type: "text",
              style: "normal",
            },
            {
              id: "timestamp",
              type: "metaInfo",
            },
            {
              id: "status",
              type: "tag",
              styleMapping: {
                resolved: "blue",
                acknowledged: "grey",
                info: "green",
              },
            },
          ],
        },
      ],
    },
  },
};
const initialHistory = [
  {
    id: "1",
    severity: "critical",
    title: "Lot 5P2-464: Grading yield -6.6% exceeded threshold",
    timestamp: "2 hours ago",
    status: "resolved",
  },
  {
    id: "2",
    severity: "warning",
    title: "Soaking process duration extended for Lot 5P2-464",
    timestamp: "4 hours ago",
    status: "acknowledged",
  },
  {
    id: "3",
    severity: "info",
    title: "Customer PO AZ22221 mapping completed successfully",
    timestamp: "6 hours ago",
    status: "info",
  },
];

export default function AlertsHistorySection() {
  const { alertHistory } = alertManifest;
  const { title, actions, layout } = alertHistory;

  const [history] = useState(initialHistory);

  // --- Style Mappings ---
  const getSeverityIcon = (severity: string) => {
    const mapping = layout?.sections[0]?.fields?.find(
      (f) => f.id === "severity"
    )?.styleMapping;
    const color = mapping?.[severity];

    switch (severity) {
      case "critical":
        return <AlertTriangle className={`h-5 w-5 text-${color}-600`} />;
      case "warning":
        return <AlertTriangle className={`h-5 w-5 text-${color}-600`} />;
      case "info":
        return <Check className={`h-5 w-5 text-${color}-600`} />;
      default:
        return <Info className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const mapping =
      layout.sections[0].fields.find((f) => f.id === "status")?.styleMapping ??
      {};
    const color = mapping?.[status];
    switch (color) {
      case "blue":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "grey":
        return "bg-gray-100 text-gray-700 border-gray-200";
      case "green":
        return "bg-green-100 text-green-700 border-green-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6 mt-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {actions.map((action) => (
          <Button
            key={action.id}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
            onClick={() => console.log(`Trigger: ${action.action}`)}
          >
            {action.icon === "clock" && <Clock className="h-4 w-4" />}
            {action.label}
          </Button>
        ))}
      </div>

      {/* History List */}
      <div className="space-y-4">
        {history.map((alert) => (
          <div
            key={alert.id}
            className="flex items-start gap-3 p-4 border border-border rounded-lg"
          >
            {/* Severity Icon */}
            <div className="flex-shrink-0 mt-1">
              {getSeverityIcon(alert.severity)}
            </div>

            {/* Main Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 mb-1">
                {alert.title}
              </p>
              <p className="text-xs text-gray-500">{alert.timestamp}</p>
            </div>

            {/* Status Tag */}
            <Badge variant="secondary" className={getStatusBadge(alert.status)}>
              {alert.status}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
