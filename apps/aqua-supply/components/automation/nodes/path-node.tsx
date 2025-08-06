import { useSidebar } from "@/components/ui/sidebar";
import { useAutomation } from "@/contexts/automation-context";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Handle, Position } from "@xyflow/react";
import { ChevronRight } from "lucide-react";
import { useTheme } from "next-themes";
import { Tooltip } from "@/components/ui/tooltip";
import { NODE_FAMILIES } from "@/utilities/automation_constants";

interface PathNodeProps {
  id: string;
  data: {
    name: string;
    isHandler?: boolean;
    component_family?: string;
    component_name?: {
      default_value: string;
    };
    icon?: {
      dark: string;
      light: string;
    };
    outputs?: Array<{
      id: string;
      label: string;
      data_type: string | string[];
      tooltip?: string;
    }>;
  };
}

export function PathNode({ id, data }: PathNodeProps) {
  const { theme } = useTheme();
  const { setOpen } = useSidebar();
  const { setActiveNodeFamily, activeNodeId, setCurrentNode } = useAutomation();

  // Find the output data type
  const outputs = data?.outputs || [];
  const outputTypes =
    outputs.length > 0 && outputs[0]?.data_type
      ? Array.isArray(outputs[0].data_type)
        ? outputs[0].data_type
        : [outputs[0].data_type]
      : ["none"];

  const outputTooltip = (
    <div className="p-2">
      <p className="text-sm flex items-center flex-wrap gap-1">
        Output type:
        {outputTypes.map((type: string, index: number) => (
          <span
            key={index}
            className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 py-0.5 px-2 rounded text-xs"
          >
            {type}
          </span>
        ))}
      </p>
      <p className="text-xs mt-2">Drag to connect compatible inputs</p>
    </div>
  );

  return (
    <div className="group relative">
      <Handle
        type="target"
        position={Position.Left}
        className={`${
          data.isHandler
            ? "!w-3 !h-3 !rounded-sm !bg-transparent !border-transparent"
            : "!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center z-50"
        }`}
      >
        <ChevronRight
          className={`${
            data.isHandler ? "text-transparent" : "text-gray-500 z-50"
          } w-3 h-3`}
        />
      </Handle>
      <div
        className={cn(
          "w-[240px] h-[80px] rounded-lg cursor-pointer",
          "bg-automation-action-bg",
          "border-2 relative",
          activeNodeId === id
            ? "border-transparent border-[0px] bg-gradient-to-r from-automation-node-border-from to-automation-node-border-to p-[2px]"
            : "border-border hover:border-[0px] hover:border-transparent hover:bg-gradient-to-r hover:from-automation-node-border-from hover:to-automation-node-border-to hover:p-[1px]"
        )}
        onClick={(e) => {
          e.stopPropagation();
          if (data.isHandler) {
            setOpen(true);
          }
          setActiveNodeFamily(NODE_FAMILIES.ACTION);
          setCurrentNode(data);
        }}
      >
        <div
          className={cn(
            "flex items-center gap-2 w-full h-full rounded-[6px] bg-automation-action-bg px-3",
            "flex items-center justify-start"
          )}
        >
          {data.icon && (
            <Image
              src={
                theme === "dark"
                  ? data.icon.dark || "/placeholder.svg"
                  : data.icon.light || "/placeholder.svg"
              }
              className="w-4 h-4"
              alt="Path icon"
              width={16}
              height={16}
            />
          )}
          <span className="text-sm font-medium text-text">
            {data?.component_name?.default_value}
          </span>
        </div>
      </div>
      {!data.isHandler && (
        <Tooltip message={outputTooltip} side="right" className="z-[9999999]">
          <Handle
            type="source"
            position={Position.Right}
            className={`${
              data.isHandler
                ? "!w-3 !h-3 !rounded-sm !bg-transparent !border-transparent"
                : "!w-3 !h-3 !rounded-sm !bg-background !border-gray-300 !flex !items-center !justify-center"
            }`}
          />
        </Tooltip>
      )}
    </div>
  );
}
