import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Small } from '@/components/ui/typography';
import { useAgent } from '@/contexts/agent-context';
import { Info } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Tooltip } from '@/components/ui/tooltip';
import LockIconSvg from '../../../../public/images/lockOnSvg';
import TeamIconSvg from '../../../../public/images/teamSvg';
import { AvatarUpload } from '../AvatarUpload';
import { MultiTextInput } from '@/components/ui/multi-text-input';

const GeneralAgentForm = ({ isPanel }: { isPanel: boolean }) => {
  const {
    agentState,
    handleInputChange,
    isAgentsFetching,
    configurationPanelOpen,
    canvasAgentsPreview,
    selectedNode,
  } = useAgent();

  if (isAgentsFetching) {
    return <GeneralFormSkeleton />;
  }

  const agentName = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.agent_name || ''
      : agentState?.agent_name
    : agentState?.agent_name;

  const agentDescription = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.agent_description ||
        ''
      : agentState?.agent_description
    : agentState?.agent_description;

  const visibility = configurationPanelOpen.id
    ? selectedNode.id
      ? canvasAgentsPreview?.find(agent => agent.agent_id === selectedNode.id)?.visibility || ''
      : agentState?.visibility
    : agentState?.visibility;

  return (
    <div className="max-w-[1000px]">
      <Small className="text-gray-400">Create a profile for your AI Agent.</Small>

      <div className="space-y-4 mt-6">
        <div className="space-y-2">
          <Label>Avatar</Label>
          <AvatarUpload />
        </div>

        <div className="space-y-2">
          <Label>
            Name <span className="text-red-500">*</span>
          </Label>
          <Input
            className="bg-background-second"
            placeholder="Type agent name"
            value={agentName}
            disabled={agentState?.is_ideaboxai_template_agent}
            onChange={e => handleInputChange('agent_name', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea
            placeholder="Briefly describe what this agent can do..."
            className="min-h-[100px]"
            value={agentDescription}
            onChange={e => handleInputChange('agent_description', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Tags</Label>
          <MultiTextInput
            placeholder="Type tag here"
            value={agentState?.tags || []}
            onValueChange={(tags: string[]) => handleInputChange('tags', tags)}
            suggestions={[]}
            createOption={{
              label: 'Create new tag',
              onCreate: async (newTag: string) => {
                // Handle new tag creation - this could be sent to backend
                console.log('New tag created:', newTag);
                // Add the new tag to the current tags
                const currentTags = agentState?.tags || [];
                handleInputChange('tags', [...currentTags, newTag]);
              },
              showOnlyForNewValues: true,
            }}
          />
        </div>
        {!isPanel && (
          <div className="space-y-2 md:w-1/2">
            <Label className="flex items-center gap-1.5">
              Visibility
              <Tooltip
                message={
                  <div className="flex flex-col gap-3 leading-[14px]">
                    <div>
                      <p className="font-semibold">Private</p>
                      <span>Only visible to you</span>
                    </div>

                    <div>
                      <p className="font-semibold">Workspace</p>
                      <span>Visible to members of the workspace</span>
                    </div>
                  </div>
                }
              >
                <Info className="size-4 text-gray-500" />
              </Tooltip>
            </Label>
            <Select
              value={visibility}
              onValueChange={value => handleInputChange('visibility', value)}
              disabled={agentState.is_ideaboxai_template_agent}
              defaultValue="private"
            >
              <SelectTrigger>
                <SelectValue placeholder="Select agent visibility" />
              </SelectTrigger>
              <SelectContent className="bg-background-second">
                <SelectItem value="private">
                  <div className="flex items-center gap-1">
                    <div>
                      <LockIconSvg />
                    </div>
                    <span>Private</span>
                  </div>
                </SelectItem>

                <SelectItem value="workspace">
                  <div className="flex items-center gap-1">
                    <div>
                      <TeamIconSvg />
                    </div>
                    <span>Workspace</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
    </div>
  );
};

export default GeneralAgentForm;

function GeneralFormSkeleton() {
  return (
    <>
      <Small className="text-gray-400 mt-4">Create a profile for your AI Agent.</Small>
      <div className="space-y-4 mt-6">
        <div className="space-y-2">
          <Label>Avatar</Label>
          <Skeleton className="w-16 h-16 rounded-full" />
        </div>

        <div className="space-y-2">
          <Label>Name</Label>
          <Skeleton className="h-10 w-full" />
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Language Model</Label>
          <Skeleton className="h-10 w-full" />
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Skeleton className="h-[100px] w-full" />
        </div>

        <div className="space-y-2">
          <Label>Tags</Label>
          <Skeleton className="h-10 w-full" />
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Visibility</Label>
          <Skeleton className="h-[50px] w-1/2" />
        </div>
      </div>
    </>
  );
}
