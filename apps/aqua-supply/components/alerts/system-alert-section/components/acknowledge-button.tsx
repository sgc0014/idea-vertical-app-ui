import { Button } from "@/components/ui/button";
import { AlertStatusFilter, Alert } from "@/hooks/use-alert-management";
import { Tooltip } from "@workspace/ui/components/tooltip";
import { useTranslation } from "@workspace/ui/hooks/use-translation";
import { User, UserCheck } from "lucide-react";

interface AcknowledgeButtonProps {
  alert: Alert;
  isUpdatingStatus: boolean;
  onAcknowledge: (alert: Alert, status: AlertStatusFilter) => void;
  className?: string;
  isCollapsed?: boolean;
}

export default function AcknowledgeButton({
  alert,
  isUpdatingStatus,
  onAcknowledge,
  className = "",
  isCollapsed = false,
}: AcknowledgeButtonProps) {
  const { t } = useTranslation();
  const isAcknowledged = alert?.status?.toLowerCase() === "acknowledged";
  if (isAcknowledged) {
    return (
      <Tooltip message={t("Unmark")}>
        <Button
          size="sm"
          disabled={isUpdatingStatus}
          onClick={() => onAcknowledge(alert, "active" as AlertStatusFilter)}
          className={` px-3 text-xs ${className}`}
          variant="outline"
        >
          <UserCheck className="h-3 w-3 mr-1" />
          {isCollapsed ? '' :t('Acknowledged')}
        </Button> 
      </Tooltip>
    );
  }

  return (
    <Tooltip message={t("Mark as acknowledged")}>
      <Button
        size="sm"
        disabled={isUpdatingStatus}
        onClick={() =>
          onAcknowledge(alert, "acknowledged" as AlertStatusFilter)
        }
        className={` px-3 text-xs bg-primary hover:bg-primary-lighter text-white ${className}`}
      >
        <User className="h-3 w-3 mr-1" />
        {isCollapsed ? '' :t('Acknowledge')}
      </Button>
    </Tooltip>
  );
}
