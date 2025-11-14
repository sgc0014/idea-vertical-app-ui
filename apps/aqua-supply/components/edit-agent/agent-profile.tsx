import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AgentConfig, useGetAgent } from "@/hooks/data-fetching/useAgent";
import Image from "next/image";
import { useRouter } from "next/router";
import LogoSvg from "../../public/images/logoSvg";
import { Skeleton } from "../ui/skeleton";
import { Large, Small } from "../ui/typography";

interface AgentProfileProps {
  agentConfig?: Partial<AgentConfig>;
  onConfigChange: (updatedConfig: Partial<AgentConfig>) => void;
  isLoading?: boolean;
}

export default function AgentProfile({
  agentConfig,
  onConfigChange,
  isLoading = false,
}: AgentProfileProps) {
  const router = useRouter();
  const { data: agentResponse } = useGetAgent(router.query.agent as string);

  const agent = agentResponse?.data;

  if (isLoading) {
    return (
      <div className="space-y-8 p-6">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-full" />
          <Skeleton className="h-6 w-32" />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-gray-500 text-sm">Language Model</Label>
            <Skeleton className="h-5 w-40" />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-500 text-sm">Agent Description</Label>
            <Skeleton className="h-[72px] w-full" />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-500 text-sm">Agent Instruction</Label>
            <Skeleton className="h-[96px] w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center gap-3">
        <>
          {agent?.agent_icon_uri ? (
            <div className="w-10 h-10 bg-gray-100 rounded-full border border-gray-200 flex items-center justify-center">
              <Image
                src={agent?.agent_icon_uri || ""}
                alt="Agent Icon"
                width={24}
                height={24}
              />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-full overflow-hidden">
              <LogoSvg size={40} />
            </div>
          )}
        </>
        <Large className="light:text-black">{agentConfig?.name}</Large>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label className="text-gray-500">Language Model</Label>
          <Small className="">{agentConfig?.config?.llms.join(", ")}</Small>
        </div>

        <div className="space-y-2">
          <Label className="text-gray-500">Agent Description</Label>
          <Textarea
            className="bg-transparent"
            value={agentConfig?.description}
            rows={3}
            onChange={(e) =>
              onConfigChange({ ...agentConfig, description: e.target.value })
            }
          />
        </div>

        <div className="space-y-2">
          <Label className="text-gray-500">Agent Instruction</Label>
          <Textarea
            className="bg-transparent"
            value={agentConfig?.config?.agent_instruction}
            rows={4}
            onChange={(e) => {
              if (agentConfig?.config) {
                onConfigChange({
                  ...agentConfig,
                  config: {
                    ...agentConfig?.config,
                    agent_instruction: e.target.value,
                  },
                });
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
