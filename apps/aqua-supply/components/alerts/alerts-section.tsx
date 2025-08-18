// AlertManagement.tsx
import React, { useState } from "react";
import { Bell, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
const alertManifest = {
  alertManagement: {
    title: "Alert Management",
    description: "Configure and manage production alerts and notifications",
    layout: {
      summary: {
        showCriticalCount: true,
        showWarningCount: true,
        showInfoCount: true,
        position: "top-right",
      },
      sections: [
        {
          id: "system_alerts",
          title: "System Alerts",
          type: "list",
          itemComponent: "alertCard",
          dataSource: "alerts",
          fields: [
            {
              id: "severity",
              type: "badge",
              styleMapping: {
                critical: "red",
                warning: "yellow",
                info: "blue",
              },
            },
            {
              id: "title",
              type: "text",
              style: "bold",
            },
            {
              id: "description",
              type: "text",
              style: "normal",
            },
            {
              id: "meta",
              type: "metaInfo",
              fields: ["timestamp", "lotNumber"],
            },
            {
              id: "stage",
              type: "tag",
            },
            {
              id: "acknowledge",
              type: "button",
              label: "Acknowledge",
              action: "acknowledgeAlert",
            },
          ],
        },
      ],
      footer: {
        sections: [
          {
            id: "active_alerts",
            label: "Active Alerts",
            bind: "activeCount",
          },
          {
            id: "acknowledged_alerts",
            label: "Acknowledged",
            bind: "acknowledgedCount",
          },
        ],
      },
    },
  },
};

// Example mock alerts
const initialAlerts = [
  {
    id: "1",
    severity: "critical",
    title: "Machine Overheat",
    description: "Temperature exceeded safe limits",
    timestamp: "2025-08-18 14:30",
    lotNumber: "Lot-234",
    stage: "Cooking",
    acknowledged: false,
  },
  {
    id: "2",
    severity: "warning",
    title: "Low Water Pressure",
    description: "Detected reduced water supply",
    timestamp: "2025-08-18 12:15",
    lotNumber: "Lot-122",
    stage: "Soaking",
    acknowledged: false,
  },
  {
    id: "3",
    severity: "info",
    title: "Equipment Maintenance Due",
    description: "Laser grading machine requires scheduled calibration",
    timestamp: "2025-08-18 12:15",
    lotNumber: "Lot-122",
    stage: "Grading",
    acknowledged: false,
  },
];

export default function AlertSection() {
  const { alertManagement } = alertManifest;
  const { title, description, layout } = alertManagement;

  const [alerts, setAlerts] = useState(initialAlerts);

  // Derived counts
  const criticalCount = alerts.filter(
    (a) => a.severity === "critical" && !a.acknowledged
  ).length;
  const warningCount = alerts.filter(
    (a) => a.severity === "warning" && !a.acknowledged
  ).length;
  const infoCount = alerts.filter(
    (a) => a.severity === "info" && !a.acknowledged
  ).length;

  const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
  const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

  const acknowledgeAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  // style mapping from manifest
  const getSeverityBadge = (severity: string) => {
    const styles: {
      [key: string]: string;
    } =
      layout.sections[0].fields.find((f) => f.id === "severity")
        ?.styleMapping ?? {};
    const color = styles?.[severity];
    switch (color) {
      case "red":
        return "bg-destructive/5 border-destructive/30";
      case "yellow":
        return "bg-yellow-100/40 border-yellow-300";
      case "blue":
        return "bg-primary/5 border-primary/30";
      default:
        return "bg-gray-10  border-gray-200";
    }
  };

  const getStageBadgeVariant = (severity: string) => {
    const styles: {
      [key: string]: string;
    } =
      layout.sections[0].fields.find((f) => f.id === "severity")
        ?.styleMapping ?? {};
    const color = styles?.[severity];
    switch (color) {
      case "red":
        return "bg-destructive border-red-200";
      case "yellow":
        return "bg-transparent text-text border-border";
      case "blue":
        return "bg-blue-100 text-text border-blue-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  return (
    <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
        <div className="flex items-center gap-3">
          {layout.summary.showCriticalCount && criticalCount > 0 && (
            <Badge variant="destructive" className="px-3 py-1 font-medium">
              {criticalCount} Critical
            </Badge>
          )}
          {layout.summary.showWarningCount && warningCount > 0 && (
            <Badge
              variant="outline"
              className="px-3 py-1 border-yellow-500 text-yellow-600 font-medium"
            >
              {warningCount} Warning
            </Badge>
          )}
          {layout.summary.showInfoCount && infoCount > 0 && (
            <Badge
              variant="outline"
              className="px-3 py-1 border-blue-500 text-blue-600 font-medium"
            >
              {infoCount} Info
            </Badge>
          )}
          <Bell className="h-5 w-5 text-gray-500" />
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-4">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`p-4 rounded-lg border ${getSeverityBadge(alert.severity)}`}
          >
            <div className="flex items-start gap-3">
              <div className="flex-1 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-sm text-gray-900">
                      {alert.title}
                    </h3>
                  </div>
                  <Badge
                    className={`text-xs ${getStageBadgeVariant(alert.severity)}`}
                  >
                    {alert.stage}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground font-medium">
                  {alert.description}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {alert.timestamp}
                    </div>
                    {alert.lotNumber && <span>Lot: {alert.lotNumber}</span>}
                  </div>
                  {!alert.acknowledged && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="h-8 px-3"
                    >
                      <Check className="h-3 w-3 mr-1" />
                      Acknowledge
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-center mt-6 pt-4">
        {layout.footer.sections.map((footerItem) => (
          <Button key={footerItem.id} variant="ghost" className="w-full">
            {footerItem.label} (
            {footerItem.bind === "activeCount"
              ? activeAlerts
              : acknowledgedCount}
            )
          </Button>
        ))}
      </div>
    </div>
  );
}
