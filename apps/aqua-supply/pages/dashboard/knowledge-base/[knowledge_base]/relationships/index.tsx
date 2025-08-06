import Relationships from '@/components/knowledge-base/page/Relationships';
import AgentsLayout from '@/components/layouts/agents-layout';
import { KnowledgebaseLayout } from '@/components/layouts/knowledgebase-layout';
import { KnowledgeBaseProvider } from '@/contexts/knowledge-base-context';
import { ReactElement } from 'react';

function RelationshipContent() {
  return <Relationships className="mx-auto max-w-[1036px]" />;
}

export default function RelationshipPage() {
  return (
    <KnowledgeBaseProvider>
      <KnowledgebaseLayout>
        <RelationshipContent />
      </KnowledgebaseLayout>
    </KnowledgeBaseProvider>
  );
}

RelationshipPage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
