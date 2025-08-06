import { KnowledgeBaseTable } from '@/components/knowledge-base/knowledge-base-table/knowledge-base-table';
import AgentsLayout from '@/components/layouts/agents-layout';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { H3 } from '@/components/ui/typography';
import { useTableFilter } from '@/hooks/use-table-filter';
import { ArrowRight, Plus } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { ReactElement, useState, useEffect } from 'react';
import KnowledgebaseSvg from '../../../public/images/knowledgebaseSvg';
import StructuredDataSvg from '../../../public/images/structuredDataSvg';
import UnstructuredDataSvg from '../../../public/images/unstructuredDataSvg';
import CreateDialog from '@/components/knowledge-base/page/CreateDialog';
import { KnowledgeBaseProvider, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { KnowledgeBaseType, useGetKnowledgeBases } from '@/hooks/data-fetching/useKnowledgebase';
import { useProjectContext } from '@/contexts/project-context';

export default function KnowledgeBasePage() {
  const searchParams = useSearchParams();
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const { isCreateKnowledgeBase, setIsCreateKnowledgeBase, setKnowledgebaseData } =
    useKnowledgeBase();
  const [createType, setCreateType] = useState<null | KnowledgeBaseType>(null);
  const { currentProjectId } = useProjectContext();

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
    urlParamPrefix: 'knowledge',
  });

  const { data: knowledgebasesData, isFetching } = useGetKnowledgeBases({
    page: currentPage,
    pageSize: pageSize,
    search: searchQuery,
    sort_by: sortBy,
    sort_order: sortOrder,
    project_id: currentProjectId || undefined,
  });
  const knowledgebases = knowledgebasesData?.data.knowledge_bases || [];
  const totalCount = knowledgebasesData?.data.pagination?.totalCount || 0;
  const pageCount = Math.ceil(totalCount / pageSize);

  // Open popover if query param openCreateModal is true
  useEffect(() => {
    if (searchParams.get('openCreateModal') === 'true') {
      setIsPopoverOpen(true);
    }
  }, [searchParams]);

  const handleOpenCreateDialog = (type: KnowledgeBaseType) => {
    setCreateType(type); //set to be created kb type
    setIsPopoverOpen(false); //close popover
    setIsCreateKnowledgeBase(true); //open create dialog
    setKnowledgebaseData(prev => ({ ...prev, knowledge_base_type: type })); // Set the knowledge base type in context
  };

  const knowledgeBaseItems = [
    {
      id: 'unstructured',
      name: 'Unstructured Data',
      info: "This type of data doesn't follow fixed format.",
      examples: ['.csv', '.pdf', '.xlsx', '.png', '.jpg'],
      icon: UnstructuredDataSvg,
      clickFn() {
        handleOpenCreateDialog(KnowledgeBaseType.UNSTRUCTURED);
      },
    },
    {
      id: 'structured',
      name: 'Structured Data',
      info: 'Data organized in rows and columns, often stored in relational databases or spreadsheets.',
      examples: ['mysql', 'postgres'],
      icon: StructuredDataSvg,
      clickFn() {
        handleOpenCreateDialog(KnowledgeBaseType.STRUCTURED);
      },
    },
  ];

  const KnowledgeBaseTypeContent = () => (
    <div className="space-y-2">
      {knowledgeBaseItems.map(item => (
        <div
          key={item.name}
          id={item.id}
          onClick={item.clickFn}
          className="hover:cursor-pointer group relative"
        >
          <div className="items-center gap-2 p-4 border border-border rounded-lg shadow dark:bg-background-first bg-white">
            <div className="flex items-center gap-3">
              {item.icon && <item.icon width={'24'} height={'24'} />}
              <span className="text-lg font-semibold leading-7">{item.name}</span>
            </div>
            <div className="flex flex-col mt-2">
              <span className="text-sm font-normal dark:text-text text-gray-900 leading-5">
                {item.info}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 mt-2 dark:text-text text-gray-500">
              <span className="text-sm font-normal leading-5 mr-2">Examples</span>
              {item.examples.map((example, index) => (
                <div key={example} className="text-sm">
                  <span className="bg-muted px-1 rounded-sm">{example}</span>
                  {index < item.examples.length - 1 && <span className="px-1">,</span>}
                </div>
              ))}
            </div>
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
              <ArrowRight className="text-primary" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <>
      {isCreateKnowledgeBase && createType && <CreateDialog kbType={createType.toLowerCase()} />}
      {isPopoverOpen && <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40" />}

      <div className="flex-1 h-screen p-6 py-10 relative">
        <div className="flex justify-between mb-6 items-center relative ">
          <div className="flex items-center gap-2 text-text">
            <KnowledgebaseSvg width={24} height={24} />
            <H3>Knowledge Bases</H3>
          </div>

          {/* Main Create Knowledge Base button with Popover */}
          {(knowledgebases.length > 0 || isFetching) && (
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
              <PopoverTrigger asChild className="z-50">
                <Button>
                  <Plus />
                  Create Knowledge Base
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[362px] bg-transparent border-none shadow-none !p-0 mt-2 space-y-2 mr-6">
                <KnowledgeBaseTypeContent />
              </PopoverContent>
            </Popover>
          )}
        </div>
        {!isFetching && knowledgebases.length === 0 && !searchQuery ? (
          <div className="flex flex-col items-center justify-center h-64 text-text/80">
            <span className="text-gray-400 mb-4">
              {`There's no knowledge base yet — create now to get started!`}
            </span>
            <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
              <PopoverTrigger asChild>
                <Button>
                  <Plus />
                  Create Knowledge Base
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[362px] bg-transparent border-none shadow-none !p-0 mt-2 space-y-2">
                <KnowledgeBaseTypeContent />
              </PopoverContent>
            </Popover>
          </div>
        ) : (
          <div className={`relative z-0 ${isPopoverOpen ? 'pointer-events-none' : ''}`}>
            <KnowledgeBaseTable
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
          </div>
        )}
      </div>
    </>
  );
}

KnowledgeBasePage.getLayout = function getLayout(page: ReactElement) {
  return (
    <AgentsLayout>
      <KnowledgeBaseProvider>{page}</KnowledgeBaseProvider>
    </AgentsLayout>
  );
};
