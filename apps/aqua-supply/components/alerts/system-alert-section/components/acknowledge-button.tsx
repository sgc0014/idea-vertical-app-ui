import { Button } from "@/components/ui/button";
import { AlertStatusFilter, Alert } from "@/hooks/use-alert-management";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { User, UserCheck } from "lucide-react";

interface AcknowledgeButtonProps {
  alert: Alert;
  isUpdatingStatus: boolean;
  onAcknowledge: (alert: Alert, status: AlertStatusFilter) => void;
  className?: string;
}

export default function AcknowledgeButton({
  alert,
  isUpdatingStatus,
  onAcknowledge,
  className = "",
}: AcknowledgeButtonProps) {
  const isAcknowledged = alert?.status?.toLowerCase() === "acknowledged";

  if (isAcknowledged) {
    return (
      <Tooltip message="Unmark">
        <Button
          size="sm"
          disabled={isUpdatingStatus}
          onClick={() => onAcknowledge(alert, "active" as AlertStatusFilter)}
          className={`h-8 px-3 ${className}`}
          variant="outline"
        >
          <UserCheck className="h-3 w-3 mr-1" />
          Acknowledged
        </Button>
      </Tooltip>
    );
  }

  return (
    <Tooltip message="Mark as acknowledged">
      <Button
        size="sm"
        disabled={isUpdatingStatus}
        onClick={() =>
          onAcknowledge(alert, "acknowledged" as AlertStatusFilter)
        }
        className={`h-8 px-3 bg-primary hover:bg-primary-lighter text-white ${className}`}
      >
        <User className="h-3 w-3 mr-1" />
        Acknowledge
      </Button>
    </Tooltip>
  );
}
