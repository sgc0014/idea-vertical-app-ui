import { EDGE_PROPERTIES, HANDLE_SUFFIXES } from "@/utilities/constants";
import { useReactFlow, useUpdateNodeInternals } from "@xyflow/react";
import { useEffect, useState } from "react";
import {
  createEdgeData,
  INITIAL_ACTION_NODE_DATA,
} from "./data-fetching/useAutomation";

interface Offsets {
  vertical: number;
  horizontal: number;
}

interface UseLoopEdgeProps {
  id: string;
  initialOffsets?: Offsets;
}

export function useLoopEdge({
  id,
  initialOffsets = {
    vertical: EDGE_PROPERTIES.DEFAULT_VERTICAL_OFFSET,
    horizontal: EDGE_PROPERTIES.DEFAULT_HORIZONTAL_OFFSET,
  },
}: UseLoopEdgeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [offsets, setOffsets] = useState<Offsets>(initialOffsets);
  const [activeResizer, setActiveResizer] = useState<string | null>(null);
  const { setEdges, getEdges, getNode, setNodes, getEdge } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();

  // Add effect to update edge data when offsets change
  useEffect(() => {
    const currentEdge = getEdge(id);
    if (currentEdge) {
      setEdges((eds) =>
        eds.map((edge) => {
          if (edge.id === id) {
            return {
              ...edge,
              data: {
                ...edge.data,
                offsets: {
                  vertical: offsets.vertical,
                  horizontal: offsets.horizontal,
                },
              },
            };
          }
          return edge;
        })
      );
    }
  }, [offsets, id, getEdge, setEdges]);

  useEffect(() => {
    const currentEdge = getEdge(id);
    if (currentEdge) {
      const currentNode = getNode(currentEdge.source);
      if (!currentNode) return;

      const nodeId = currentNode.id;

      // Check if there are any outgoing edges from the loop end handle
      const edges = getEdges();
      const hasOutgoingEdges = edges.some(
        (edge) =>
          edge.source === nodeId &&
          edge.sourceHandle === nodeId + HANDLE_SUFFIXES.LOOP_END
      );

      // Only create end handler if there are no outgoing edges
      if (!hasOutgoingEdges) {
        const newHandlerEndId = `action-handler-loop-end-${Math.random()}`;
        const newHandlerEndData = {
          ...INITIAL_ACTION_NODE_DATA,
          component_id: {
            ...INITIAL_ACTION_NODE_DATA.component_id,
            value: newHandlerEndId,
          },
        };

        const handlerNodeEnd = {
          id: newHandlerEndId,
          type: "action",
          position: {
            x:
              currentNode.position.x +
              offsets.horizontal +
              EDGE_PROPERTIES.END_HANDLER_HORIZONTAL_OFFSET,
            y: currentNode.position.y + 29,
          },
          data: newHandlerEndData,
        };

        setNodes((nodes) => [...nodes, handlerNodeEnd]);
        setEdges((eds) => [
          ...eds,
          createEdgeData(nodeId, handlerNodeEnd.id, {
            sourceHandle: nodeId + HANDLE_SUFFIXES.LOOP_END,
            isIterateOutput: true,
            data: {
              startLabel: "End",
            },
          }),
        ]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, getNode, setEdges, setNodes, getEdges, offsets]);

  const calculateEdgePath = (
    sourceX: number,
    sourceY: number,
    targetX: number,
    targetY: number,
    offsets: Offsets,
    arrowSize: number
  ) => {
    return `M ${sourceX} ${sourceY} 
      L ${sourceX} ${sourceY - offsets.vertical} 
      L ${sourceX + offsets.horizontal} ${sourceY - offsets.vertical} 
      L ${sourceX + offsets.horizontal} ${targetY + offsets.vertical} 
      L ${targetX} ${targetY + offsets.vertical}
      L ${targetX} ${targetY + EDGE_PROPERTIES.ARROW_SIZE - arrowSize}`;
  };

  const updateHandleAndNodePositions = (
    sourceNode: any,
    edges: any[],
    offsetDiffX: number,
    offsetDiffY: number
  ) => {
    const handleElement = document.querySelector(
      `[data-handleid="${sourceNode.id + HANDLE_SUFFIXES.LOOP_END}"]`
    );
    if (!handleElement) return;

    const rect = handleElement.getBoundingClientRect();
    const currentTransform = (handleElement as HTMLElement).style.transform;
    const currentX = currentTransform
      ? parseFloat(currentTransform.match(/translate\((.*?)px/)?.[1] || "0")
      : rect.x;
    const currentY = currentTransform
      ? parseFloat(currentTransform.match(/,\s*(.*?)px/)?.[1] || "0")
      : rect.y;
    const updatedX = currentX + offsetDiffX;
    const updatedY = currentY + offsetDiffY / 2;

    handleElement.setAttribute(
      "style",
      `transform: translate(${updatedX}px, ${updatedY}px)`
    );
    updateNodeInternals(sourceNode.id);

    const endNodeId = edges.find(
      (edge) => edge.sourceHandle === sourceNode.id + HANDLE_SUFFIXES.LOOP_END
    )?.target;
    if (!endNodeId) return;

    setNodes((nodes: any[]) =>
      nodes.map((node) => {
        if (node.id === endNodeId) {
          const endNode = getNode(endNodeId);
          if (endNode) {
            return {
              ...node,
              position: {
                x: endNode.position.x + offsetDiffX,
                y: endNode.position.y + offsetDiffY / 2,
              },
            };
          }
        }
        return node;
      })
    );
  };

  const handleResizerMovement = (
    resizerId: string,
    movementX: number,
    movementY: number,
    prevOffsets: Offsets
  ): Offsets => {
    const newOffsets = { ...prevOffsets };

    switch (resizerId) {
      case "top-right":
        newOffsets.vertical = Math.max(
          EDGE_PROPERTIES.MIN_VERTICAL_OFFSET,
          prevOffsets.vertical - movementY
        );
        newOffsets.horizontal = Math.max(
          EDGE_PROPERTIES.MIN_HORIZONTAL_OFFSET,
          prevOffsets.horizontal + movementX
        );
        break;
      case "bottom-right":
        newOffsets.vertical = Math.max(
          EDGE_PROPERTIES.MIN_VERTICAL_OFFSET,
          prevOffsets.vertical + movementY
        );
        newOffsets.horizontal = Math.max(
          EDGE_PROPERTIES.MIN_HORIZONTAL_OFFSET,
          prevOffsets.horizontal + movementX
        );
        break;
    }

    return newOffsets;
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!activeResizer) return;

    const movementX = e.movementX;
    const movementY = e.movementY;

    setOffsets((prev) => {
      const newOffsets = handleResizerMovement(
        activeResizer,
        movementX,
        movementY,
        prev
      );

      const currentEdge = getEdge(id);
      if (currentEdge) {
        const sourceNode = getNode(currentEdge.source);
        if (sourceNode) {
          const offsetDiffX = newOffsets.horizontal - prev.horizontal;
          const offsetDiffY = newOffsets.vertical - prev.vertical;
          updateHandleAndNodePositions(
            sourceNode,
            getEdges(),
            offsetDiffX,
            offsetDiffY
          );
        }
      }

      return newOffsets;
    });
  };

  useEffect(() => {
    if (activeResizer) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", () => setActiveResizer(null));
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", () => setActiveResizer(null));
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeResizer]);

  return {
    isHovered,
    setIsHovered,
    offsets,
    setOffsets,
    activeResizer,
    setActiveResizer,
    calculateEdgePath,
  };
}
