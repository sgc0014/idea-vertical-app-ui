import {
  createEdgeData,
  INITIAL_ACTION_NODE_DATA,
} from "@/hooks/data-fetching/useAutomation";
import {
  EDGE_PROPERTIES,
  HANDLE_SUFFIXES,
  MARKER_PROPERTIES,
} from "@/utilities/constants";
import { MarkerType, useReactFlow } from "@xyflow/react";
import { useEffect } from "react";

interface UseIterateNodeProps {
  id: string;
  initialOffsets?: { vertical: number; horizontal: number };
}

export function useIterateNode({ id }: UseIterateNodeProps) {
  const { getNode, setEdges, setNodes, getEdges } = useReactFlow();

  useEffect(() => {
    const currentNode = getNode(id);
    if (!currentNode) return;

    // Check if there are any outgoing edges from this node
    const edges = getEdges();
    const hasOutgoingEdges = edges.some((edge) => edge.source === id);

    // Only create handler nodes if there are no outgoing edges
    if (!hasOutgoingEdges) {
      const newHandlerId = `action-handler-${Math.random()}`;
      const newHandlerStartData = {
        ...INITIAL_ACTION_NODE_DATA,
        component_id: {
          ...INITIAL_ACTION_NODE_DATA.component_id,
          value: newHandlerId,
        },
      };

      const handlerNode = {
        id: newHandlerId,
        type: "action",
        position: {
          x: currentNode.position.x + EDGE_PROPERTIES.HANDLER_HORIZONTAL_OFFSET,
          y: currentNode.position.y + EDGE_PROPERTIES.HANDLER_VERTICAL_OFFSET,
        },
        data: newHandlerStartData,
      };

      setNodes((nodes) => [...nodes, handlerNode]);
      setEdges((eds) => [
        ...eds,
        createEdgeData(id, handlerNode.id, {
          sourceHandle: id + HANDLE_SUFFIXES.LOOP_START,
        }),
        createEdgeData(id, id, {
          sourceHandle: id + HANDLE_SUFFIXES.LOOP_TOP,
          type: "loop",
          targetHandle: id + HANDLE_SUFFIXES.LOOP_BOTTOM,
          markerEnd: {
            type: MarkerType.Arrow,
            color: "hsl(var(--gray-400))",
            width: MARKER_PROPERTIES.WIDTH,
            height: MARKER_PROPERTIES.HEIGHT,
            markerUnits: "strokeWidth",
          },
        }),
      ]);
    }
  }, [id, getNode, setEdges, setNodes, getEdges]);

  return {
    getNode,
    setEdges,
    setNodes,
  };
}
