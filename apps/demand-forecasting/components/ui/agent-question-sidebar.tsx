import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MessageCircleQuestionIcon, X } from "lucide-react";
import styles from "../../styles/components/chat-content.module.css";

import { Small } from "./typography";
import { Agent } from "@/hooks/data-fetching/useAgent";
import { AgentContextState } from "@/contexts/agent-context";
import { Dispatch, SetStateAction } from "react";

interface SampleQuestionSidebarProps {
  agent?: Partial<Agent & AgentContextState>;
  setDefaultMessage: (message: string) => void;
  setTick: Dispatch<SetStateAction<number>>;
  isLoading?: boolean;
  setQuestionOpen: Dispatch<SetStateAction<boolean>>;
}

const AgentQuestionSidebar = ({
  agent,
  setDefaultMessage,
  setTick,
  setQuestionOpen,
}: SampleQuestionSidebarProps) => {
  return (
    <div
      className={cn(
        "border-l border-gray-300 text-text min-w-[320px] max-w-[320px] flex flex-col gap-2",
        styles.reasoningContent
      )}
    >
      <div className="flex justify-between p-2">
        <div className="flex flex-col gap-4">
          <div className="flex gap-2 items-center">
            <>
              <MessageCircleQuestionIcon width={18} height={18} />
              <span className="font-medium">
                Sample Questions ({agent?.sample_prompts?.length})
              </span>
            </>
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => setQuestionOpen(false)}
          className="h-2 w-2 p-2 opacity-70 hover:opacity-100 rounded-sm hover:bg-transparent mt-1 focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
          <X />
        </Button>
      </div>
      <div className="overflow-y-auto p-2 pt-0 flex flex-col gap-3">
        {agent?.sample_prompts?.map((item) => (
          <Button
            key={item.prompt}
            variant="outline"
            className="text-xs text-gray-700 sm:text-sm h-auto whitespace-normal px-2 bg-gray-50
                         rounded-lg border border-gray-300 text-left items-start flex-gro justify-start"
            onClick={() => {
              setDefaultMessage(item.prompt);
              setTick((t) => t + 1);
            }}
          >
            <Small className="leading-6 !mb-0">{item.prompt}</Small>
          </Button>
        ))}
      </div>
    </div>
  );
};

export default AgentQuestionSidebar;
