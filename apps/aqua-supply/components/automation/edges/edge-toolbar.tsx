import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

interface EdgeToolbarProps {
  isVisible: boolean;
  labelX: number;
  labelY: number;
  onDelete: () => void;
  onAdd: () => void;
}

export function EdgeToolbar({
  isVisible,
  labelX,
  labelY,
  onDelete,
  onAdd,
}: EdgeToolbarProps) {
  if (!isVisible) return null;

  return (
    <>
      <foreignObject
        width={32}
        height={32}
        x={labelX - 16}
        y={labelY - 35}
        className="overflow-visible"
        requiredExtensions="http://www.w3.org/1999/xhtml"
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
          onClick={onDelete}
          title="Delete Edge"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </foreignObject>
      <foreignObject
        width={32}
        height={32}
        x={labelX - 16}
        y={labelY + 5}
        className="overflow-visible"
        requiredExtensions="http://www.w3.org/1999/xhtml"
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
          onClick={onAdd}
          title="Add Node"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </foreignObject>
    </>
  );
}
