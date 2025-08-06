import { StructuredKnowledgeBasePage } from '@/components/knowledge-base/page/StructuredKBPage';
import { UnstructuredKnowledgeBasePage } from '@/components/knowledge-base/page/UnstructuredKBPage';
import AgentsLayout from '@/components/layouts/agents-layout';
import {
  KnowledgebaseCanvasLayout,
  KnowledgebaseLayout,
} from '@/components/layouts/knowledgebase-layout';
import { KnowledgeBaseProvider, useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { KnowledgeBaseType } from '@/hooks/data-fetching/useKnowledgebase';
import { ReactFlowProvider } from '@xyflow/react';
import { ReactElement } from 'react';

export const KBLoader = () => {
  return (
    <div className="flex flex-col mt-8 items-center h-screen">
      <div className="w-3/4 m-6">
        <div className="h-64 bg-gray-200 rounded w-full"></div>
      </div>
      <div className="w-3/4">
        <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-6 py-1">
            <div className="h-12 bg-gray-200 rounded w-full"></div>
            <div className="h-10 bg-gray-200 rounded w-full"></div>
            <div className="h-8 bg-gray-200 rounded w-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const KnowledgeBasePageBody = () => {
  const { isKnowledgeBaseLoading, knowledgebaseData } = useKnowledgeBase();
  if (isKnowledgeBaseLoading) {
    return (
      <KnowledgebaseLayout>
        <KBLoader />
      </KnowledgebaseLayout>
    );
  }

  if (knowledgebaseData?.knowledge_base_type === KnowledgeBaseType.STRUCTURED) {
    return (
      <KnowledgebaseCanvasLayout>
        <StructuredKnowledgeBasePage />
      </KnowledgebaseCanvasLayout>
    );
  }

  if (knowledgebaseData?.knowledge_base_type === KnowledgeBaseType.UNSTRUCTURED) {
    return (
      <KnowledgebaseLayout>
        <UnstructuredKnowledgeBasePage />
      </KnowledgebaseLayout>
    );
  }

  return null;
};

function KnowledgeBasePageContent() {
  return (
    <div className="flex-1 h-screen overflow-hidden">
      <KnowledgeBasePageBody />
    </div>
  );
}

export default function KnowledgeBasePage() {
  return (
    <ReactFlowProvider>
      <KnowledgeBaseProvider>
        <KnowledgeBasePageContent />
      </KnowledgeBaseProvider>
    </ReactFlowProvider>
  );
}

KnowledgeBasePage.getLayout = function getLayout(page: ReactElement) {
  return <AgentsLayout>{page}</AgentsLayout>;
};
