import {
  DatabaseNode,
  useKnowledgeBase,
} from "@/contexts/knowledge-base-context";
import { Edge, ReactFlowState, useReactFlow, useStore } from "@xyflow/react";
import ELK from "elkjs/lib/elk.bundled.js";
import { useEffect, useRef } from "react";

const elk = new ELK();

// Constants for timing and transitions
const LAYOUT_DEBOUNCE_TIME = 500; // Increased debounce time for better stability
const LAYOUT_TRANSITION_DURATION = 800; // Longer duration for smoother transitions
const MAX_LAYOUT_ATTEMPTS = 3;
const RETRY_DELAY = 1000; // Increased retry delay

export const layoutSchemaNodes = async (
  nodes: DatabaseNode[],
  edges: Edge[]
): Promise<{ nodes: DatabaseNode[]; edges: Edge[] }> => {
  const elkGraph = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": "RIGHT",
      "elk.layered.spacing.nodeNodeBetweenLayers": "300",
      "elk.spacing.nodeNode": "200",
      "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
      "elk.layered.spacing.edgeNodeBetweenLayers": "150",
      "elk.layered.spacing.edgeEdgeBetweenLayers": "150",
      "elk.layered.spacing.edgeNode": "150",
      "elk.layered.spacing.edgeEdge": "150",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.layered.edgeRouting": "ORTHOGONAL",
      "elk.spacing.componentComponent": "250",
      "elk.layered.spacing.baseValue": "150",
      "elk.layered.cycleBreaking.strategy": "DEPTH_FIRST",
      "elk.layered.layering.strategy": "NETWORK_SIMPLEX",
      "elk.layered.considerModelOrder.strategy": "PREFER_EDGES",
    },
    children: nodes.map((node: DatabaseNode) => ({
      id: node.id,
      width: Math.max(Number(node?.measured?.width) || 250, 250),
      height: Math.max(Number(node?.measured?.height) || 100, 100),
    })),
    edges: edges.map((edge: Edge) => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  };

  const layoutedGraph = await elk.layout(elkGraph);

  return {
    nodes: nodes.map((node: DatabaseNode) => {
      const layoutNode =
        layoutedGraph.children &&
        layoutedGraph.children.find((n) => n.id === node.id);
      return {
        ...node,
        position: {
          x: layoutNode?.x ?? 0,
          y: layoutNode?.y ?? 0,
        },
        positionAbsolute: {
          x: layoutNode?.x ?? 0,
          y: layoutNode?.y ?? 0,
        },
      };
    }),
    edges,
  };
};

// Track both node count and edge count
const nodeCountSelector = (state: ReactFlowState) => state.nodeLookup.size;
const edgeCountSelector = (state: ReactFlowState) => state.edges.length;

function useElkLayout() {
  const { getNodes, setNodes, setEdges, getEdges, fitView, getZoom } =
    useReactFlow();
  const { setViewport } = useReactFlow();
  const {
    dontChangeZoomLevel,
    setDontChangeZoomLevel,
    nodesToFocusAfterLayout,
    focusOnNodes,
    setNodesToFocusAfterLayout,
  } = useKnowledgeBase();
  const nodeCount = useStore(nodeCountSelector);
  const edgeCount = useStore(edgeCountSelector);
  const currentZoom = getZoom();
  const layoutTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastLayoutRef = useRef<{ nodes: string[]; edges: string[] }>({
    nodes: [],
    edges: [],
  });
  const isLayoutingRef = useRef(false);
  const layoutAttemptsRef = useRef(0);
  const isAutoLayoutRef = useRef(false);

  // Function to remove transitions from nodes and edges
  const removeTransitions = (nodes: any[], edges: any[]) => {
    return {
      nodes: nodes.map((node) => ({
        ...node,
        style: {
          ...node.style,
          transition: "none",
        },
      })),
      edges: edges.map((edge) => ({
        ...edge,
        style: {
          ...edge.style,
          transition: "none",
        },
      })),
    };
  };

  useEffect(() => {
    if (layoutTimeoutRef.current) {
      clearTimeout(layoutTimeoutRef.current);
    }

    if (isLayoutingRef.current) {
      return;
    }

    layoutTimeoutRef.current = setTimeout(() => {
      const allNodes = getNodes();
      const allEdges = getEdges();

      const allMeasured = allNodes.every((n) => {
        const width = Number(n?.measured?.width);
        const height = Number(n?.measured?.height);
        return !isNaN(width) && width > 0 && !isNaN(height) && height > 0;
      });

      if (allMeasured && allNodes.length > 0) {
        isLayoutingRef.current = true;
        layoutAttemptsRef.current = 0;
        isAutoLayoutRef.current = true;

        const validNodeIds = new Set(allNodes.map((n) => n.id));
        const filteredEdges = allEdges.filter(
          (edge) =>
            validNodeIds.has(edge.source) && validNodeIds.has(edge.target)
        );

        layoutSchemaNodes(allNodes as DatabaseNode[], filteredEdges)
          .then(({ nodes: layoutedNodes, edges: layoutedEdges }) => {
            // Add transition properties to nodes only during auto-layout
            const nodesWithTransitions = layoutedNodes.map((node) => ({
              ...node,
              style: {
                ...node.style,
                transition: `all ${LAYOUT_TRANSITION_DURATION}ms ease-in-out`,
              },
            }));

            // Add transitions to edges only during auto-layout
            const edgesWithTransitions = layoutedEdges.map((edge) => ({
              ...edge,
              style: {
                ...edge.style,
                transition: `all ${LAYOUT_TRANSITION_DURATION}ms ease-in-out`,
              },
            }));

            // Calculate the bounding box of all nodes
            const minX = Math.min(
              ...nodesWithTransitions.map((n) => n.position.x)
            );
            const minY = Math.min(
              ...nodesWithTransitions.map((n) => n.position.y)
            );
            const maxX = Math.max(
              ...nodesWithTransitions.map(
                (n) => n.position.x + (n.measured?.width || 250)
              )
            );
            const maxY = Math.max(
              ...nodesWithTransitions.map(
                (n) => n.position.y + (n.measured?.height || 100)
              )
            );
            const centerX = (minX + maxX) / 2;
            const centerY = (minY + maxY) / 2;

            setNodes(nodesWithTransitions);
            setEdges(edgesWithTransitions);

            // Pan to center without changing zoom
            setTimeout(() => {
              if (typeof setViewport === "function") {
                if (dontChangeZoomLevel) {
                  //For the first time when user opens the knowledge base, we rearrage the layout and fit it into user view after after that any layout change should not change zoom level

                  fitView({
                    duration: LAYOUT_TRANSITION_DURATION,
                    padding: 0.2,
                  });
                  setDontChangeZoomLevel(false);
                } else {
                  setViewport({
                    x: window.innerWidth / 2 - centerX * currentZoom,
                    y: window.innerHeight / 2 - centerY * currentZoom,
                    zoom: currentZoom,
                  });
                }
              }
            }, 50);
            lastLayoutRef.current = {
              nodes: allNodes.map((n) => n.id),
              edges: allEdges.map((e) => `${e.source}-${e.target}`),
            };

            // Remove transitions after auto-layout is complete
            setTimeout(() => {
              isAutoLayoutRef.current = false;
              const {
                nodes: nodesWithoutTransitions,
                edges: edgesWithoutTransitions,
              } = removeTransitions(nodesWithTransitions, edgesWithTransitions);
              setNodes(nodesWithoutTransitions);
              setEdges(edgesWithoutTransitions);

              // Focus on nodes after layout is complete
              if (nodesToFocusAfterLayout.length > 0) {
                setTimeout(() => {
                  focusOnNodes(nodesToFocusAfterLayout);
                  setNodesToFocusAfterLayout([]); // Clear the focus list
                }, 100); // Small delay to ensure nodes are rendered
              }
            }, LAYOUT_TRANSITION_DURATION);
          })
          .catch((error) => {
            console.error("Layout calculation failed:", error);
            if (layoutAttemptsRef.current < MAX_LAYOUT_ATTEMPTS) {
              layoutAttemptsRef.current += 1;
              setTimeout(() => {
                isLayoutingRef.current = false;
                isAutoLayoutRef.current = false;
              }, RETRY_DELAY);
            }
          })
          .finally(() => {
            isLayoutingRef.current = false;
          });
      }
    }, LAYOUT_DEBOUNCE_TIME);

    return () => {
      if (layoutTimeoutRef.current) {
        clearTimeout(layoutTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeCount, edgeCount, getNodes, getEdges, setNodes, setEdges, fitView]);
}

export default useElkLayout;
