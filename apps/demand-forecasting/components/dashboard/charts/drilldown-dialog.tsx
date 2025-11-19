import React, { useEffect } from "react";
import { Dialog, DialogContent } from "@workspace/ui/components/dialog";
import DynamicChartRenderer from "../dynamic-chart-renderer";
import { useDashboardStore } from "@workspace/ui/context/dashboard-context";

interface DrilldownDialogProps {
  isOpen: boolean;
  onClose: () => void;
  drilldownConfig: any;
}

const DrilldownDialog: React.FC<DrilldownDialogProps> = ({
  isOpen,
  onClose,
  drilldownConfig,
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

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent 
        className="max-w-7xl max-h-[90vh] w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] overflow-hidden focus:outline-none"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          // Focus on the dialog content div instead of the first interactive element
          if (e.currentTarget && 'querySelector' in e.currentTarget) {
            const contentDiv = (e.currentTarget as HTMLElement).querySelector('[data-drilldown-content]') as HTMLElement;
            if (contentDiv) {
              contentDiv.focus();
            }
          }
        }}
      >
        <div 
          className="flex-1 overflow-y-auto pt-8 focus:outline-none" 
          data-drilldown-content
          tabIndex={-1}
        >
          <DynamicChartRenderer
            config={{
              chartType: drilldownConfig.chartType,
              title: drilldownConfig.title,
              description: drilldownConfig.description,
              ...drilldownConfig.config,
              data: drilldownConfig.data,
            }}
            className="min-h-0"
            style={{ width: "100%", minHeight: "400px" }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DrilldownDialog;
