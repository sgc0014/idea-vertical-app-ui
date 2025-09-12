import React from "react";
import { Dialog, DialogContent } from "@workspace/ui/components/dialog";
import DynamicChartRenderer from "../dynamic-chart-renderer";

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
  if (!drilldownConfig) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[90vh] w-[95vw] sm:w-[90vw] md:w-[85vw] lg:w-[80vw] overflow-hidden">
        <div className="flex-1 overflow-y-auto pt-8">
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
