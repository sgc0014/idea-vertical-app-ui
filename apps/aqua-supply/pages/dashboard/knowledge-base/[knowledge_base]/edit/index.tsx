import EditKnowledgeBasePage from '@/components/knowledge-base/page/EditKnowledgeBasePage';
import AgentsLayout from '@/components/layouts/agents-layout';
import { KnowledgebaseLayout } from '@/components/layouts/knowledgebase-layout';
import { KnowledgeBaseProvider } from '@/contexts/knowledge-base-context';
import { ReactElement } from 'react';

export default function KnowledgeBasePage() {
  return (
    <KnowledgeBaseProvider>
      <KnowledgebaseLayout>
        <EditKnowledgeBasePage />
      </KnowledgebaseLayout>
    </KnowledgeBaseProvider>
  );
}

KnowledgeBasePage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
