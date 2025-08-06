import AgentsLayout from '@/components/layouts/agents-layout';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AgentProvider, useAgent, convertNodesToAgentStructure } from '@/contexts/agent-context';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { AgentCanvas } from '@/components/agent/create-agent/canvas/agent-canvas';
import ConfigurationForm from '@/components/agent/create-agent/configuration';
import GeneralAgentForm from '@/components/agent/create-agent/general';
import SampleQuestions from '@/components/agent/create-agent/sample-questions';
import ToolsForm from '@/components/agent/create-agent/tools';
import { useRouter } from 'next/router';
import { ReactElement, useMemo, useState, useEffect, useRef } from 'react';
import { AgentVersioningSidebar } from '@/components/agent-versioning-sidebar';
import HistorySvg from '@/components/icons/history-svg';
import { useGetAgentVersion, useRestoreAgentVersion } from '@/hooks/data-fetching/useAgent';
import { UnsavedChangesDialog } from '@/components/ui/unsaved-changes-dialog';
import { ChevronLeft } from 'lucide-react';
import { Small } from '@/components/ui/typography';
import { deepEqual } from '@/lib/utils';

export default function AgentPage() {
  return (
    <AgentProvider>
      <AgentPageContent />
    </AgentProvider>
  );
}

function AgentPageContent() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('general');
  const [isVersionOpen, setIsVersionOpen] = useState(false);
  const [versionId, setVersionId] = useState('');
  const { data: agentVersion, isLoading: versionLoading } = useGetAgentVersion(
    router.query.agent as string
  );
  const { mutate, isPending: restoreLoading } = useRestoreAgentVersion();
  const currentVersion = agentVersion?.data.versions?.find(item => item?.is_active);

  const {
    agentState,
    isAgentsCreating,
    isAgentsFetching,
    handleSave,
    isMultiAgent,
    setIsMultiAgent,
    nodes,
    edges,
    canvasAgents,
    setAgentState,
    setNodes,
    setEdges,
    setCanvasAgents,
  } = useAgent();

  const isCanvasSavedRef = useRef(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [nextRoute, setNextRoute] = useState<string | null>(null);
  const initialAgentStateRef = useRef<any>(null);
  const initialMultiAgentRef = useRef<any>(null);
  const initialNodesRef = useRef<any>(null);
  const initialEdgesRef = useRef<any>(null);
  const initialCanvasAgentsRef = useRef<any>(null);

  const prevAgentParamRef = useRef<string | undefined>(router.query.agent as string | undefined);

  const lastApiAgentsConfigRef = useRef<any>(null);
  const lastApiCanvasConfigRef = useRef<any>(null);

  const lastApiAgentStateRef = useRef<any>(null);
  const lastApiNodesRef = useRef<any>(null);
  const lastApiEdgesRef = useRef<any>(null);
  const lastApiCanvasAgentsRef = useRef<any>(null);

  const lastSavedAgentsConfigRef = useRef<any>(null);

  useEffect(() => {
    const currentAgentParam = router.query.agent as string | undefined;
    prevAgentParamRef.current = currentAgentParam;
  }, [router.query.agent]);

  useEffect(() => {
    if (router.query.agent === 'new') {
      if (agentState.created_by_display_name) {
        initialAgentStateRef.current = JSON.parse(JSON.stringify(agentState));
        initialMultiAgentRef.current = isMultiAgent;
        initialNodesRef.current = JSON.parse(JSON.stringify(nodes || []));
        initialEdgesRef.current = JSON.parse(JSON.stringify(edges || []));
        initialCanvasAgentsRef.current = JSON.parse(JSON.stringify(canvasAgents || []));
      }
    } else if (agentState.agent_id) {
      // For edit, after fetch
      initialAgentStateRef.current = JSON.parse(JSON.stringify(agentState));
      initialMultiAgentRef.current = isMultiAgent;
      initialNodesRef.current = JSON.parse(JSON.stringify(nodes || []));
      initialEdgesRef.current = JSON.parse(JSON.stringify(edges || []));
      initialCanvasAgentsRef.current = JSON.parse(JSON.stringify(canvasAgents || []));
      // Set lastSavedAgentsConfigRef for edit mode
      if (isMultiAgent) {
        const constructedAgentsConfig = convertNodesToAgentStructure(
          nodes || [],
          edges || [],
          canvasAgents || []
        ).agents;
        lastSavedAgentsConfigRef.current = JSON.parse(JSON.stringify(constructedAgentsConfig));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentState.agent_id, agentState.created_by_display_name]);

  // Update these refs when agentState is loaded from API (edit mode)
  useEffect(() => {
    if (router.query.agent !== 'new' && agentState.agent_id) {
      // Store the full state for discard
      lastApiAgentStateRef.current = JSON.parse(JSON.stringify(agentState));
      lastApiNodesRef.current = JSON.parse(JSON.stringify(nodes || []));
      lastApiEdgesRef.current = JSON.parse(JSON.stringify(edges || []));
      lastApiCanvasAgentsRef.current = JSON.parse(JSON.stringify(canvasAgents || []));
      // Construct the current agents_config and canvas_config as would be sent to backend
      const constructedAgentsConfig = convertNodesToAgentStructure(
        nodes || [],
        edges || [],
        canvasAgents || []
      ).agents;
      const constructedCanvasConfig = { nodes: nodes || [], edges: edges || [] };
      lastApiAgentsConfigRef.current = JSON.parse(JSON.stringify(constructedAgentsConfig));
      lastApiCanvasConfigRef.current = JSON.parse(JSON.stringify(constructedCanvasConfig));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentState.agent_id]);

  // Set isCanvasSaved to false on any change to agentState, nodes, edges, or canvasAgents
  useEffect(() => {
    isCanvasSavedRef.current = false;
  }, [agentState, nodes, edges, canvasAgents]);

  function hasUnsavedChanges() {
    if (!initialAgentStateRef.current) return false;
    if (isMultiAgent) {
      // Compare only the relevant fields of agentState
      const relevantFields = [
        'agent_name',
        'agent_description',
        'agent_profile_pic',
        'agent_profile_pic_extension',
        'sample_questions',
        'is_multi_agent',
        'visibility',
      ];
      const currentGeneral: Record<string, any> = {};
      const initialGeneral: Record<string, any> = {};
      for (const key of relevantFields) {
        currentGeneral[key] = (agentState as any)[key];
        initialGeneral[key] = (initialAgentStateRef.current as any)[key];
      }
      if (!deepEqual(currentGeneral, initialGeneral)) return true;
      // If canvas was just saved, skip config checks
      if (isCanvasSavedRef.current) return false;
      // For multi agent, compare the agents_config as sent to backend
      const constructedAgentsConfig = convertNodesToAgentStructure(
        nodes || [],
        edges || [],
        canvasAgents || []
      ).agents;
      const constructedCanvasConfig = { nodes: nodes || [], edges: edges || [] };
      if (!deepEqual(constructedAgentsConfig, lastSavedAgentsConfigRef.current)) return true;
      if (!deepEqual(constructedCanvasConfig, lastApiCanvasConfigRef.current)) return true;
      if (isMultiAgent !== initialMultiAgentRef.current) return true;
      return false;
    } else {
      const initAgentState = { ...initialAgentStateRef.current, draft_instruction: '' };
      if (!deepEqual(agentState, initAgentState)) return true;
      if (isMultiAgent !== initialMultiAgentRef.current) return true;
      if (!deepEqual(nodes || [], initialNodesRef.current || [])) return true;
      if (!deepEqual(edges || [], initialEdgesRef.current || [])) return true;
      if (!deepEqual(canvasAgents || [], initialCanvasAgentsRef.current || [])) return true;
      return false;
    }
  }

  // Intercept route changes
  useEffect(() => {
    const handleRouteChangeStart = (url: string) => {
      if (hasUnsavedChanges()) {
        setShowUnsavedDialog(true);
        setNextRoute(url);
        // Block navigation
        router.events.emit('routeChangeError');
        throw 'Route change aborted due to unsaved changes.';
      }
    };
    router.events.on('routeChangeStart', handleRouteChangeStart);
    return () => {
      router.events.off('routeChangeStart', handleRouteChangeStart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentState, isMultiAgent]);

  // Dialog handlers
  const handleDiscard = () => {
    setShowUnsavedDialog(false);
    // Reset state to last API values (for edit mode)
    if (router.query.agent !== 'new') {
      if (setAgentState && lastApiAgentStateRef.current)
        setAgentState(lastApiAgentStateRef.current);
      if (setNodes && lastApiNodesRef.current) setNodes(lastApiNodesRef.current);
      if (setEdges && lastApiEdgesRef.current) setEdges(lastApiEdgesRef.current);
      if (setCanvasAgents && lastApiCanvasAgentsRef.current)
        setCanvasAgents(lastApiCanvasAgentsRef.current);
    }
    // Mark current state as clean (after state is reset)
    initialAgentStateRef.current = JSON.parse(JSON.stringify(lastApiAgentStateRef.current));
    initialMultiAgentRef.current = isMultiAgent;
    initialNodesRef.current = JSON.parse(JSON.stringify(lastApiNodesRef.current || []));
    initialEdgesRef.current = JSON.parse(JSON.stringify(lastApiEdgesRef.current || []));
    initialCanvasAgentsRef.current = JSON.parse(
      JSON.stringify(lastApiCanvasAgentsRef.current || [])
    );
    // Update lastSavedAgentsConfigRef and lastApiCanvasConfigRef to match reset state
    if (isMultiAgent) {
      const constructedAgentsConfig = convertNodesToAgentStructure(
        lastApiNodesRef.current || [],
        lastApiEdgesRef.current || [],
        lastApiCanvasAgentsRef.current || []
      ).agents;
      lastSavedAgentsConfigRef.current = JSON.parse(JSON.stringify(constructedAgentsConfig));
      const constructedCanvasConfig = {
        nodes: lastApiNodesRef.current || [],
        edges: lastApiEdgesRef.current || [],
      };
      lastApiCanvasConfigRef.current = JSON.parse(JSON.stringify(constructedCanvasConfig));
    }
    isCanvasSavedRef.current = false;
    if (nextRoute) {
      router.replace(nextRoute);
    }
  };
  const handleStay = () => {
    setShowUnsavedDialog(false);
    setNextRoute(null);
  };

  const onRestoreClick = () => {
    mutate(
      { agentId: (router.query.agent as string) || '', versionId },

      {
        onSuccess: () => {
          setIsVersionOpen(false);
        },
        onError: e => {
          console.log(e);
        },
      }
    );
  };

  const dateString = useMemo(() => {
    const date = agentVersion?.data?.versions?.find(item => item.is_active)?.updated_on ?? '';
    if (isNaN(new Date(date).getTime())) return '';
    const dateString = new Date(date).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return dateString;
  }, [agentVersion]);

  // Save handler that also updates the snapshot after save
  const handleSaveAndSnapshot = async () => {
    await handleSave();
    // Mark current state as clean
    initialAgentStateRef.current = JSON.parse(JSON.stringify(agentState));
    initialMultiAgentRef.current = isMultiAgent;
    initialNodesRef.current = JSON.parse(JSON.stringify(nodes || []));
    initialEdgesRef.current = JSON.parse(JSON.stringify(edges || []));
    initialCanvasAgentsRef.current = JSON.parse(JSON.stringify(canvasAgents || []));
    // Immediately update lastApi refs to prevent false unsaved alert

    if (isMultiAgent) {
      const constructedAgentsConfig = convertNodesToAgentStructure(
        nodes || [],
        edges || [],
        canvasAgents || []
      ).agents;
      lastSavedAgentsConfigRef.current = JSON.parse(JSON.stringify(constructedAgentsConfig));
      const constructedCanvasConfig = { nodes: nodes || [], edges: edges || [] };
      lastApiCanvasConfigRef.current = JSON.parse(JSON.stringify(constructedCanvasConfig));
    }
    isCanvasSavedRef.current = true;
  };

  return (
    <div className="flex-1 h-screen overflow-hidden flex flex-col">
      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onDiscard={handleDiscard}
        onStay={handleStay}
      />
      {!isVersionOpen ? (
        <header className="px-6 py-2 border-b border-b-sidebar-border bg-background-first flex justify-between w-full z-30">
          {router.pathname.startsWith('/dashboard/agents/') && router.query.agent ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const agentId = router.query.agent;
                  if (agentId && agentId !== 'new') {
                    router.replace(`/dashboard/agents/${agentId}/chat`);
                  } else {
                    router.push('/dashboard/agents');
                  }
                }}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Back"
              >
                <ChevronLeft className="w-5 h-5 text-text" />
              </button>
              <span className="text-sm font-medium text-text">
                {agentState?.agent_name || 'New Agent'}
              </span>
            </div>
          ) : (
            <Breadcrumbs
              routes={[
                {
                  name: 'Agents',
                  href: '/dashboard/agents',
                },
                {
                  name: agentState?.agent_name || 'New Agent',
                  href: '/dashboard/agents/new',
                  isLoading: isAgentsFetching,
                },
              ]}
            />
          )}

          <div className="flex justify-end gap-4 items-center">
            {router.query?.agent !== 'new' && !versionLoading && (
              <div className="flex gap-4 items-center">
                {currentVersion?.version_number && (
                  <div className="flex items-center justify-center text-xs whitespace-nowrap rounded p-2 h-[20px] bg-gray-300 dark:bg-gray-800 text-text hover:bg-none">
                    v{currentVersion?.version_number}
                  </div>
                )}
                <Button
                  onClick={() => setIsVersionOpen(!isVersionOpen)}
                  size={'icon'}
                  variant={'secondary'}
                  className="rounded-full bg-white border"
                >
                  <HistorySvg />
                </Button>
              </div>
            )}

            <Button onClick={handleSaveAndSnapshot} isLoading={isAgentsCreating}>
              Save
            </Button>
          </div>
        </header>
      ) : (
        <header className="px-6 py-2 border-b border-b-sidebar-border bg-background-first place-items-end grid grid-cols-3 w-full z-30 h-[57px]">
          {currentVersion?.id !== versionId && versionId && (
            <Button
              className="first:col-start-3 row-start-1 "
              isLoading={restoreLoading}
              onClick={onRestoreClick}
            >
              Restore this version
            </Button>
          )}

          <div className="last:col-start-2 place-self-center flex gap-3 items-end">
            <span className="font-semibold dark:text-white">
              {currentVersion?.version_number && 'v' + currentVersion?.version_number}
            </span>
            <span className="text-sm text-gray-500"> {dateString}</span>
          </div>
        </header>
      )}
      <AgentVersioningSidebar
        isOpen={isVersionOpen}
        setOpen={setIsVersionOpen}
        versionId={versionId}
        setVersionId={setVersionId}
      />

      <div className="flex-1 overflow-y-auto bg-background-second px-10 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex items-center justify-between mb-2 flex-wrap gap-3">
            <TabsList className="justify-start h-auto p-0 bg-transparent gap-6">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="configuration">Configuration</TabsTrigger>
              {!isMultiAgent && (
                <TabsTrigger value="tools" disabled={agentState?.is_ideaboxai_template_agent}>
                  Tools
                </TabsTrigger>
              )}
              <TabsTrigger value="sample">Sample Questions</TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-2 text-sm">
              <Small>Multi-Agents</Small>
              <Switch checked={isMultiAgent} onCheckedChange={setIsMultiAgent} />
            </div>
          </div>

          <TabsContent value="general" className="space-y-6">
            <GeneralAgentForm isPanel={false} />
          </TabsContent>

          <TabsContent value="configuration" className="space-y-6">
            {isMultiAgent ? <AgentCanvas /> : <ConfigurationForm />}
          </TabsContent>
          <TabsContent value="tools" className="space-y-6">
            <ToolsForm />
          </TabsContent>
          <TabsContent value="sample">
            <SampleQuestions />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

AgentPage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
