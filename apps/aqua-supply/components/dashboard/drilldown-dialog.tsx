import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DynamicChartRenderer } from "./dynamic-chart-renderer";

interface DrilldownDialogProps {
  isOpen: boolean;
  onClose: () => void;
  drilldownConfig: any;
  data?: any;
}

export const DrilldownDialog: React.FC<DrilldownDialogProps> = ({
  isOpen,
  onClose,
  drilldownConfig,
  data,
}) => {
  if (!drilldownConfig) return null;

  // Create a proper config structure for the DynamicChartRenderer
  // The drilldown data should be the main data source for Cube.js queries
  const chartConfig = {
    chartType: drilldownConfig.chartType,
    type: drilldownConfig.chartType,
    // Pass the drilldown data as the main data source for Cube.js execution
    data: drilldownConfig.data || [],
    // Merge the drilldown config
    ...drilldownConfig.config,
  };

  // Debug logging
  console.log("DrilldownDialog - drilldownConfig:", drilldownConfig);
  console.log("DrilldownDialog - chartConfig:", chartConfig);
  console.log("DrilldownDialog - data:", data);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            {drilldownConfig.title}
          </DialogTitle>
          {drilldownConfig.description && (
            <p className="text-gray-600 text-sm mt-2">
              {drilldownConfig.description}
            </p>
          )}
        </DialogHeader>

        <div className="mt-6">
          <DynamicChartRenderer
            type={drilldownConfig.chartType}
            config={chartConfig}
            data={drilldownConfig.data}
            className="w-full"
            style={{ width: "100%" }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};
