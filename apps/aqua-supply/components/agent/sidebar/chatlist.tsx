import { Skeleton } from "@/components/ui/skeleton";
import { Agent, useGetAgents } from "@/hooks/data-fetching/useAgent";
import { cn } from "@/lib/utils";
import {
  Provider,
  Root,
  Trigger,
  Portal,
  Content,
  Arrow,
} from "@radix-ui/react-tooltip";
import Link from "next/link";
import { useRouter } from "next/router";

interface ListItemProps {
  agent: Agent;
  onSelect?: () => void;
}

const ListItem = ({ agent, onSelect }: ListItemProps) => {
  const router = useRouter();

  const { agent: agentId } = router.query;

  return (
    <Provider>
      <Root>
        <Trigger asChild>
          <Link
            href={`/agents/${agent.id}`}
            className="min-w-xs px-2 block"
            onClick={onSelect}
          >
            <div className="space-y-1">
              <div
                className={cn(
                  `p-3 rounded-lg flex flex-col gap-1 ${
                    agentId === agent.id
                      ? "bg-primary/20 border-primary/30"
                      : "bg-background-second"
                  } cursor-pointer`
                )}
              >
                <div className="flex items-center gap-2">
                  <h3
                    className={cn(
                      `font-medium text-sm ${agentId === agent.id ? "text-primary" : ""} truncate`
                    )}
                  >
                    {agent.name}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground mt-1 truncate">
                  {agent.description}
                </p>
              </div>
            </div>
          </Link>
        </Trigger>

        <Portal>
          <Content side="right" className="content max-w-xs" sideOffset={-5}>
            <Arrow />
            <div className="left-0 p-2 bg-gray-50 text-gray-700 text-xs shadow-[0_0_10px_rgba(0,0,0,0.15)] rounded-md z-40">
              <p className="font-semibold">{agent.name}</p>
              <p>{agent.description}</p>
            </div>
          </Content>
        </Portal>
      </Root>
    </Provider>
  );
};

interface ChatListProps {
  isCollapsed?: boolean;
  onAgentSelect?: () => void;
}

export function ChatList({
  isCollapsed = false,
  onAgentSelect,
}: ChatListProps) {
  const { data: agentResponse, isLoading } = useGetAgents({
    page: 1,
    pageSize: 20,
    // Static ID for demo purpose
    project_id: "586c18d2-9684-4c0c-9055-6fe3a93991c5",
  });

  const agents = agentResponse?.data?.agents;

  if (isLoading) {
    return (
      <div className={cn("space-y-2", isCollapsed ? "ml-1" : "min-w-96 ml-2")}>
        <div className="space-y-2">
          <Skeleton className="h-8 w-1/4 bg-gray-300" />
          <Skeleton className="h-8 w-7/12 bg-gray-300" />
        </div>

        <div className="space-y-2">
          <Skeleton className="h-8 w-1/4 bg-gray-300" />
          <Skeleton className="h-8 w-7/12 bg-gray-300" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {agents?.map((item) => (
        <ListItem key={item.id} agent={item} onSelect={onAgentSelect} />
      ))}
    </div>
  );
}
