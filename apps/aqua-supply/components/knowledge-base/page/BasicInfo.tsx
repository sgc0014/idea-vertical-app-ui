import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Small } from '@/components/ui/typography';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';

export const BasicInfo = () => {
  const { knowledgebaseData, setKnowledgebaseData, isKnowledgeBaseLoading } = useKnowledgeBase();

  const name = knowledgebaseData?.name || '';
  const description = knowledgebaseData?.description || '';

  const handleNameChange = (value: string) => {
    setKnowledgebaseData(prev => ({ ...prev, name: value }));
  };

  const handleDescriptionChange = (value: string) => {
    setKnowledgebaseData(prev => ({ ...prev, description: value }));
  };

  if (isKnowledgeBaseLoading) {
    return <SkeletonBasicInfo />;
  }

  return (
    <section className="space-y-6 w-full bg-background-second">
      <div className="max-w-[1000px]">
        <div className="flex items-center gap-2 mb-6">
          <Small className="text-gray-400">Create a profile for your Knowledge Base.</Small>
        </div>
        <div className="flex flex-col space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Name</Label>
              <span className="text-red-500">*</span>
            </div>
            <Input
              id="name"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              placeholder="Type knowledge base name"
              className="bg-background-second"
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => handleDescriptionChange(e.target.value)}
              placeholder="Briefly describe what this knowledge base covers..."
              className="min-h-[100px]"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end mt-6"></div>
    </section>
  );
};

const SkeletonBasicInfo = () => {
  return (
    <section className="border rounded-lg p-6 space-y-6 w-full bg-background-second">
      <Skeleton className="h-6 w-24" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-12" />
        <Skeleton className="h-11 w-full max-w-md" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-[120px] w-full" />
      </div>
      <div className="flex justify-end mt-6">
        <Skeleton className="h-9 w-28" />
      </div>
    </section>
  );
};
