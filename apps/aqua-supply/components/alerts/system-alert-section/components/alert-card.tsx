import { AiRecommendationStream } from "@/components/dashboard/charts/ai-recommendation-stream";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertStageOptionsType } from "@/contexts/alert-context";
import { Alert } from "@/hooks/use-alert-management";
import { Sparkles } from "lucide-react";
import { ReactNode, useState } from "react";

interface AlertCardProps {
  alert: Alert;
  alertStageOptions: AlertStageOptionsType[];
  actionButtons?: ReactNode;
  className?: string;
  allowAnalysisToExpand?: boolean;
}

const RenderIcon = ({
  icon: IconComponent,
  className,
}: {
  icon:
    | React.ComponentType<{
        className?: string;
      }>
    | undefined;
  className: string;
}) => {
  return IconComponent ? <IconComponent className={className} /> : null;
};

export default function AlertCard({
  alert,
  actionButtons,
  className = "",
  allowAnalysisToExpand = false,
  alertStageOptions,
}: AlertCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const filter = {
    "Customer PO": alert.customer_po ?? "",
    "Lot Number": alert.lot ?? "",
    "Product SKU": alert.product_sku ?? "",
    "Anomaly ID": alert.id ?? "",
  };

  return (
    <div className={`p-6 rounded-lg transition-all duration-200  ${className}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Badge
            className={`text-xs px-3 py-1 capitalize rounded-md font-medium ${
              alert.severity === "critical"
                ? "bg-error/10 text-error hover:bg-error/20"
                : alert.severity === "warning"
                  ? "bg-warning/10 text-warning hover:bg-warning/20"
                  : "bg-success/10 text-success hover:bg-success/20"
            }`}
          >
            {alert.severity === "critical"
              ? alert.severity
              : alert.severity.includes("warning")
                ? alert.severity
                : "Low"}
          </Badge>

          <Badge
            className={`text-xs capitalize px-3 py-1 border-none rounded-md font-medium flex items-center gap-1 ${
              alert.type.toLowerCase().includes("yield")
                ? "bg-lightBrandPurple text-brandPurple border-brandPurple hover:bg-lightBrandPurple/90"
                : alert.type.toLowerCase().includes("process")
                  ? "bg-lightBrandBlue text-brandBlue border-brandBlue hover:bg-lightBrandBlue/90"
                  : "bg-lightBrandGreen text-brandGreen border-brandGreen hover:bg-lightBrandGreen/90"
            }`}
          >
            <RenderIcon
              className="h-3 w-3"
              icon={
                alertStageOptions &&
                (alertStageOptions.find((option) =>
                  option.value.includes(alert.type.toLowerCase())
                )?.icon as React.ComponentType<{
                  className?: string;
                }>)
              }
            />
            {alert?.type.replace("_", " ")}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {alert.lot && <span>Lot: {alert.lot}</span>}
          {alert.customer_po &&
            !alert?.stage?.toLowerCase().includes("grading") && (
              <span>Customer PO: {alert.customer_po}</span>
            )}
          {alert.product_sku &&
            !alert?.stage?.toLowerCase().includes("grading") && (
              <span>Product SKU: {alert.product_sku}</span>
            )}
        </div>
      </div>

      <div className="mb-2">
        <h3 className="font-semibold text-base text-gray-700">
          {alert.stage} | {alert.title}
        </h3>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {alert.time}
        </div>
      </div>

      <p
        className="text-sm text-gray-500 mb-5"
        dangerouslySetInnerHTML={{ __html: alert?.description ?? "" }}
      />

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="h-8 bg-gray-secondary px-3 "
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <Sparkles className="h-3 w-3 mr-1" />
          {isExpanded ? "Hide AI Analysis" : "Show AI Analysis"}
        </Button>
        {actionButtons}
      </div>
      {isExpanded && (
        <AiRecommendationStream
          allowAnalysisToExpand={allowAnalysisToExpand}
          filter={filter}
        />
      )}
    </div>
  );
}
