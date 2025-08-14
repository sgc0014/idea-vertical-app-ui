import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import DescriptionCard from "@/components/ui/table/description-card";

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
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

const ListItem = ({ agent }: { agent: Agent }) => {
  const router = useRouter();

  const { agent: agentId } = router.query;
  return (
    <Provider>
      <Root>
        <Trigger asChild>
          <div className="min-w-xs px-3">
            <div className="space-y-1">
              <Link href={`/agents/${agent.id}`}>
                <div
                  className={cn(
                    `p-3 rounded-lg ${
                      agentId === agent.id
                        ? "bg-primary/5 border-primary/30"
                        : "bg-white dark:bg-background border-gray-400"
                    } border cursor-pointer`
                  )}
                >
                  <h3
                    className={cn(
                      `font-medium text-sm ${agentId === agent.id ? "text-primary" : ""} truncate`
                    )}
                  >
                    {agent.name}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 truncate">
                    {agent.description}
                  </p>
                </div>
              </Link>
            </div>
          </div>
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

export function ChatList() {
  const { data: agentResponse, isLoading } = useGetAgents({
    page: 1,
    pageSize: 20,
    // Static ID for demo purpose
    project_id: "586c18d2-9684-4c0c-9055-6fe3a93991c5",
  });

  const agents = agentResponse?.data?.agents;

  if (isLoading) {
    return (
      <div className="space-y-2 min-w-96 h-[90vh] overflow-clip ml-2">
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
    <div className="space-y-3 group-data-[collapsible=icon]:hidden">
      {agents?.map((item) => (
        <ListItem key={item.id} agent={item} />
      ))}
    </div>
  );
}
