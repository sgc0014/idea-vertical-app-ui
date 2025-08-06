import { CanvasToolbar } from '@/components/automation/automation-canvas';
import { Small } from '@/components/ui/typography';
import { useAgent } from '@/contexts/agent-context';
import useLayout from '@/hooks/use-react-flow-layout';
import {
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  NodeTypes,
  OnEdgesChange,
  OnNodesChange,
  ReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback } from 'react';
import { AgentConfigurationPanel } from './agent-configuration-panel';
import AgentNode from './agent-node';
import AgentPlaceholderNode from './agent-placeholder-node';
import { MarkerNode } from './marker-node';
import { PlusEdge } from './plus-edge';

export function AgentCanvas() {
  return (
    <div className={`h-[calc(100vh-180px)]`}>
      <Small className="text-gray-400 mb-3">Build your AI agents team.</Small>
      <ReactFlowProvider>
        <AgentCanvasComponent />
        <AgentConfigurationPanel />
      </ReactFlowProvider>
    </div>
  );
}

const nodeTypes: NodeTypes = {
  agent: AgentNode,
  agentPlaceholder: AgentPlaceholderNode,
  marker: MarkerNode,
};

const edgeTypes = {
  plus: PlusEdge,
};

function AgentCanvasComponent() {
  const { nodes, edges, setNodes, setEdges } = useAgent();

  useLayout();

  const onNodesChange: OnNodesChange = useCallback(
    changes => setNodes(nds => applyNodeChanges(changes, nds)),
    [setNodes]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    changes => setEdges(eds => applyEdgeChanges(changes, eds)),
    [setEdges]
  );

  return (
    <div className="w-full h-full relative bg-background-second rounded-lg border border-border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        proOptions={{ hideAttribution: true }}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.2}
        nodesDraggable={false}
        nodesConnectable={false}
        zoomOnDoubleClick={false}
        deleteKeyCode={null}
      >
        <Background />
        <CanvasToolbar autoLayout={false} />
      </ReactFlow>
    </div>
  );
}
