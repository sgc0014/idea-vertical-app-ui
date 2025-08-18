import AlertsHistorySection from "@/components/alerts/alerts-history-section";
import AlertSection from "@/components/alerts/alerts-section";
import ThresholdConfiguration from "@/components/alerts/threshold-configuration";
import DashboardLayout from "@/components/layouts/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select/select";
import { Switch } from "@/components/ui/switch";
import { H1 } from "@/components/ui/typography";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Mail,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { ReactElement, useState } from "react";

interface Alert {
  id: string;
  title: string;
  description: string;
  type: "critical" | "warning" | "info";
  time: string;
  lot?: string;
  stage: string;
  acknowledged: boolean;
}

export default function AlertPage() {
  const [yieldAnomalies, setYieldAnomalies] = useState(true);
  const [processDelays, setProcessDelays] = useState(true);
  const [qualityIssues, setQualityIssues] = useState(true);
  const [equipmentAlerts, setEquipmentAlerts] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [receiverEmails, setReceiverEmails] = useState([
    "manager@seafoodcompany.com",
    "supervisor@seafoodcompany.com",
  ]);

  const [alerts, setAlerts] = useState<Alert[]>([
    {
      id: "1",
      title: "Abnormal Weight Loss Detected",
      description:
        "Grading stage showing 6.6% yield loss, exceeding 5% threshold",
      type: "critical",
      time: "2 mins ago",
      lot: "5P2-464",
      stage: "Grading",
      acknowledged: false,
    },
    {
      id: "2",
      title: "Process Timing Deviation",
      description: "Soaking duration extended beyond recommended 17 minutes",
      type: "warning",
      time: "15 mins ago",
      lot: "5P2-464",
      stage: "Soaking",
      acknowledged: false,
    },
    {
      id: "3",
      title: "Equipment Maintenance Due",
      description: "Laser grading machine requires scheduled calibration",
      type: "info",
      time: "1 hour ago",
      stage: "Grading",
      acknowledged: false,
    },
  ]);

  // --- Add new state for grading thresholds ---
  const [countSpeciesThresholds, setCountSpeciesThresholds] = useState([
    {
      count: 15,
      species: "Black Tiger",
      yieldLossThreshold: 4.5,
      acceptableYield: 87,
    },
    {
      count: 20,
      species: "Vannamei",
      yieldLossThreshold: 4.5,
      acceptableYield: 86,
    },
    {
      count: 20,
      species: "Black Tiger",
      yieldLossThreshold: 4,
      acceptableYield: 88,
    },
  ]);
  const [newCount, setNewCount] = useState("");
  const [newSpecies, setNewSpecies] = useState("");
  const [newYieldLoss, setNewYieldLoss] = useState("");
  const [newAcceptableYield, setNewAcceptableYield] = useState("");
  const speciesOptions = ["Black Tiger", "Vannamei"];

  const addCountSpecies = () => {
    if (
      newCount &&
      newSpecies &&
      newYieldLoss &&
      newAcceptableYield &&
      !countSpeciesThresholds.some(
        (t) => t.count === Number(newCount) && t.species === newSpecies
      )
    ) {
      setCountSpeciesThresholds([
        ...countSpeciesThresholds,
        {
          count: Number(newCount),
          species: newSpecies,
          yieldLossThreshold: Number(newYieldLoss),
          acceptableYield: Number(newAcceptableYield),
        },
      ]);
      setNewCount("");
      setNewSpecies("");
      setNewYieldLoss("");
      setNewAcceptableYield("");
    }
  };

  const removeThreshold = (count: number, species: string) => {
    setCountSpeciesThresholds(
      countSpeciesThresholds.filter(
        (t) => !(t.count === count && t.species === species)
      )
    );
  };

  const addEmail = () => {
    if (newEmail && !receiverEmails.includes(newEmail)) {
      setReceiverEmails([...receiverEmails, newEmail]);
      setNewEmail("");
    }
  };

  const removeEmail = (email: string) => {
    setReceiverEmails(receiverEmails.filter((e) => e !== email));
  };

  const acknowledgeAlert = (id: string) => {
    setAlerts(
      alerts.map((alert) =>
        alert.id === id ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const getAlertTypeStyles = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return "bg-destructive/5 border-destructive/30";
      case "warning":
        return "bg-warning/5 border-warning/30";
      case "info":
        return "bg-primary/5 border-primary/30";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getAlertIcon = (type: Alert["type"]) => {
    switch (type) {
      case "critical":
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case "info":
        return <Bell className="h-5 w-5 text-blue-600" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getStageBadgeVariant = (stage: string) => {
    switch (stage) {
      case "critical":
        return "bg-destructive border-red-200";
      case "warning":
        return "bg-transparent text-text border-border";
      case "info":
        return "bg-blue-100 text-text border-blue-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const criticalCount = alerts.filter(
    (a) => a.type === "critical" && !a.acknowledged
  ).length;
  const warningCount = alerts.filter(
    (a) => a.type === "warning" && !a.acknowledged
  ).length;
  const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
  const acknowledgedCount = alerts.filter((a) => a.acknowledged).length;

  return (
    <div className="space-y-6 py-8">
      <div>
        <H1 className="text-3xl lg:text-3xl font-bold mb-2">
          Alert Management
        </H1>
        <div className="flex items-center gap-2">
          <span className=" text-muted-foreground">
            Configure production alerts and notifications
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Section: Alert Settings */}
        <div className="lg:col-span-1 ">
          <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="h-5 w-5 text-gray-500" />

              <h2 className="text-xl font-semibold text-gray-900">
                Alert Settings
              </h2>
            </div>

            {/* Email Notifications */}
            <div className="space-y-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <span className="font-medium text-sm">
                    Email Notifications
                  </span>
                </div>
              </div>

              <div className=" space-y-3 mb-5">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-3 block">
                    Receiver Emails
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3 ">
                    {receiverEmails.map((email) => (
                      <div
                        key={email}
                        className="flex items-center gap-2 bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm"
                      >
                        <span>{email}</span>
                        <button
                          onClick={() => removeEmail(email)}
                          className="hover:bg-blue-200 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addEmail()}
                      className="flex-1"
                    />
                    <Button variant={"secondary"} onClick={addEmail} size="sm">
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Alert Types */}
            <div className="space-y-6 mb-6">
              <h3 className="font-medium text-sm text-text">Alert Types</h3>

              <div className="space-y-4 ">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">Yield Anomalies</div>
                    <div className="text-xs text-muted-foreground">
                      Weight loss &gt; 5% threshold
                    </div>
                  </div>
                  <Switch
                    checked={yieldAnomalies}
                    onCheckedChange={setYieldAnomalies}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">Process Delays</div>
                    <div className="text-xs text-muted-foreground">
                      Stage timing deviations
                    </div>
                  </div>
                  <Switch
                    checked={processDelays}
                    onCheckedChange={setProcessDelays}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">Quality Issues</div>
                    <div className="text-xs text-muted-foreground">
                      Grading anomalies
                    </div>
                  </div>
                  <Switch
                    checked={qualityIssues}
                    onCheckedChange={setQualityIssues}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium text-sm">Equipment Alerts</div>
                    <div className="text-xs text-muted-foreground">
                      Maintenance & calibration
                    </div>
                  </div>
                  <Switch
                    checked={equipmentAlerts}
                    onCheckedChange={setEquipmentAlerts}
                  />
                </div>
              </div>
            </div>

            {/* Thresholds */}
            <div className="space-y-4">
              <h3 className="font-medium text-sm text-text">Thresholds</h3>
              <div className="space-y-1">
                <div className="font-medium text-sm">
                  Yield Loss Thresholds{`(%)`}
                </div>
                <Input
                  type="text"
                  placeholder=""
                  value={newEmail}
                  className="flex-1"
                />
              </div>
              <div className="space-y-1">
                <div className="font-medium text-sm">
                  Process Time Deviation{`(min)`}
                </div>
                <Input
                  type="text"
                  placeholder=""
                  value={newEmail}
                  className="flex-1"
                />
              </div>
            </div>

            <div className="flex gap-2 w-full">
              <Button variant="default" className=" mt-4 flex-1">
                Save Settings
              </Button>
              <Button variant="secondary" className=" mt-4 ">
                Test email
              </Button>
            </div>
          </div>
        </div>

        {/* Right Section: System Alerts */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                System Alerts
              </h2>
              <div className="flex items-center gap-3">
                {criticalCount > 0 && (
                  <Badge
                    variant="destructive"
                    className="px-3 py-1 font-medium"
                  >
                    {criticalCount} Critical
                  </Badge>
                )}
                {warningCount > 0 && (
                  <Badge
                    variant="outline"
                    className="px-3 py-1 border-warning text-warning font-medium"
                  >
                    {warningCount} Warning
                  </Badge>
                )}
                <Bell className="h-5 w-5 text-gray-500" />
              </div>
            </div>

            <div className="space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-lg border ${getAlertTypeStyles(alert.type)} ${
                    alert.acknowledged ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          {getAlertIcon(alert.type)}
                          <h3 className="font-medium text-sm text-gray-900">
                            {alert.title}
                          </h3>
                        </div>

                        <Badge
                          className={`text-xs ${getStageBadgeVariant(alert.type)}`}
                        >
                          {alert.stage}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {alert.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {alert.time}
                          </div>
                          {alert.lot && <span>Lot: {alert.lot}</span>}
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

            <div className="flex items-center justify-center mt-6 pt-4 ">
              <Button variant={"ghost"} className="w-full">
                Active Alerts ({activeAlerts})
              </Button>
              <Button variant={"ghost"} className="w-full">
                Acknowledged ({acknowledgedCount})
              </Button>
            </div>
          </div>

          {/* Recent Alert History */}
          <div className="bg-white dark:bg-background rounded-lg border border-gray-200 p-6 mt-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Recent Alert History
              </h3>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Clock className="h-4 w-4" />
                View All
              </Button>
            </div>

            <div className="space-y-4">
              {/* First Alert - Critical */}
              <div className="flex items-start gap-3 p-4 bg-transparent border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Lot 5P2-464: Grading yield -6.6% exceeded threshold
                  </p>
                  <p className="text-xs text-gray-500">2 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-800 border-blue-200"
                >
                  resolved
                </Badge>
              </div>

              {/* Second Alert - Warning */}
              <div className="flex items-start gap-3 p-4  border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Soaking process duration extended for Lot 5P2-464
                  </p>
                  <p className="text-xs text-gray-500">4 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-700 border-gray-200"
                >
                  acknowledged
                </Badge>
              </div>

              {/* Third Alert - Info */}
              <div className="flex items-start gap-3 p-4  border border-border rounded-lg">
                <div className="flex-shrink-0 mt-1">
                  <Check className="h-5 w-5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 mb-1">
                    Customer PO AZ22221 mapping completed successfully
                  </p>
                  <p className="text-xs text-gray-500">6 hours ago</p>
                </div>
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-700 border-gray-200"
                >
                  info
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-6 py-8">
        {/* --- Grading Stage Threshold UI --- */}
        <div className="bg-white dark:bg-background border border-gray-200  rounded-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-2">Grading Stage</h2>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-lg">
              Count & Species Based Yield Loss Thresholds (%)
            </span>
          </div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <Input
              type="number"
              placeholder="Enter count number"
              value={newCount}
              onChange={(e) => setNewCount(e.target.value)}
              className="w-40"
            />

            <Select
              value={newSpecies}
              onValueChange={(value) => {
                setNewSpecies(value);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {speciesOptions.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              placeholder="Yield Loss (%)"
              value={newYieldLoss}
              onChange={(e) => setNewYieldLoss(e.target.value)}
              className="w-32"
            />
            <Input
              type="number"
              placeholder="Acceptable Yield (%)"
              value={newAcceptableYield}
              onChange={(e) => setNewAcceptableYield(e.target.value)}
              className="w-32"
            />
            <Button
              onClick={addCountSpecies}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Count & Species
            </Button>
          </div>
          {/* Render thresholds grouped by count */}
          <div className="space-y-6">
            {Array.from(
              new Set(countSpeciesThresholds.map((t) => t.count))
            ).map((count) => (
              <div
                key={count}
                className="bg-blue-50 rounded-lg p-4 mb-2 relative"
              >
                <div className="font-bold text-lg mb-2">Count {count}</div>
                {countSpeciesThresholds
                  .filter((t) => t.count === count)
                  .map((t) => (
                    <div key={t.species} className="mb-4">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold">{t.species}</div>
                        <button
                          onClick={() => removeThreshold(t.count, t.species)}
                          className="text-gray-500 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-2">
                        <div>
                          <label className="text-sm font-medium">
                            Yield Loss Threshold (%)
                          </label>
                          <Input
                            type="number"
                            value={t.yieldLossThreshold}
                            readOnly
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">
                            Acceptable Yield (%)
                          </label>
                          <Input
                            type="number"
                            value={t.acceptableYield}
                            readOnly
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            ))}
          </div>
        </div>
        {/* --- End Grading Stage UI --- */}

        {/* ...existing code... */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Section: Alert Settings */}
          {/* ...existing code... */}
        </div>
        {/* ...existing code... */}
      </div>
      <AlertSection />
      <AlertsHistorySection />
      <ThresholdConfiguration />
    </div>
  );
}

AlertPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout centerChildren={true}>{page}</DashboardLayout>;
};
