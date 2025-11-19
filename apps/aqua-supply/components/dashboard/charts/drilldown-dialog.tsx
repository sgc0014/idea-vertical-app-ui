import { Dialog, DialogContent } from "@workspace/ui/components/dialog";
import React, { useEffect } from "react";
import DynamicChartRenderer from "../dynamic-chart-renderer";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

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
  const { setHasDialogOpen } = useDashboardStore();

  // Update dialog state immediately when dialog opens/closes
  // Use both useEffect and direct state update to handle race conditions
  useEffect(() => {
    // Set state immediately when isOpen changes
    setHasDialogOpen(isOpen);

    // Cleanup: ensure dialog state is cleared when component unmounts
    return () => {
      setHasDialogOpen(false);
    };
  }, [isOpen, setHasDialogOpen]);

  // Also handle onOpenChange to set state synchronously
  const handleOpenChange = (open: boolean) => {
    setHasDialogOpen(open);
    if (!open) {
      onClose();
    }
  };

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
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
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
