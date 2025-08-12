import { Skeleton } from "@/components/ui/skeleton";
import { AgentContextState } from "@/contexts/agent-context";
import { Agent } from "@/hooks/data-fetching/useAgent";
import { Avatar } from "@radix-ui/react-avatar";
import AgentSvg from "../../public/images/agentSvg";
import { Button } from "../ui/button";
import { Large, Small } from "../ui/typography";
import { AvatarFallback, AvatarImage } from "../ui/avatar";
import { cn } from "@/lib/utils";
import { Dispatch, SetStateAction } from "react";

interface AgentDescriptionProps {
  agent?: Partial<Agent & AgentContextState>;
  setDefaultMessage: (message: string) => void;
  setTick: Dispatch<SetStateAction<number>>;
  isLoading?: boolean;
  setQuestionOpen: Dispatch<SetStateAction<boolean>>;
}

export function AgentAvatar({
  agent,
  className,
}: {
  agent?: Partial<Agent & AgentContextState>;
  className?: string;
}) {
  const src = agent?.agent_profile_pic
    ? `data:${agent.agent_profile_pic_type || "image/png"};base64,${agent.agent_profile_pic}`
    : (agent?.agent_icon_uri ?? undefined);

  return (
    <Avatar
      className={cn(
        "h-12 w-12 border border-border overflow-hidden rounded-full",
        className
      )}
    >
      {src ? (
        <>
          <AvatarImage
            src={src}
            alt="Agent avatar"
            className="object-cover h-full w-full"
          />
          {/* Fallback will show only if image fails to load */}
          <AvatarFallback className="flex justify-center items-center bg-white dark:bg-background">
            <AgentSvg className="h-10 w-10" />
          </AvatarFallback>
        </>
      ) : (
        <AvatarFallback className="flex justify-center items-center bg-white dark:bg-background">
          <AgentSvg className="h-10 w-10" />
        </AvatarFallback>
      )}
    </Avatar>
  );
}

const AgentDescription: React.FC<AgentDescriptionProps> = ({
  agent,
  setDefaultMessage,
  isLoading,
  setQuestionOpen,
  setTick,
}) => {
  if (isLoading) {
    return (
      <>
        <div className="border border-gray-300 p-3 rounded-xl gap-3 flex flex-col">
          <div className="flex justify-between items-center">
            <Skeleton className="h-12 w-12 rounded-full" />
            <Skeleton className="h-8 w-16" />
          </div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-16 w-full" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-6 w-32" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
            {[1, 2, 3, 4].map((index) => (
              <Skeleton key={index} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="border border-gray-300 p-3 rounded-xl gap-3 flex flex-col">
        <div className="flex justify-between items-center">
          <AgentAvatar agent={agent} />

          <span className="text-gray-400 text-xs text-right">
            Builder
            <br />
            {agent?.created_by_display_name}
          </span>
        </div>
        <Large>{agent?.name}</Large>
        <Small className="text-gray-700">{agent?.description}</Small>
      </div>
      {agent?.sample_prompts?.length ? (
        <div className="space-y-3">
          <Small className="font-medium">You might ask...</Small>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 auto-rows-auto gap-4 w-full">
            {agent?.sample_prompts?.slice(0, 7)?.map((promptObj, index) => (
              <Button
                key={index}
                variant="outline"
                className="text-xs text-gray-700 sm:text-sm h-auto whitespace-normal px-2 py-4 bg-gray-50
                 rounded-lg border border-gray-300 text-left items-start flex-grow"
                onClick={() => {
                  setDefaultMessage(promptObj.prompt);
                  setTick((t) => t + 1);
                }}
              >
                <Small className="leading-6 line-clamp-4">
                  {promptObj.prompt}
                </Small>
              </Button>
            ))}
            {agent?.sample_prompts?.length >= 8 && (
              <Button
                variant="outline"
                className="text-xs text-gray-700 sm:text-sm h-auto whitespace-normal px-2 py-4 bg-gray-50
                 rounded-lg border border-gray-300 text-left flex-grow pt-0 items-end justify-start"
                onClick={() => setQuestionOpen(true)}
              >
                <Small className="leading-6">
                  Show All{" "}
                  {agent?.sample_prompts?.length &&
                    `+${agent?.sample_prompts?.length - 7}`}
                </Small>
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default AgentDescription;
