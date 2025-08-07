import { AgentsTable } from '@/components/agents-table/agents-table';
import AgentsLayout from '@/components/layouts/agents-layout';
import { Button } from '@/components/ui/button';
import { H3 } from '@/components/ui/typography';
import { useGetAgents } from '@/hooks/data-fetching/useAgent';
import { useProjectContext } from '@/contexts/project-context';
import { useTableFilter } from '@/hooks/use-table-filter';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ReactElement } from 'react';
import SmallAgentSvg from '../../../public/images/smallAgentSvg';
import DashboardLayout from '@/components/layouts/dashboard-layout';

export default function AgentsPage() {
  const {
    currentPage,
    setCurrentPage,
    searchQuery,
    setSearchQuery,
    sortBy,
    sortOrder,
    handleSortingChange,
    pageSize,
  } = useTableFilter({
    defaultPageSize: 10,
    defaultSortBy: '',
    defaultSortOrder: 'asc',
    enableUrlSync: false,
    urlParamPrefix: 'agents',
  });

  const { currentProjectId } = useProjectContext();

  const { data: agentsResponse, isFetching } = useGetAgents({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
    project_id: currentProjectId || undefined,
  });

  const router = useRouter();
  const agents = agentsResponse?.data.agents || [];
  const totalCount = agentsResponse?.data.pagination?.totalCount || 0;
  const pageCount = Math.ceil(totalCount / pageSize);

  return (
    <div className="flex-1 h-screen p-6 py-10">
      <div className="flex justify-between mb-6 items-center">
        <div className="flex items-center gap-2">
          <SmallAgentSvg width={30} height={30} />
          <H3>Agents</H3>
        </div>

        {(agents.length > 0 || isFetching) && (
          <Button onClick={() => router.push('/dashboard/agents/new')}>
            <Plus />
            Create Agent
          </Button>
        )}
      </div>
      {!isFetching && agents.length === 0 && !searchQuery ? (
        <div className="flex flex-col items-center justify-center h-64 text-text/80">
          <span className="text-gray-400 mb-4">
            {`There's no agent yet — create now to get started!`}
          </span>
          <Button onClick={() => router.push('/dashboard/agents/new')}>
            <Plus />
            Create Agent
          </Button>
        </div>
      ) : (
        <AgentsTable
          agents={agents}
          isFetching={isFetching}
          pagination={{
            pageCount,
            currentPage,
            onPageChange: setCurrentPage,
          }}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSortingChange={handleSortingChange}
        />
      )}
    </div>
  );
}

AgentsPage.getLayout = function getLayout(page: ReactElement) {
  return <DashboardLayout>{page}</DashboardLayout>;
};
