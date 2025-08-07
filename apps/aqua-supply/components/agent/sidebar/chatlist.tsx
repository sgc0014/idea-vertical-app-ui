import { Skeleton } from "@/components/ui/skeleton";
import { useProjectContext } from "@/contexts/project-context";
import { useGetAgents } from "@/hooks/data-fetching/useAgent";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/router";

export function ChatList() {
  const { currentProjectId } = useProjectContext();

  const { data: agentResponse, isLoading } = useGetAgents({
    page: 1,
    pageSize: 20,
    project_id: currentProjectId || undefined,
  });

  const agents = agentResponse?.data?.agents;

  const router = useRouter();

  const { agent: agentId } = router.query;

  if (isLoading) {
    return (
      <div className="space-y-2 min-w-96 h-[90vh] overflow-clip">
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
    <div className="space-y-3 overflow-auto">
      {agents?.map((item) => (
        <div key={item.id} className="min-w-xs">
          <div className="space-y-1">
            <Link href={`/agents/${item.id}`}>
              <div
                className={cn(
                  `p-3 rounded-lg ${
                    agentId === item.id ? "bg-primary/5" : "bg-white"
                  } border border-primary/20 cursor-pointer`
                )}
              >
                <h3
                  className={cn(
                    `font-medium text-sm ${agentId === item.id ? "text-primary" : ""} truncate`
                  )}
                >
                  {item.name}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 truncate">
                  {item.description}
                </p>
              </div>
            </Link>
          </div>
        </div>
      ))}

      {/* {hasMore && (
        <div className="px-3 pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                Loading...
              </div>
            ) : (
              'Load More'
            )}
          </Button>
        </div>
      )} */}
    </div>
  );
}
