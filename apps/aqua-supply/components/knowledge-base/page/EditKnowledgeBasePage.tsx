import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import EditGenralForm from '../edit-knowledge-base/edit-general-form';
import EditCredentialsFrom from '../edit-knowledge-base/edit-credentials-form';
import { Small } from '@/components/ui/typography';
import { useEffect } from 'react';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';

const EditKnowledgebasePage = () => {
  const { setConnectionTestSuccess, knowledgebaseData } = useKnowledgeBase();

  useEffect(() => {
    setConnectionTestSuccess(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isUnstructured = knowledgebaseData?.knowledge_base_type === 'UNSTRUCTURED';

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto">
        <div className="px-10 py-4">
          <Tabs defaultValue="general" className="w-full">
            <TabsList className="justify-start h-auto p-0 bg-transparent gap-6">
              <TabsTrigger value="general">General</TabsTrigger>
              {!isUnstructured && <TabsTrigger value="credentials">Credentials</TabsTrigger>}
            </TabsList>

            <TabsContent value="general" className="space-y-6">
              <Small className="text-gray-400">{`Create general information of the ${
                isUnstructured ? `Unstructured` : `Structured`
              } Knowledge Base.`}</Small>
              <EditGenralForm />
            </TabsContent>

            {!isUnstructured && (
              <TabsContent value="credentials" className="space-y-6">
                <Small className="text-gray-400">Connection details of the database.</Small>
                <EditCredentialsFrom />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default EditKnowledgebasePage;
