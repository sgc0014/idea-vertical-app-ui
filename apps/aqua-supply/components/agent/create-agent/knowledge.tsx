import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import SearchComponent from '@/components/ui/search-component';
import { Small } from '@/components/ui/typography';
import { useAgent } from '@/contexts/agent-context';
import { useProjectContext } from '@/contexts/project-context';
import { useGetKnowledgeBases } from '@/hooks/data-fetching/useKnowledgebase';
import { cn } from '@/lib/utils';
import scrollStyles from '@/styles/components/ui/scrollbar.module.css';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/router';
import { useState } from 'react';
import KnowledgebaseSvg from '../../../public/images/knowledgebaseSvg';

const KnowledgeBaseForm = () => {
  const { agentState, setAgentState } = useAgent();
  const [searchValue, setSearchValue] = useState('');

  const router = useRouter();
  const { currentProjectId } = useProjectContext();

  const { data: knowledgebasesData, isFetching } = useGetKnowledgeBases({
    project_id: currentProjectId || undefined,
  });

  const knowledgebases = knowledgebasesData?.data.knowledge_bases || [];
  const filteredKnowledgebases = knowledgebases.filter(kb =>
    kb.name.toLowerCase().includes(searchValue.toLowerCase())
  );

  return (
    <>
      <Small className="text-gray-400 mt-2">Train your AI Agent with dynamic knowledge.</Small>

      <Button onClick={() => router.push('/dashboard/knowledge-base/new')}>
        <Plus />
        Create New
      </Button>

      <div className="space-y-2">
        <div className="relative">
          <Label>Knowlege Base</Label>
          <SearchComponent
            className="mt-2"
            inputClassName="bg-background-second"
            placeholder="Search for your created knowledge base"
            value={searchValue}
            onChange={setSearchValue}
          />
        </div>

        <div
          className={cn(
            'overflow-y-auto max-h-[300px] flex-1 space-y-1 border-b',
            scrollStyles.scrollbarStyle
          )}
        >
          {isFetching ? (
            <KnowledgeBaseListSkeleton />
          ) : (
            filteredKnowledgebases.map(kb => (
              <Button
                variant="ghost"
                key={kb.id}
                className={cn(
                  'w-full flex justify-between px-2 py-2 hover:bg-gray-100',
                  agentState.knowledge_base_id === kb.id && 'bg-background-active'
                )}
                onClick={() => setAgentState({ ...agentState, knowledge_base_id: kb.id })}
              >
                <div className="flex items-center gap-2">
                  <KnowledgebaseSvg />
                  <span>{kb.name}</span>
                </div>
              </Button>
            ))
          )}
        </div>
      </div>
    </>
  );
};

const KnowledgeBaseListSkeleton = () => {
  return (
    <div
      className={cn(
        'overflow-y-auto max-h-[300px] flex-1 space-y-1 border-b',
        scrollStyles.scrollbarStyle
      )}
    >
      {Array.from({ length: 10 }).map((_, index) => (
        <div key={index} className="w-full flex justify-between px-2 py-2 animate-pulse">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-200 rounded" />
            <div className="h-4 w-32 bg-gray-200 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

export default KnowledgeBaseForm;
