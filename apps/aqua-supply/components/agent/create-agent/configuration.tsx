import { Label } from '@/components/ui/label';
import { MultiSelect } from '@/components/ui/multi-select';
import NumberInput from '@/components/ui/number-input';
import {
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Select,
} from '@/components/ui/select/select';
import { TextareaWithGenerate } from '@/components/ui/textarea-with-generate';
import { Tooltip } from '@/components/ui/tooltip';
import { Small } from '@/components/ui/typography';
import { Skeleton } from '@/components/ui/skeleton';
import { useAgent } from '@/contexts/agent-context';
import { useGenerateAgentInstruction, useGetLLMs } from '@/hooks/data-fetching/useAgentMeta';
import {
  useInfiniteKnowledgeBases,
  useGetKnowledgeBase,
} from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import { Info } from 'lucide-react';
import { useRouter } from 'next/router';
import { useProjectContext } from '@/contexts/project-context';

const ConfigurationForm = () => {
  const {
    agentState,
    handleInputChange,
    setAgentState,
    canvasAgentsPreview,
    configurationPanelOpen,
    selectedNode,
  } = useAgent();

  // Use all LLMs instead of infinite LLMs
  const allLLMs = useGetLLMs();

  // Map LLMs to the format expected by the select
  const llmOptions =
    allLLMs.data?.data?.llms?.map(llm => ({
      label: llm.display_name,
      value: llm.id,
    })) || [];

  const {
    mutateAsync: generateInstruction,
    isPending: isGeneratingInstruction,
    cancelRequest: cancelGenerateInstruction,
  } = useGenerateAgentInstruction();

  const router = useRouter();

  const agentInstruction = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.agent_instruction ||
        ''
      : agentState.agent_instruction
    : agentState.agent_instruction;

  const agentLlmId = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.llm_id || ''
      : agentState.llm_id
    : agentState.llm_id;

  const agentKnowledgeBaseId = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.knowledge_base_id ||
        ''
      : agentState.knowledge_base_id
    : agentState.knowledge_base_id;

  const agentTemperature = configurationPanelOpen.id
    ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.temperature ?? 0.2
    : agentState.temperature ?? 0.2;

  const agentRecursiveLimit = configurationPanelOpen.id
    ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.recursive_limit ?? 20
    : agentState.recursive_limit ?? 20;

  const agentName = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.agent_name || ''
      : agentState.agent_name
    : agentState.agent_name;
  const agentDescription = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.agent_description ||
        ''
      : agentState.agent_description
    : agentState.agent_description;

  const handleGenerateInstruction = async () => {
    if (!agentState?.agent_name || !agentState?.agent_description) {
      toast({
        title: 'Enter both name and description to generate instruction',
        variant: 'destructive',
      });
      return;
    }

    try {
      const response = await generateInstruction({
        agent_name: agentName || '',
        agent_description: agentDescription || '',
        draft_instruction: agentInstruction || '',
      });
      if (response?.data.generated_instruction) {
        handleInputChange('agent_instruction', response?.data.generated_instruction);
      }
      if (response?.data.draft_instruction) {
        handleInputChange('draft_instruction', response?.data.draft_instruction);
      }
    } catch (error) {
      if ((error as any)?.name === 'AbortError') {
        console.log('Instruction generation cancelled');
      } else {
        toast({
          title: 'Failed to generate instruction. Try again',
          variant: 'destructive',
        });
        console.log('Failed to generate instruction:', error);
      }
    }
  };

  // Use the infinite knowledge bases hook
  const { currentProjectId } = useProjectContext();
  const infiniteKnowledgeBases = useInfiniteKnowledgeBases({
    project_id: currentProjectId || undefined,
  });

  // Get the selected knowledge base details for display
  const { data: selectedKnowledgeBase } = useGetKnowledgeBase(agentKnowledgeBaseId || '');

  return (
    <div className="max-w-[1000px]">
      <Small className="text-gray-400">Create a profile for your AI Agent.</Small>

      <div className="space-y-6 mt-6">
        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            Language Model <span className="text-red-500">*</span>
            <Tooltip message={"Select the AI model that powers your agent's responses."}>
              <Info className="size-4 text-gray-500" />
            </Tooltip>
          </Label>
          {allLLMs.isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select
              value={agentLlmId || ''}
              onValueChange={value => handleInputChange('llm_id', value)}
              disabled={agentState.is_ideaboxai_template_agent}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a language model" />
              </SelectTrigger>
              <SelectContent className="bg-background-second">
                {llmOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex gap-4">
          <div className="space-y-2 flex-1">
            <Label className="flex items-center gap-1">
              Temperature
              <Tooltip message={'Controls creativity: higher values = more diverse responses.'}>
                <Info className="size-4 text-gray-500" />
              </Tooltip>
            </Label>
            <NumberInput
              className="bg-background-second"
              required={true}
              step={0.1}
              min={0}
              max={1}
              value={agentTemperature}
              onChange={value => handleInputChange('temperature', value)}
            />
          </div>

          <div className="space-y-2 flex-1">
            <Label className="flex items-center gap-1">
              Recursive Limit
              <Tooltip message={'Sets how many times the agent can call itself or others.'}>
                <Info className="size-4 text-gray-500" />
              </Tooltip>
            </Label>
            <NumberInput
              className="bg-background-second"
              required={true}
              min={0}
              value={agentRecursiveLimit}
              onChange={value => {
                handleInputChange('recursive_limit', value);
              }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            Agent Instruction<span className="text-red-500">*</span>
            <Tooltip message={'Define how the agent should behave or respond.'}>
              <Info className="size-4 text-gray-500" />
            </Tooltip>
          </Label>
          <TextareaWithGenerate
            placeholder="Guide your agent..."
            className="min-h-[100px]"
            value={agentInstruction}
            onChange={e => {
              handleInputChange('agent_instruction', e.target.value);
              handleInputChange('draft_instruction', '');
            }}
            onGenerateClick={handleGenerateInstruction}
            onCancelClick={cancelGenerateInstruction}
            isGenerating={isGeneratingInstruction}
            previousValue={agentState.draft_instruction}
            handleUndo={() => {
              setAgentState({
                ...agentState,
                agent_instruction: agentState.draft_instruction,
                draft_instruction: agentState.agent_instruction,
              });
            }}
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-1">
            Knowledge Base
            <Tooltip
              message={
                'Link custom data / source data the agent can use to answer questions. this could be either a structured or unstructured knowledge base'
              }
            >
              <Info className="size-4 text-gray-500" />
            </Tooltip>
          </Label>
          <MultiSelect
            mode="single"
            infiniteData={infiniteKnowledgeBases}
            defaultValue={agentKnowledgeBaseId ? [agentKnowledgeBaseId] : []}
            value={agentKnowledgeBaseId ? [agentKnowledgeBaseId] : []}
            selectedOption={
              selectedKnowledgeBase?.data
                ? {
                    label: selectedKnowledgeBase.data.name,
                    value: selectedKnowledgeBase.data.id,
                  }
                : undefined
            }
            onValueChange={values => {
              handleInputChange('knowledge_base_id', values[0] ?? '');
            }}
            createOption={{
              label: 'Create New Knowledge Base',
              onCreate: async () => {
                router.push('/dashboard/knowledge-base/?openCreateModal=true');
              },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ConfigurationForm;
