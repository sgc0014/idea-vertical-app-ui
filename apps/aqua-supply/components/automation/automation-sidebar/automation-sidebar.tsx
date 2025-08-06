import SearchComponent from '@/components/ui/search-component';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Tooltip } from '@/components/ui/tooltip';
import { Component, NodeGroup } from '@/hooks/data-fetching/useAutomation';
import { ChevronDown, Info } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAutomation } from '@/contexts/automation-context';
import { useWorkflowManifest } from '@/hooks/data-fetching/useAutomation';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useState, useRef, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { ExtraSmall } from '@/components/ui/typography';

// Helper function to check if two data type arrays are compatible
const areDataTypesCompatible = (
  sourceTypes: string | string[] = [],
  targetTypes: string | string[] = []
): boolean => {
  // If either is empty, return false
  if (!sourceTypes || !targetTypes) return false;

  // Convert to arrays if they're not already
  const sourcesArray = Array.isArray(sourceTypes) ? sourceTypes : [sourceTypes];
  const targetsArray = Array.isArray(targetTypes) ? targetTypes : [targetTypes];

  // Check if any sourceType matches any targetType
  return sourcesArray.some(sourceType => targetsArray.includes(sourceType?.toLowerCase()));
};

function GroupMenuItem({
  group,
  filteredComponentIds,
}: {
  group: NodeGroup;
  filteredComponentIds?: Set<string>;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { theme } = useTheme();

  const isGroupNode = group.components.some(
    component => group.group_name !== component.component_type
  );

  // Filter components if filteredComponentIds is provided
  const visibleComponents = filteredComponentIds
    ? group.components.filter(
        comp => !filteredComponentIds || filteredComponentIds.has(comp.component_type)
      )
    : group.components;

  // If there are no visible components after filtering, don't render anything
  if (filteredComponentIds && visibleComponents.length === 0) {
    return null;
  }

  if (!isGroupNode) {
    return (
      <>
        {visibleComponents.map(component => (
          <NodeMenuItem key={component.component_type} component={component} group={group} />
        ))}
      </>
    );
  }

  return (
    <div>
      <SidebarMenuItem
        className={cn(
          'flex items-center justify-between py-1.5 px-2 hover:bg-gray-100 rounded-md',
          'cursor-pointer mb-1'
        )}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2">
          {group.group_icon_light && (
            <Image
              src={
                theme === 'dark'
                  ? group.group_icon_dark || '/placeholder.svg'
                  : group.group_icon_light || '/placeholder.svg'
              }
              className="w-4 h-4"
              alt="Group icon"
              width={16}
              height={16}
            />
          )}
          <span className="text-sm">{group.group_name}</span>
        </div>
        <div
          className={cn(
            'text-gray-500 transition-transform duration-200',
            isOpen ? 'rotate-180' : 'rotate-0'
          )}
        >
          <ChevronDown size={16} />
        </div>
      </SidebarMenuItem>

      <div
        className={cn(
          'overflow-hidden transition-all duration-200 ease-in-out',
          isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        {visibleComponents.map(component => (
          <NodeMenuItem
            key={component.component_type}
            component={component}
            group={group}
            className="ml-4"
          />
        ))}
      </div>
    </div>
  );
}

function NodeMenuItem({
  component,
  group,
  className,
}: {
  component: Component;
  group: NodeGroup;
  className?: string;
}) {
  const { theme } = useTheme();
  const { activeNodeFamily } = useAutomation();

  const handleNodeClick = (nodeData: Component) => {
    if (activeNodeFamily) {
      const event = new CustomEvent('addNode', {
        detail: {
          ...nodeData,
          component_family: group.component_family,
          node_type: group.component_family === 'Trigger Nodes' ? 'trigger' : 'action',
          component_type: nodeData.component_type,
          component_label: nodeData.component_type,
          icon: {
            light: nodeData.component_icon_light,
            dark: nodeData.component_icon_dark,
          },
          inputs: nodeData.inputs || [],
          outputs: nodeData.outputs || [],
        },
      });
      window.dispatchEvent(event);
    }
  };

  return (
    <Tooltip side="right" message={<p>{component.component_tool_tip}</p>}>
      <SidebarMenuItem
        draggable
        onDragStart={(e: React.DragEvent<HTMLLIElement>) => {
          e.dataTransfer.setData(
            'application/reactflow',
            JSON.stringify({
              ...component,
              component_family: group.component_family,
              node_type: group.component_family === 'Trigger Nodes' ? 'trigger' : 'action',
              component_type: component.component_type,
              component_label: component.component_name?.default_value,
              icon: {
                light: component.component_icon_light,
                dark: component.component_icon_dark,
              },
              inputs: component.inputs || [],
              outputs: component.outputs || [],
            })
          );
          e.dataTransfer.effectAllowed = 'move';
        }}
        className={cn(
          'flex items-center gap-2 py-1.5 px-2 hover:bg-gray-100 rounded-md cursor-pointer',
          className
        )}
        onClick={() => handleNodeClick(component)}
      >
        {component.component_icon_light && (
          <Image
            src={
              theme === 'dark'
                ? component.component_icon_dark || '/placeholder.svg'
                : component.component_icon_light || '/placeholder.svg'
            }
            className="w-4 h-4"
            alt="Component icon"
            width={16}
            height={16}
          />
        )}
        <span className="text-sm">{component.component_name?.default_value}</span>
      </SidebarMenuItem>
    </Tooltip>
  );
}

function NodeFamilySection({
  nodes,
  family,
  filteredComponentIds,
}: {
  nodes: NodeGroup[];
  family: string;
  filteredComponentIds?: Set<string>;
}) {
  return (
    <div className="mb-4">
      <ExtraSmall className="py-2">{family}</ExtraSmall>
      <SidebarMenu>
        {nodes.map(group => (
          <GroupMenuItem
            key={group.group_name}
            group={group}
            filteredComponentIds={filteredComponentIds}
          />
        ))}
      </SidebarMenu>
    </div>
  );
}

export function AutomationSidebar() {
  const { data: manifestResponse, isLoading: isManifestLoading } = useWorkflowManifest();

  // Memoize nodes to prevent the dependency from changing on every render
  const nodes = useMemo(
    () => manifestResponse?.data.result.manifest || [],
    [manifestResponse?.data.result.manifest]
  );

  const { state, isMobile } = useSidebar();
  const isCollapsed = !isMobile && state === 'collapsed';
  const [searchValue, setSearchValue] = useState('');
  const { activeNodeFamily, setActiveNodeFamily } = useAutomation();
  const sidebarRef = useRef<HTMLDivElement>(null);

  // State to hold edge information from custom event
  const [edgeInfo, setEdgeInfo] = useState<{
    edgeId: string;
    sourceId: string;
    targetId: string;
    sourceOutputTypes: string[];
    targetInputTypes: string[];
  } | null>(null);

  // State to hold handler node information
  const [handlerNodeInfo, setHandlerNodeInfo] = useState<{
    handlerId: string;
    sourceId: string | null;
    sourceOutputTypes: string[] | null;
  } | null>(null);

  // State to hold compatible component IDs
  const [compatibleComponentIds, setCompatibleComponentIds] = useState<Set<string> | undefined>(
    undefined
  );

  useEffect(() => {
    if (!isMobile && state === 'collapsed') {
      setActiveNodeFamily(null);
    }
  }, [isMobile, setActiveNodeFamily, state]);

  // Listen for the intermediateEdgeEdit custom event
  useEffect(() => {
    const handleIntermediateEdgeEdit = (event: CustomEvent) => {
      setEdgeInfo(event.detail);
      // Clear any handler node info when editing an edge
      setHandlerNodeInfo(null);
    };

    // Handle handler node clicked event
    const handleHandlerNodeClick = (event: CustomEvent) => {
      setHandlerNodeInfo(event.detail);
      // Clear any edge info when clicking a handler
      setEdgeInfo(null);
    };

    // Handle clicks on the canvas to reset filtering
    const handleCanvasClick = (event: MouseEvent) => {
      // Check if we clicked on the canvas itself (not on a node or edge)
      const target = event.target as Element;

      // Skip if this is a click on a SidePanel backdrop (visible or transparent)
      if (target.getAttribute('data-testid') === 'side-panel-backdrop') {
        return;
      }

      const isCanvasClick = target.classList.contains('react-flow__pane');

      // If it's a canvas click and we have active filtering, reset it
      if (isCanvasClick) {
        if (edgeInfo) {
          setEdgeInfo(null);
        }
        if (handlerNodeInfo) {
          setHandlerNodeInfo(null);
        }
        setCompatibleComponentIds(undefined);
      }
    };

    // Add event listeners
    document.addEventListener('intermediateEdgeEdit', handleIntermediateEdgeEdit as EventListener);
    document.addEventListener('handlerNodeClick', handleHandlerNodeClick as EventListener);
    document.addEventListener('click', handleCanvasClick);

    // Clean up the event listener
    return () => {
      document.removeEventListener(
        'intermediateEdgeEdit',
        handleIntermediateEdgeEdit as EventListener
      );
      document.removeEventListener('handlerNodeClick', handleHandlerNodeClick as EventListener);
      document.removeEventListener('click', handleCanvasClick);
    };
  }, [edgeInfo, handlerNodeInfo]);

  // Process edge or handler node info to filter compatible components
  useEffect(() => {
    // Clear compatible IDs if no active filtering
    if (!edgeInfo && !handlerNodeInfo) {
      setCompatibleComponentIds(undefined);
      return;
    }

    const compatibleIds = new Set<string>();

    if (edgeInfo) {
      // Filter for intermediate edge connections (existing logic)
      const { sourceOutputTypes, targetInputTypes } = edgeInfo;

      nodes.forEach((group: NodeGroup) => {
        group.components.forEach((component: Component) => {
          // Check if component inputs are compatible with source outputs
          const componentInputs = Array.isArray(component.inputs) ? component.inputs : [];
          const hasCompatibleInput = componentInputs.some((input: any) =>
            areDataTypesCompatible(sourceOutputTypes, input.support_data_types)
          );

          // Check if component outputs are compatible with target inputs
          const componentOutputs = Array.isArray(component.outputs) ? component.outputs : [];
          const componentOutputTypes =
            componentOutputs.length > 0
              ? Array.isArray(componentOutputs[0].data_type)
                ? componentOutputs[0].data_type
                : [componentOutputs[0].data_type]
              : [];

          const hasCompatibleOutput = areDataTypesCompatible(
            componentOutputTypes,
            targetInputTypes
          );

          // If both input and output are compatible, add to the set
          if (hasCompatibleInput && hasCompatibleOutput) {
            compatibleIds.add(component.component_type);
          }
        });
      });
    } else if (handlerNodeInfo) {
      // Filter for handler node connections (new logic)
      const { sourceOutputTypes } = handlerNodeInfo;

      if (sourceOutputTypes) {
        nodes.forEach((group: NodeGroup) => {
          // For handler clicks, we only need to check component input compatibility
          group.components.forEach((component: Component) => {
            const componentInputs = Array.isArray(component.inputs) ? component.inputs : [];

            // Check if any input of the component is compatible with the source output types
            const hasCompatibleInput = componentInputs.some((input: any) =>
              areDataTypesCompatible(sourceOutputTypes, input.support_data_types)
            );

            if (hasCompatibleInput) {
              compatibleIds.add(component.component_type);
            }
          });
        });
      }
    }

    setCompatibleComponentIds(compatibleIds);
  }, [edgeInfo, handlerNodeInfo, nodes]);

  // Filter nodes based on search, component family, and compatibility
  const filteredNodes = nodes.filter((group: NodeGroup) => {
    const matchesSearch = group.components.some(
      component =>
        component.component_type.toLowerCase().includes(searchValue.toLowerCase()) ||
        component.component_tool_tip.toLowerCase().includes(searchValue.toLowerCase())
    );

    // If we have compatibleComponentIds, filter components by compatibility
    const hasCompatibleComponents =
      !compatibleComponentIds ||
      group.components.some(component => compatibleComponentIds.has(component.component_type));

    if (!activeNodeFamily) return matchesSearch && hasCompatibleComponents;
    return (
      matchesSearch &&
      group.component_family.toLowerCase().includes(activeNodeFamily.toLowerCase()) &&
      hasCompatibleComponents
    );
  });

  // Group nodes by component_family
  const triggerNodes = filteredNodes.filter(group => group.component_family === 'Trigger Nodes');
  const actionNodes = filteredNodes.filter(group => group.component_family === 'Action Nodes');

  // Update the message shown to users
  const filterMessage = edgeInfo
    ? 'Showing compatible nodes for connection. Click on the canvas to reset the filter.'
    : handlerNodeInfo
    ? 'Showing compatible nodes for this handler. Click on the canvas to reset the filter.'
    : '';

  return (
    <>
      <Sidebar collapsible="icon" className="left-auto z-0" ref={sidebarRef}>
        <SidebarHeader className={cn('mt-12', isCollapsed && 'pt-4')}>
          <SidebarMenu>
            <SidebarMenuItem className={cn(isCollapsed && 'flex items-center justify-center')}>
              {isCollapsed && (
                <Tooltip side="right" message={<p>Expand</p>}>
                  <SidebarTrigger className="mt-0.5" />
                </Tooltip>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarMenu>
            <SidebarMenuItem className={cn(isCollapsed && 'flex items-center justify-center')}>
              <div className="flex items-center justify-between gap-2 group-data-[collapsible=icon]:hidden group-data-[state=collapsed]:px-5">
                <ExtraSmall>Nodes</ExtraSmall>
                <div className="flex items-center gap-6">
                  <Tooltip side="bottom" message={<p>Minimize</p>}>
                    <SidebarTrigger />
                  </Tooltip>
                </div>
              </div>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        {!isCollapsed && (
          <SidebarContent className="p-2">
            <div className="mb-4">
              <div className="relative">
                <SearchComponent
                  className="mt-2"
                  inputClassName="h-7 bg-background"
                  placeholder="Search for node"
                  iconClassName="w-4 h-4 top-[11px] mt-1"
                  value={searchValue}
                  onChange={setSearchValue}
                />
              </div>
            </div>

            {(edgeInfo || handlerNodeInfo) && compatibleComponentIds && (
              <div className="mb-2 px-2 bg-gray-200/50 p-2 flex items-start gap-2 rounded-md dark:bg-background-hover">
                <Info className="text-gray-500 min-w-[14px] h-4" />
                <ExtraSmall className="text-gray-700 leading-[17px] font-normal">
                  {filterMessage}
                </ExtraSmall>
              </div>
            )}

            {isManifestLoading && state === 'expanded' ? (
              <div className="space-y-2">
                <div className="space-y-1">
                  <Skeleton className="h-5 w-28 bg-gray-300" />
                  <Skeleton className="h-8 w-full bg-gray-300" />
                  <Skeleton className="h-8 w-full bg-gray-300" />
                </div>
                <div className="space-y-1 mt-6">
                  <Skeleton className="h-5 w-28 bg-gray-300" />
                  <Skeleton className="h-8 w-full bg-gray-300" />
                  <Skeleton className="h-8 w-full bg-gray-300" />
                  <Skeleton className="h-8 w-full bg-gray-300" />
                </div>
              </div>
            ) : (
              <>
                {triggerNodes.length > 0 || actionNodes.length > 0 ? (
                  <>
                    {(!activeNodeFamily || activeNodeFamily === 'trigger') &&
                      triggerNodes.length > 0 && (
                        <NodeFamilySection
                          nodes={triggerNodes}
                          family="Trigger Nodes"
                          filteredComponentIds={compatibleComponentIds}
                        />
                      )}
                    {(!activeNodeFamily || activeNodeFamily === 'action') &&
                      actionNodes.length > 0 && (
                        <NodeFamilySection
                          nodes={actionNodes}
                          family="Action Nodes"
                          filteredComponentIds={compatibleComponentIds}
                        />
                      )}
                  </>
                ) : (
                  <div className="text-sm text-gray-500 text-center py-4">No nodes found</div>
                )}
              </>
            )}
          </SidebarContent>
        )}
      </Sidebar>
      {isMobile && <SidebarTrigger className="mt-5 ml-3" />}
    </>
  );
}
