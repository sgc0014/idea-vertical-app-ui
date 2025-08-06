import { useLoopEdge } from "@/hooks/use-loop-edge";
import { BaseEdge, Edge, EdgeProps } from "@xyflow/react";

export function LoopEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style = {},
  data,
  ...props
}: EdgeProps<
  Edge<{
    startLabel: string;
    endLabel: string;
    offsets?: { vertical: number; horizontal: number };
  }>
>) {
  const {
    isHovered,
    setIsHovered,
    offsets,
    setActiveResizer,
    calculateEdgePath,
  } = useLoopEdge({
    id,
    initialOffsets: data?.offsets || undefined,
  });

  const arrowSize = 10;

  const handleMouseDown = (resizerId: string) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveResizer(resizerId);
  };

  return (
    <>
      {/* Main edge group container */}
      <g
        className="group"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Base edge path */}
        <BaseEdge
          path={calculateEdgePath(
            sourceX,
            sourceY,
            targetX,
            targetY,
            offsets,
            arrowSize
          )}
          {...props}
          className="group"
          style={{
            ...style,
            strokeWidth: 2,
            stroke: `${
              isHovered ? "hsl(var(--primary))" : "hsl(var(--gray-400))"
            }`,
            strokeDasharray: "4",
            pointerEvents: "all",
          }}
          focusable={false}
        />

        {/* Resize handles - only visible when edge is hovered */}
        {isHovered && (
          <>
            {/* Top-right resizer */}
            <circle
              cx={sourceX + offsets.horizontal}
              cy={sourceY - offsets.vertical}
              r="4"
              fill="hsl(var(--primary))"
              cursor="nesw-resize"
              onMouseDown={handleMouseDown("top-right")}
              stroke="transparent"
              strokeWidth="20"
            />
            {/* Bottom-right resizer */}
            <circle
              cx={sourceX + offsets.horizontal}
              cy={targetY + offsets.vertical}
              r="4"
              fill="hsl(var(--primary))"
              cursor="nwse-resize"
              onMouseDown={handleMouseDown("bottom-right")}
              stroke="transparent"
              strokeWidth="20"
            />
          </>
        )}
      </g>
    </>
  );
}
