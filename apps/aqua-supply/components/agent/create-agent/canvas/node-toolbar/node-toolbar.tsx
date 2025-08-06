import { Button } from '@/components/ui/button';
import { useAgent } from '@/contexts/agent-context';
import { cn } from '@/lib/utils';
import { Node, useReactFlow } from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import { useRef } from 'react';

interface AgentNodeToolbarProps {
  onDelete: () => void;
  data: Node | null;
  nodeId: string;
}

export function AgentNodeToolbar({ data, onDelete, nodeId }: AgentNodeToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const { getNodes, setNodes, getEdges, setEdges } = useReactFlow();
  const { hoverAgent, setHoverAgent } = useAgent();
  const nodes = getNodes();
  const edges = getEdges();
  const singleParentNodeAvailable = nodes.length <= 4;
  const handleDelete = () => {
    if (!data) return;

    const nodeToDelete = nodes.find(n => n.id === nodeId);
    if (!nodeToDelete) return;

    const startNode = nodes.find(n => n.data?.markerType === 'start');
    const endNode = nodes.find(n => n.data?.markerType === 'end');
    const startNodeId = startNode?.id;
    const endNodeId = endNode?.id;

    // 1. Collect nodes to delete (excluding end node)
    const nodesToDelete = new Set<string>([nodeId]);

    const findDescendants = (parentId: string) => {
      edges.forEach(edge => {
        const targetNode = nodes.find(n => n.id === edge.target);
        if (
          edge.source === parentId &&
          !nodesToDelete.has(edge.target) &&
          !targetNode?.data?.isRootLevel &&
          edge.target !== endNodeId
        ) {
          nodesToDelete.add(edge.target);
          findDescendants(edge.target);
        }
      });
    };
    findDescendants(nodeId);

    // 2. Prepare filtered edges
    const edgesToKeep = edges.filter(
      edge => !nodesToDelete.has(edge.source) && !nodesToDelete.has(edge.target)
    );

    const incomingEdges = edges.filter(
      edge => !nodesToDelete.has(edge.source) && nodesToDelete.has(edge.target)
    );
    const outgoingEdges = edges.filter(
      edge => nodesToDelete.has(edge.source) && !nodesToDelete.has(edge.target)
    );

    // 3. Reconnect parents to surviving children or end
    incomingEdges.forEach(inEdge => {
      const parentNode = nodes.find(n => n.id === inEdge.source);
      if (!parentNode) return;

      const nextChild = outgoingEdges.find(outEdge => {
        const target = nodes.find(n => n.id === outEdge.target);
        return !nodesToDelete.has(outEdge.target) && target?.data?.isRootLevel;
      });

      const wasConnectedToEnd = outgoingEdges.find(outEdge => outEdge.target === endNodeId);
      if (nextChild) {
        edgesToKeep.push({
          id: `reconnect-${parentNode.id}-${nextChild.target}-${Date.now()}`,
          source: parentNode.id,
          target: nextChild.target,
          type: 'plus',
        });
      } else if (wasConnectedToEnd && endNode && !nodesToDelete.has(endNode.id)) {
        edgesToKeep.push({
          id: `reconnect-${parentNode.id}-${endNode.id}-${Date.now()}`,
          source: parentNode.id,
          target: endNode.id,
          type: 'plus',
        });
      }
    });

    const updatedEdges = [...edgesToKeep]; // To use in check

    // 4. Final safety: ensure END node is not orphaned
    if (endNode && !nodesToDelete.has(endNode.id)) {
      const endIsConnected = updatedEdges.some(edge => edge.target === endNodeId);

      if (!endIsConnected) {
        // Pick the last surviving root node
        const survivingRoots = nodes.filter(n => n.data?.isRootLevel && !nodesToDelete.has(n.id));
        const fallbackParent = survivingRoots[survivingRoots.length - 1];

        if (fallbackParent) {
          updatedEdges.push({
            id: `fallback-${fallbackParent.id}-${endNode.id}-${Date.now()}`,
            source: fallbackParent.id,
            target: endNode.id,
            type: 'plus',
          });
        }
      }
    }

    // 5. Final safety: ensure START node is not orphaned
    if (startNode && !nodesToDelete.has(startNode.id)) {
      const startIsConnected = updatedEdges.some(edge => edge.source === startNodeId);
      if (!startIsConnected) {
        const survivingRoots = nodes.filter(n => n.data?.isRootLevel && !nodesToDelete.has(n.id));
        const fallbackChild = survivingRoots[0];

        if (fallbackChild) {
          updatedEdges.unshift({
            source: startNode.id,
            target: fallbackChild.id,
            type: 'plus',
            id: `edge-${startNode.id}-${fallbackChild.id}`,
            animated: false,
            style: {
              strokeWidth: 6,
              stroke: 'hsl(var(--gray-400))',
            },
          });
        }
      }
    }
    // Overwrite edgesToKeep with updatedEdges including fallback
    edgesToKeep.splice(0, edgesToKeep.length, ...updatedEdges);

    // 5. Deduplicate edges
    const uniqueEdges = edgesToKeep.filter(
      (edge, index, self) =>
        index === self.findIndex(e => e.source === edge.source && e.target === edge.target)
    );

    // 6. Update state
    setNodes(nodes.filter(n => !nodesToDelete.has(n.id)));
    setEdges(uniqueEdges);
    onDelete?.();
  };

  return (
    <div
      ref={toolbarRef}
      className={cn(
        'absolute -top-10 right-0 bg-transparent flex items-center gap-2 py-1 transition-opacity z-50',
        !singleParentNodeAvailable && hoverAgent?.id === nodeId
          ? 'opacity-100'
          : 'opacity-0 group-hover:opacity-100'
      )}
      onMouseLeave={() => {
        setHoverAgent(null);
      }}
      onMouseEnter={() => {
        setHoverAgent(data);
      }}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 hover:bg-background-hover border border-border bg-automation-action-bg"
        onClick={handleDelete}
        title="Delete Node"
        onMouseEnter={() => {
          setHoverAgent(data);
        }}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
