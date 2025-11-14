import { Dialog, DialogContent } from "@workspace/ui/components/dialog";
import React from "react";
import DynamicChartRenderer from "../dynamic-chart-renderer";

interface DrilldownDialogProps {
  isOpen: boolean;
  onClose: () => void;
  drilldownConfig: any;
  globalTimePeriod?: string;
  lifecycleFilters?: Record<string, string>; // Filters from parent lifecycle chart
}

const DrilldownDialog: React.FC<DrilldownDialogProps> = ({
  isOpen,
  onClose,
  drilldownConfig,
  globalTimePeriod,
  lifecycleFilters,
}) => {
  if (!drilldownConfig) return null;
  // If it's a data-table, add pdfExportConfig to enable the PDF export button
  const chartConfig =
    drilldownConfig.chartType === "data-table"
      ? {
          ...drilldownConfig.config,
          dataTableConfig: drilldownConfig.config?.dataTableConfig
            ? {
                ...drilldownConfig.config.dataTableConfig,
                pdfExportConfig: { enabled: true },
                globalTimePeriod,
                lifecycleFilters,
              }
            : undefined,
        }
      : drilldownConfig.config;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] overflow-hidden">
        <div className="flex-1 overflow-y-auto pt-4">
          <DynamicChartRenderer
            config={{
              chartType: drilldownConfig.chartType,
              title: drilldownConfig.title,
              description: drilldownConfig.description,
              ...chartConfig,
              data: drilldownConfig.data,
            }}
            className="min-h-0"
            style={{ width: "100%", minHeight: "400px" }}
            globalTimePeriod={globalTimePeriod}
            lifecycleFilters={lifecycleFilters} // Pass lifecycle filters
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DrilldownDialog;
