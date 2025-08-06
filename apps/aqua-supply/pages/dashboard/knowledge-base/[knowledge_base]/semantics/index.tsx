import { SemanticsPage as Semantics } from '@/components/knowledge-base/page/Semantics';
import AgentsLayout from '@/components/layouts/agents-layout';
import { KnowledgebaseLayout } from '@/components/layouts/knowledgebase-layout';
import { KnowledgeBaseProvider } from '@/contexts/knowledge-base-context';
import { ReactElement } from 'react';

function SemanticsPageContent() {
  return <Semantics />;
}

export default function SemanticsPage() {
  return (
    <KnowledgeBaseProvider>
      <KnowledgebaseLayout>
        <SemanticsPageContent />
      </KnowledgebaseLayout>
    </KnowledgeBaseProvider>
  );
}

SemanticsPage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
