import { Button } from '@/components/ui/button';
import { SidePanel } from '@/components/ui/side-panel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Base, Small } from '@/components/ui/typography';
import { Wrench } from 'lucide-react';
import React, { Dispatch, SetStateAction, useEffect, useState } from 'react';

import { GenericTab, TabsItem } from '../mcp-agent/GenericTab';

import { useToast } from '@/hooks/use-toast';
import {
  MCPRegistry,
  useCreateMCPRegistry,
  useGetAllMCPManifest,
  useGetMCPRegistryDetail,
  useValidateMCPJson,
} from '@/hooks/data-fetching/useAgentMeta';
import { Skeleton } from '@/components/ui/skeleton';
import { AgentContextState, useAgent } from '@/contexts/agent-context';
import { SavedTool } from '@/hooks/data-fetching/useAgent';
import { useRouter } from 'next/router';

export type Config = {
  command: string;
  args: Array<string | number>;
  env: Record<string, string | number>;
};

function validateFields(
  requiredFields: { id: string; is_required: boolean; label: string }[],
  inputData: Record<string, string | boolean | Record<string, string>>
) {
  const errors: string[] = [];

  requiredFields.forEach(field => {
    const fieldId = field?.id;
    const isRequired = field?.is_required;
    const fieldValue = inputData[fieldId];

    if (isRequired) {
      if (fieldId === 'mcp_server_config') {
        try {
          const mcpConfig = JSON.parse(String(fieldValue));
          if (!mcpConfig.command || !mcpConfig.args.some((arg: unknown) => Boolean(arg))) {
            errors.push(`${field.label} is required!`);
          }
        } catch (e) {
          console.error(e);
          errors.push(`Invalid JSON.`);
        }
      } else {
        if (!fieldValue || (Array.isArray(fieldValue) && fieldValue.every(item => !item))) {
          errors.push(`${field.label} is required!`);
        }
      }
    }
  });

  // Return the error messages or success message
  return errors;
}

export const CustomMCPConfig = ({
  isDynamicToolOpen,
  setIsDynamicToolOpen,
  dynamicToolId,
  isCanvasAgent,
  setDynamicToolId,
}: {
  setIsDynamicToolOpen: Dispatch<SetStateAction<boolean>>;
  dynamicToolId: string;
  isDynamicToolOpen: boolean;
  isCanvasAgent?: boolean;
  setDynamicToolId?: Dispatch<SetStateAction<string>>;
}) => {
  const { query } = useRouter();
  const {
    setAgentState,
    setCanvasAgentsPreview,
    configurationPanelOpen,
    selectedNode,
    canvasAgentsPreview,
    agentState,
    setAgentMCPForm,
    setNewToolId,
    isMultiAgent,
  } = useAgent();
  const { data: allMCPManifest, isLoading: MCPManifestLoading } =
    useGetAllMCPManifest(isDynamicToolOpen);
  const { mutateAsync: createMCPRegistry, isPending: registryLoading } = useCreateMCPRegistry();
  const { mutateAsync: validateJson, isPending: validationPending } = useValidateMCPJson();
  const { data: detailData } = useGetMCPRegistryDetail(dynamicToolId);

  const tools = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.tools
      : agentState.tools
    : agentState.tools;

  const { toast } = useToast();

  const manifestData = allMCPManifest?.data[0];
  const data = manifestData?.manifest;

  const [formData, setFormData] = useState<
    Record<string, string | boolean | Record<string, string>>
  >({});

  const handleError = () => {
    const requiredField = manifestData?.manifest.configs.filter(item => item.is_required) as any;
    const errorArray = validateFields(requiredField, formData);
    if (errorArray.length) {
      toast({ variant: 'destructive', title: errorArray[0] });
      return true;
    }
    return false;
  };

  useEffect(() => {
    if (data) {
      const initialState: Record<string, string | boolean | Record<string, string>> =
        data?.configs.reduce<Record<string, string | boolean>>((acc, item) => {
          acc[item.id] =
            item.type === 'jsonInput'
              ? JSON.stringify(JSON.parse(item.jsonDefaultValue || ''), null, 4)
              : item.type === 'switch'
              ? true
              : '';
          return acc;
        }, {});
      if (dynamicToolId && detailData && tools?.length) {
        const envData: Record<string, any> = {};
        const toolEnv = tools ? tools?.find(item => item.tool_id === dynamicToolId)?.configs : [];

        toolEnv?.map(item => {
          envData[item.key] = item.value;
        });

        const configData: Record<string, any> = { ...detailData.data.mcp_server_config };

        if (query.agent !== 'new') {
          configData['env'] = envData;
        }
        if (isMultiAgent) {
        }
        data?.configs.map(item => {
          initialState[item.id] =
            item.type === 'jsonInput'
              ? JSON.stringify(configData || '', null, 4)
              : item.type === 'switch'
              ? detailData.data.is_json_config
              : detailData.data[item.id as keyof typeof detailData.data] ?? '';
        });
      }

      setFormData(initialState);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, detailData, dynamicToolId, tools, isMultiAgent]);

  const handleSubmit = async () => {
    if (handleError()) return;
    try {
      const env = Object.entries(JSON.parse(String(formData?.mcp_server_config))?.env).map(
        ([key, value]) => ({ key, value })
      );
      const updatedTool = {
        tool_id: dynamicToolId,
        configs: env,
        is_customizable_tool: true,
      };

      const parsed = JSON.parse(formData?.mcp_server_config as string);
      for (const key in parsed?.env) {
        parsed.env[key] = '';
      }
      const postData = {
        ...formData,
        mcp_server_config: parsed,
        mcp_manifest_id: manifestData?.id,
        // Static to set it on BE
        is_active: true,
      } as MCPRegistry;
      if (query.agent !== 'new') {
        postData['agent_id'] = query.agent as string;
      }
      await validateJson(parsed);
      if (!dynamicToolId) {
        const response = await createMCPRegistry(postData);

        setAgentMCPForm(prev => [...(prev ?? []), { ...response.data }]);
        const id = response.data.id;
        if (id) {
          setNewToolId(prev => [...(prev ?? []), id]);
        }
        toast({
          variant: 'default',
          title: 'MCP registry created',
        });
      }
      if (isCanvasAgent) {
        setCanvasAgentsPreview(prev => {
          return prev.map(agent => {
            if (agent.agent_id === configurationPanelOpen.id) {
              return {
                ...agent,
                tools:
                  agent.tools?.map(tool =>
                    tool.tool_id === updatedTool.tool_id ? updatedTool : tool
                  ) || [],
              };
            }
            return agent;
          });
        });
      } else {
        setAgentState((prev: AgentContextState) => ({
          ...prev,
          tools:
            prev.tools?.map((tool: SavedTool) =>
              tool.tool_id === dynamicToolId ? updatedTool : tool
            ) || [],
        }));
      }
      setIsDynamicToolOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <>
      <SidePanel
        isOpen={isDynamicToolOpen}
        onClose={() => {
          setIsDynamicToolOpen(false);
          setDynamicToolId?.('');
        }}
        width="537px"
        showBackdrop
        hideCloseButton={false}
        roundedBorders={false}
        className="bg-white dark:bg-background-first"
        contentClassName="h-[calc(100%-150px)]"
        headerContent={
          <div className="flex flex-col gap-1">
            <div className="flex gap-2 items-center">
              <Wrench size={18} className="dark:text-gray-500" />
              <Base>{(formData['name'] as string) || 'New Tool'}</Base>
            </div>

            <Small className="text-gray-500">
              Customize your own tool to fit your agent’s needs
            </Small>
          </div>
        }
        footerContent={
          <div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setIsDynamicToolOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} isLoading={registryLoading || validationPending}>
                Save
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col h-full">
          <div className="flex-1 h-full overflow-auto">
            <div className="px-4 pb-4 pt-1">
              {MCPManifestLoading && <FormSkeleton />}

              {formData && (
                <Tabs defaultValue="general" className="w-full">
                  <TabsList className="justify-start h-auto p-0 bg-transparent gap-6">
                    {data?.tabs.map(item => (
                      <TabsTrigger key={item.id} value={item.id}>
                        {item.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {data?.tabs.map(item => (
                    <TabsContent key={item.id} value={item.id} className="space-y-6 h-full ">
                      <GenericTab
                        data={data?.configs.filter(config => config.tab === item.id) as TabsItem[]}
                        formData={formData}
                        setFormData={setFormData}
                      />
                    </TabsContent>
                  ))}
                </Tabs>
              )}
            </div>
          </div>
        </div>
      </SidePanel>
    </>
  );
};

function FormSkeleton() {
  return (
    <>
      <div className="space-y-4 mt-6">
        <div className="space-y-2">
          <Skeleton className="w-16 h-16 rounded-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-[100px] w-full" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-[50px] w-1/2" />
        </div>
      </div>
    </>
  );
}
