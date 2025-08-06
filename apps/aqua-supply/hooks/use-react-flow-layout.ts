import { useAgent } from '@/contexts/agent-context';
import { Edge, Node, ReactFlowState, useReactFlow, useStore } from '@xyflow/react';
import { HierarchyPointNode, stratify, tree } from 'd3-hierarchy';
import { timer } from 'd3-timer';
import { useEffect } from 'react';

const options = { duration: 300 };
type LayoutNode = HierarchyPointNode<Node> & {
  _subtreeWidth: number;
};

type LaidOutSubtree = {
  root: LayoutNode;
  width: number;
};

function sequenceLayoutNodes(allNodes: Node[], allEdges: Edge[]): Node[] {
  const isSequenceCandidate = (node: Node) =>
    node.data?.isSequenceNode ||
    (node.data?.isLeafNode && node.data?.isOnlyChild && node.data?.isParentRootLevel);

  const nodeMap = new Map(allNodes.map(node => [node.id, node]));

  const sequenceNodes = allNodes.filter(isSequenceCandidate);
  const validNodeIds = new Set(sequenceNodes.map(n => n.id));

  const sequenceEdges = allEdges.filter(
    edge => validNodeIds.has(edge.source) && validNodeIds.has(edge.target)
  );

  const startNode = sequenceNodes.find(
    node => node.type === 'marker' && node.data?.markerType === 'start'
  );

  if (!startNode) return [];

  const orderedNodeIds: string[] = [];
  let currentId: string | undefined = startNode.id;

  while (currentId) {
    const currentNode = nodeMap.get(currentId);
    if (
      currentNode?.type === 'agent' &&
      currentNode.data?.isRootLevel &&
      !currentNode.data?.markerType
    ) {
      orderedNodeIds.push(currentId);
    }

    const nextEdge = sequenceEdges.find(
      e => e.source === currentId && !nodeMap.get(e.target)?.data?.isLeafNode
    );
    currentId = nextEdge?.target;
  }

  return orderedNodeIds.map(id => nodeMap.get(id)!);
}

function treeLayoutNodes(nodes: Node[], sequenceRootNodes: Node[], edges: Edge[]): Node[] {
  if (nodes.length === 0) {
    return [];
  }

  const rootNodes = sequenceRootNodes;

  if (rootNodes.length === 0) {
    console.warn('No root nodes found in the graph');
    return nodes;
  }

  // ✅ Reset positions to avoid carry-over spacing artifacts
  const freshNodes = nodes.map(n => ({ ...n, position: { x: 0, y: 0 } }));

  // ✅ Build unique node map from fresh nodes
  const uniqueNodesMap = new Map<string, Node>();
  freshNodes.forEach(node => {
    if (!uniqueNodesMap.has(node.id)) {
      uniqueNodesMap.set(node.id, node);
    }
  });

  // Convert map back to array for processing
  const uniqueNodes = Array.from(uniqueNodesMap.values());

  // Also make sure all edges reference valid nodes
  const validEdges = edges.filter(
    edge => uniqueNodesMap.has(edge.source) && uniqueNodesMap.has(edge.target)
  );

  try {
    const positionMap = layoutForest(rootNodes, uniqueNodes, validEdges);

    // Return all nodes with updated positions
    return nodes.map(node => {
      const newPos = positionMap.get(node.id);
      if (newPos) {
        return {
          ...node,
          position: newPos,
        };
      }
      return node; // Keep original position for nodes not in any subtree
    });
  } catch (error) {
    console.error('Layout error:', error);

    // If layout fails, return nodes with their original positions
    return nodes.map(node => ({
      ...node,
      position: node.position,
    }));
  }
}

export function layoutForest(
  rootNodes: Node[],
  uniqueNodes: Node[],
  validEdges: Edge[]
): Map<string, { x: number; y: number }> {
  const spacingX = Math.max(200, 456 - uniqueNodes.length * 2); // or any formula
  const spacingY = 344;

  const positionMap = new Map<string, { x: number; y: number }>();
  const laidOutSubtrees: LaidOutSubtree[] = [];

  // First pass: compute hierarchy and subtree widths
  for (const rootNode of rootNodes) {
    const subtreeNodes = new Set<string>();
    const rootNodeIds = new Set(rootNodes.map(n => n.id));

    // DFS to collect all nodes in this subtree
    const addDescendants = (nodeId: string) => {
      subtreeNodes.add(nodeId);
      for (const edge of validEdges) {
        if (
          edge.source === nodeId &&
          !subtreeNodes.has(edge.target) &&
          !rootNodeIds.has(edge.target)
        ) {
          addDescendants(edge.target);
        }
      }
    };
    addDescendants(rootNode.id);

    const subtreeNodeList = uniqueNodes.filter(n => subtreeNodes.has(n.id));
    const subtreeEdges = validEdges.filter(
      e => subtreeNodes.has(e.source) && subtreeNodes.has(e.target)
    );
    if (subtreeNodeList.length === 0) continue;

    // Build hierarchy
    const stratifier = stratify<Node>()
      .id(d => d.id)
      .parentId(d => {
        if (d.id === rootNode.id) return null;
        return subtreeEdges.find(e => e.target === d.id)?.source ?? null;
      });

    let rawHierarchy;
    try {
      rawHierarchy = stratifier(subtreeNodeList);
    } catch (err) {
      console.warn('Invalid hierarchy for root:', rootNode.id, err);
      continue;
    }

    const layoutFn = tree<Node>().nodeSize([1, 1]);
    const laidOutRoot = layoutFn(rawHierarchy) as LayoutNode;

    // Recursively compute subtree width
    const computeSubtreeWidth = (node: LayoutNode): number => {
      if (!node.children || node.children.length === 0) {
        node._subtreeWidth = 1;
        return 1;
      }
      const total = node.children.reduce((sum, child) => {
        return sum + computeSubtreeWidth(child as LayoutNode);
      }, 0);
      node._subtreeWidth = total;
      return node._subtreeWidth;
    };

    const widthUnits = computeSubtreeWidth(laidOutRoot);
    laidOutSubtrees.push({
      root: laidOutRoot,
      width: widthUnits * spacingX,
    });
  }

  // Second pass: assign absolute positions
  let currentX = 0;

  for (const { root: laidOutRoot } of laidOutSubtrees) {
    // Recursively assign positions for nodes in this subtree
    const assignPositions = (node: LayoutNode, xOffset: number, depthY: number) => {
      const nodeWidth = Math.max(1, node._subtreeWidth ?? 1) * spacingX;
      let currentChildX = xOffset;

      if (node.children && node.children.length > 0) {
        for (const child of node.children) {
          const c = child as LayoutNode;
          const childWidth = Math.max(1, c._subtreeWidth ?? 1) * spacingX;
          assignPositions(c, currentChildX, depthY + spacingY);
          currentChildX += childWidth;
        }

        const firstChild = node.children[0] as LayoutNode;
        const lastChild = node.children[node.children.length - 1] as LayoutNode;
        const x1 = positionMap.get(firstChild.data.id)?.x ?? xOffset;
        const x2 = positionMap.get(lastChild.data.id)?.x ?? xOffset;
        const parentX = node.children.length === 1 ? x1 : (x1 + x2) / 2;

        positionMap.set(node.data.id, { x: parentX, y: depthY });
      } else {
        const x = xOffset + nodeWidth / 2;
        positionMap.set(node.data.id, { x, y: depthY - 10 });
      }
    };

    assignPositions(laidOutRoot, currentX, 0);

    // ✅ Dynamically compute actual rightmost x for this subtree
    const subtreeNodeIds = new Set<string>();
    laidOutRoot.each(d => subtreeNodeIds.add(d.data.id));

    const subtreeRightX = Math.max(
      ...Array.from(subtreeNodeIds).map(id => positionMap.get(id)?.x ?? 0)
    );

    currentX = subtreeRightX + spacingX; // only space enough to prevent overlap
  }

  // Normalize layout to remove unnecessary left space
  const minX = Math.min(...Array.from(positionMap.values()).map(pos => pos.x));
  if (minX > 0) {
    for (const [id, pos] of positionMap.entries()) {
      positionMap.set(id, { x: pos.x - minX, y: pos.y });
    }
  }

  return positionMap;
}

// this is the store selector that is used for triggering the layout, this returns the number of nodes once they change
const nodeCountSelector = (state: ReactFlowState) => state.nodeLookup.size;

function useLayout() {
  // this ref is used to fit the nodes in the first run
  // after first run, this is set to false

  // we are using nodeCount as the trigger for the re-layouting
  // whenever the nodes length changes, we calculate the new layout
  const nodeCount = useStore(nodeCountSelector);

  const { getNodes, getNode, setNodes, setEdges, getEdges, fitView } = useReactFlow();
  const { triggerLayout } = useAgent();

  useEffect(() => {
    // Skip layout on empty graph or when only default nodes are present
    const allNodes = getNodes();
    if (allNodes.length === 0) {
      return;
    }

    // We need at least 0.5 second delay to ensure all nodes are properly rendered
    const layoutTimer = setTimeout(() => {
      try {
        // get the current nodes and edges
        const allNodes = getNodes();
        const allEdges = getEdges();

        // Log node IDs to help diagnose duplicates
        const nodeIds = allNodes.map(node => node.id);
        const duplicateIds = nodeIds.filter((id, index) => nodeIds.indexOf(id) !== index);

        if (duplicateIds.length > 0) {
          console.warn('Duplicate node IDs detected:', duplicateIds);

          // Filter out duplicates to prevent errors
          const uniqueNodes = allNodes.filter((node, index) => {
            return nodeIds.indexOf(node.id) === index;
          });

          setNodes(uniqueNodes);
          return;
        }

        let sequenceRootNodes: Node[] = [];
        try {
          if (allNodes.length > 0) {
            sequenceRootNodes = sequenceLayoutNodes(allNodes, allEdges);
          }
        } catch (error) {
          console.error('Error in sequence layout:', error);
        }

        const markerNodes = allNodes.filter(node => node?.type === 'marker');
        const nonSequenceNodes = allNodes.filter(
          node => !markerNodes.some(seqNode => seqNode.id === node.id) || node.data?.hasChildren
        );

        let treeLayouted: Node[] = [];
        try {
          if (nonSequenceNodes.length > 0) {
            treeLayouted = treeLayoutNodes(nonSequenceNodes, sequenceRootNodes, allEdges);
          }
        } catch (error) {
          console.error('Error in tree layout:', error);
        }
        const START_END_SPACING = 120;
        const START_END_Y_OFFSET = 30;
        const HORIZONTAL_SPACING = 300;
        const START_X = 0;
        const START_Y = 0;

        // Find markers
        const startNode = allNodes.find(n => n.data?.markerType === 'start');
        const endNode = allNodes.find(n => n.data?.markerType === 'end');
        //if treeLayouted.length <= 2 that means its a new canvas so add small X value for end ndoe
        const rightMostX =
          treeLayouted.length <= 2
            ? 180
            : Math.max(...treeLayouted.map(n => n.position.x + 300 / 2));
        // Position start node
        if (startNode) {
          // Determine how far left the layout currently starts
          const minX = Math.min(...treeLayouted.map(n => n.position.x));

          // Shift all nodes so the tree starts at START_END_SPACING
          const xShift = START_END_SPACING - minX;
          // Shift existing nodes right
          treeLayouted = treeLayouted.map(node => ({
            ...node,
            position: {
              x: node.position.x + xShift,
              y: node.position.y,
            },
          }));

          // Add start node at leftmost position
          treeLayouted.unshift({
            ...startNode,
            position: {
              x: START_X,
              y: START_Y + START_END_Y_OFFSET,
            },
          });
        }

        // Position end node
        if (endNode) {
          const updatedEndNode = {
            ...endNode,
            position: {
              x: rightMostX + HORIZONTAL_SPACING,
              y: START_Y + START_END_Y_OFFSET,
            },
          };
          treeLayouted.push(updatedEndNode);
        }

        // Combine the layouts, adjusting positions to prevent overlap
        const targetNodes = [...treeLayouted];
        if (targetNodes.length === 0) {
          console.warn('No nodes were laid out successfully');
          return;
        }

        // Build a map for efficient lookup
        const nodeMap = new Map<string, Node>();

        targetNodes.forEach(node => nodeMap.set(node.id, node));

        // to interpolate and animate the new positions, we create objects that contain the current and target position of each node
        const transitions = allNodes.map(node => {
          const targetNode = nodeMap.get(node.id);

          if (!targetNode) {
            // If we don't have a target position, keep the node where it is
            return {
              id: node.id,
              from: node.position,
              to: node.position,
              node,
            };
          }

          return {
            id: node.id,
            // this is where the node currently is placed
            from: getNode(node.id)?.position || node.position,
            // this is where we want the node to be placed
            to: targetNode.position,
            node: {
              ...node,
              position: targetNode.position, // Ensure the final position is set
            },
          };
        });

        // create a timer to animate the nodes to their new positions
        const t = timer((elapsed: number) => {
          const s = elapsed / options.duration;

          const currNodes = transitions.map(({ node, from, to }) => {
            return {
              ...node,
              position: {
                // simple linear interpolation
                x: from.x + (to.x - from.x) * s,
                y: from.y + (to.y - from.y) * s,
              },
            };
          });

          setNodes(currNodes);

          // this is the final step of the animation
          if (elapsed > options.duration) {
            // we are moving the nodes to their destination
            // this needs to happen to avoid glitches
            const finalNodes = transitions.map(({ node, to }) => {
              return {
                ...node,
                position: {
                  x: to.x,
                  y: to.y,
                },
              };
            });

            setNodes(finalNodes);

            // stop the animation
            t.stop();

            // fit the view after initial layout and subsequent changes
            fitView({ duration: 200, padding: 0.2 });
          }
        });

        return () => {
          t.stop();
        };
      } catch (error) {
        console.error('Error in layout process:', error);
      }
    }, 500); // 500ms delay

    return () => {
      clearTimeout(layoutTimer);
    };
  }, [nodeCount, getEdges, getNodes, getNode, setNodes, fitView, setEdges, triggerLayout]);
}

export default useLayout;
