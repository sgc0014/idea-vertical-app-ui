import { Button } from "@/components/ui/button";
import { SidePanel } from "@/components/ui/side-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAgent } from "@/contexts/agent-context";
import { useReactFlow, Node, Edge } from "@xyflow/react";
import { Check } from "lucide-react";
import { useTheme } from "next-themes";
import Image from "next/image";
import { useRef, useState } from "react";
import PencilSvg from "../../../../public/images/pencilSvg";
import ConfigurationForm from "../configuration";
import GeneralAgentForm from "../general";
import ToolsForm from "../tools";

export function AgentConfigurationPanel() {
  const {
    selectedNode,
    configurationPanelOpen,
    setConfigurationPanelOpen,
    setSelectedNode,
    canvasAgents,
    setCanvasAgents,
    setCanvasAgentsPreview,
    canvasAgentsPreview,
    setTriggerLayout,
  } = useAgent();
  const { getNode, setNodes, setEdges, getEdges } = useReactFlow();
  const { theme } = useTheme();

  const [isEditing, setIsEditing] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setConfigurationPanelOpen({
      id: null,
    });
    setIsEditing(false);
    setSelectedNode(null);
    setCanvasAgentsPreview(canvasAgents || []);
  };
  const handleNodeClick = () => {
    if (!selectedNode) return;

    const currentNode = getNode(selectedNode.id);
    if (!currentNode) return;

    const edges = getEdges();
    const parentEdges = edges.filter((edge) => edge.target === currentNode.id);
    const parentNodeId = parentEdges[0]?.source;
    const parentNode = parentNodeId ? getNode(parentNodeId) : null;

    if (
      currentNode.type === "agentPlaceholder" &&
      currentNode.data?.isLeafNode
    ) {
      handleLeafNode(currentNode, parentNode ?? null);
    } else if (
      currentNode.type === "agentPlaceholder" &&
      currentNode.data?.insertedAboveChild
    ) {
      handleIntermediateInsertion(currentNode);
    } else if (
      currentNode.type === "agentPlaceholder" &&
      currentNode.data?.hasChild
    ) {
      handlePlaceholderWithChild(currentNode);
    } else if (currentNode.type === "agent") {
      handleExistingAgent(currentNode);
    } else if (
      currentNode.type === "agentPlaceholder" &&
      currentNode.data?.isRootLevel
    ) {
      handleRootPlaceholder(currentNode);
    }

    resetUIState();
  };

  const handleLeafNode = (currentNode: Node, parentNode: Node | null) => {
    const newLeftNodeId1 = uuid();
    const newLeftNodeId2 = uuid();

    const newLeafNode1 = createLeafNode(
      newLeftNodeId1,
      currentNode.position.x - 120,
      currentNode.position.y + 300,
      true,
      false
    );

    const newLeafNode2 = createLeafNode(
      newLeftNodeId2,
      currentNode.position.x + 500,
      currentNode.position.y,
      false,
      true
    );

    setNodes((nodes) => [
      ...updateNodesForLeaf(nodes, currentNode, parentNode),
      newLeafNode1,
      newLeafNode2,
    ]);

    setEdges((edges) => [
      ...updateEdgesForLeaf(edges, currentNode, parentNode),
      createEdge(currentNode.id, newLeftNodeId1),
      createEdge(parentNode?.id || "", newLeftNodeId2),
    ]);
  };

  /**
   * Handles the insertion of a new intermediate node between the current node and its neighbors.
   * This function:
   * 1. Finds the incoming and outgoing edges of the current node
   * 2. Creates a new node in between the current node's connections
   * 3. Updates the edges to connect through the new node
   * 4. Manages node positioning and insertion timing to coordinate with animations
   *
   * @param currentNode - The node that will be replaced by the new intermediate node
   */
  const handleIntermediateInsertion = (currentNode: Node) => {
    // Get all edges and find the specific incoming/outgoing edges for current node
    const edges = getEdges(); // Note: Typo in getEdges()? Should it be getEdges()?
    const incomingEdge = edges.find((e) => e.target === currentNode.id);
    const outgoingEdge = edges.find((e) => e.source === currentNode.id);

    // Exit if we don't have proper connections (both incoming and outgoing required)
    if (!incomingEdge || !outgoingEdge) return;

    // Get the parent (source of incoming edge) and child (target of outgoing edge) nodes
    const parentNode = getNode(incomingEdge.source);
    const childNode = getNode(outgoingEdge.target);
    if (!parentNode || !childNode) return;

    // Create a new node with the same position as current node
    const newNodeId = uuid();
    const newNode = {
      id: newNodeId,
      type: "agent",
      data: { agentName: agentNameDisplay }, // Uses some external agentNameDisplay variable
      position: {
        x: currentNode.position.x,
        y: currentNode.position.y,
      },
    };

    // Update edges:
    // 1. Remove old edges connected to current node
    // 2. Create new edges connecting parent -> newNode -> child
    setEdges((edges) => [
      ...edges.filter(
        (e) => e.id !== incomingEdge.id && e.id !== outgoingEdge.id
      ),
      createEdge(parentNode.id, newNodeId),
      createEdge(newNodeId, childNode.id),
    ]);

    // Update nodes with the new insertion
    setNodes((nodes) => {
      // Calculate where to insert the new node (after the child node position)
      const oldIndex = nodes.findIndex((n) => n.id === childNode.id);
      const nodesWithoutCurrent = nodes.filter((n) => n.id !== currentNode.id);
      const insertIndex =
        oldIndex !== -1 ? oldIndex + 1 : nodesWithoutCurrent.length;
      const updatedNodes = [...nodesWithoutCurrent];
      // Insert the new node at calculated position
      updatedNodes.splice(insertIndex, 0, newNode);
      return updatedNodes;
    });
    setTriggerLayout((prev) => !prev);
  };

  const handlePlaceholderWithChild = (currentNode: Node) => {
    setNodes((nodes) =>
      nodes.map((n) =>
        n.id === currentNode.id
          ? {
              ...n,
              data: { ...n.data, agentName: agentNameDisplay },
              type: "agent",
            }
          : n
      )
    );
  };

  const handleExistingAgent = (currentNode: Node) => {
    setNodes((nodes) =>
      nodes.map((n) =>
        n.id === currentNode.id
          ? { ...n, data: { ...n.data, agentName: agentNameDisplay } }
          : n
      )
    );
  };

  const handleRootPlaceholder = (currentNode: Node) => {
    const newLeftNodeId = uuid();
    const newLeafNode = createLeafNode(
      newLeftNodeId,
      currentNode.position.x + 150,
      currentNode.position.y + 150,
      true,
      true
    );

    setNodes((nodes) => [
      ...nodes.map((n) =>
        n.id === currentNode.id
          ? {
              ...n,
              data: { ...n.data, agentName: agentNameDisplay },
              type: "agent",
            }
          : n
      ),
      newLeafNode,
    ]);

    setEdges((edges) => [...edges, createEdge(currentNode.id, newLeftNodeId)]);
  };

  // Helper functions
  const createLeafNode = (
    id: string,
    x: number,
    y: number,
    isOnlyChild: boolean,
    isParentRootLevel: boolean
  ) => ({
    id,
    type: "agentPlaceholder",
    data: {
      id,
      type: "agentPlaceholder",
      isLeafNode: true,
      isOnlyChild,
      isParentRootLevel,
    },
    position: { x, y },
  });

  const updateNodesForLeaf = (
    nodes: Node[],
    currentNode: Node,
    parentNode: Node | null
  ) =>
    nodes.map((n) => {
      if (n.id === parentNode?.id) {
        return { ...n, data: { ...n.data, hasChildren: true } };
      }
      if (n.id === currentNode.id) {
        return {
          ...n,
          data: {
            ...n.data,
            agentName: agentNameDisplay,
            type: "agent",
            isLeafNode: false,
            isOnlyChild: false,
            isParentRootLevel: true,
          },
          type: "agent",
        };
      }
      return n;
    });

  const updateEdgesForLeaf = (
    edges: Edge[],
    currentNode: Node,
    parentNode: Node | null
  ) =>
    edges.map((e) =>
      parentNode && e.source === parentNode.id && e.target === currentNode.id
        ? {
            ...e,
            target: currentNode.id,
            sourceHandle: parentNode.id + "-bottom",
            targetHandle: currentNode.id + "-top",
          }
        : e
    );

  const createEdge = (source: string, target: string) => ({
    id: uuid(),
    type: "plus",
    source,
    target,
    sourceHandle: source + "-bottom",
    targetHandle: target + "-top",
  });

  const resetUIState = () => {
    setConfigurationPanelOpen({ id: null });
    setIsEditing(false);
    setSelectedNode(null);
    setCanvasAgents(canvasAgentsPreview || []);
  };

  const agentName = canvasAgentsPreview?.find(
    (agent) => agent.agent_id === selectedNode?.id
  )?.agent_name;

  const agentNameDisplay = agentName === undefined ? "New Agent" : agentName;

  return (
    <SidePanel
      isOpen={!!configurationPanelOpen.id}
      onClose={handleClose}
      position="right"
      width="537px"
      hideCloseButton={false}
      showBackdrop={false}
      roundedBorders={false}
      className="bg-white dark:bg-background-first h-80 md:h-96 lg:h-1/2"
      headerContent={
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {selectedNode?.icon && (
                <Image
                  src={
                    theme === "dark"
                      ? selectedNode.icon.dark || "/placeholder.svg"
                      : selectedNode.icon.light || "/placeholder.svg"
                  }
                  alt="Node icon"
                  width={20}
                  height={20}
                  className="w-5 h-5"
                />
              )}
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={agentNameDisplay}
                    onChange={(e) => {
                      setCanvasAgentsPreview((agents) => {
                        return agents.map((agent) => {
                          if (agent.agent_id === selectedNode?.id) {
                            return {
                              ...agent,
                              agent_name: e.target.value,
                            };
                          }
                          return agent;
                        });
                      });
                    }}
                    className="text-sm text-text font-semibold px-2 py-1 bg-transparent rounded-md border border-border focus:outline-none focus:ring-1 focus:ring-primary"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setIsEditing(false);
                      }
                    }}
                  />
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (agentName?.trim()) {
                          setIsEditing(false);
                        }
                      }}
                      className="hover:bg-background-hover p-1.5 rounded-md"
                    >
                      <Check className="w-4 h-4 text-primary" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="text-md text-text font-semibold">
                    {agentNameDisplay}
                  </h2>
                  <button
                    className="hover:bg-background-hover p-2 rounded-md"
                    onClick={() => setIsEditing(true)}
                  >
                    <PencilSvg className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
          {selectedNode?.component_description && (
            <p className="text-sm text-gray-500">
              {selectedNode?.component_description}
            </p>
          )}
        </div>
      }
      footerContent={
        <div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button onClick={handleNodeClick}>Save</Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-auto">
          <div className="px-4 pb-4 pt-1">
            <Tabs defaultValue="general" className="w-full">
              <TabsList className="justify-start h-auto p-0 bg-transparent gap-6">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="configuration">Configuration</TabsTrigger>
                <TabsTrigger value="tools">Tools</TabsTrigger>
              </TabsList>

              <TabsContent value="general" className="space-y-6">
                <GeneralAgentForm isPanel={true} />
              </TabsContent>

              <TabsContent value="configuration" className="space-y-6">
                <ConfigurationForm />
              </TabsContent>

              <TabsContent value="tools" className="space-y-6">
                <ToolsForm isCanvasAgent />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </SidePanel>
  );
}

export function uuid() {
  return (
    new Date().getTime().toString(36) + Math.random().toString(36).slice(2)
  );
}
