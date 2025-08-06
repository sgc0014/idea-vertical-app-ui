import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MultiTextInput } from '@/components/ui/multi-text-input';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';

const CreateDialog = ({ kbType }: { kbType: string }) => {
  const {
    knowledgebaseData,
    setKnowledgebaseData,
    handleSave,

    isKnowledgeBaseCreating,
    isCreateKnowledgeBase,
    setIsCreateKnowledgeBase,
  } = useKnowledgeBase();

  return (
    <div>
      <Dialog open={isCreateKnowledgeBase}>
        <DialogContent size="md" className="gap-3" hasClose={false}>
          <DialogTitle>
            <h3 className="font-semibold text-lg leading-7">Name & Description</h3>
            <p className="text-sm font-normal text-gray-500">
              Create general information for{' '}
              {<span className="font-semibold capitalize">{kbType} Knowledge Base.</span>}
            </p>
          </DialogTitle>
          <div>
            <div className="space-y-3">
              <div>
                <Label>
                  Name <span className="text-red-500">*</span>
                </Label>

                <Input
                  value={knowledgebaseData?.name}
                  className="bg-background-second mt-1"
                  onChange={e =>
                    setKnowledgebaseData({ ...knowledgebaseData, name: e.target.value })
                  }
                  placeholder="Knowledge base name"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  placeholder="Describe your knowledge base..."
                  className="min-h-[80px] mt-1"
                  value={knowledgebaseData?.description || ''}
                  onChange={e =>
                    setKnowledgebaseData({ ...knowledgebaseData, description: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Tags</Label>
                <MultiTextInput
                  placeholder="Type tag here"
                  value={knowledgebaseData?.tags || []}
                  onValueChange={(tags: string[]) =>
                    setKnowledgebaseData({ ...knowledgebaseData, tags })
                  }
                  suggestions={[]}
                  createOption={{
                    label: 'Create new tag',
                    onCreate: async (newTag: string) => {
                      // Add the new tag to the current tags
                      const currentTags = knowledgebaseData?.tags || [];
                      setKnowledgebaseData({
                        ...knowledgebaseData,
                        tags: [...currentTags, newTag],
                      });
                    },
                    showOnlyForNewValues: true,
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button
                variant="ghost"
                onClick={() => {
                  setIsCreateKnowledgeBase(false);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={knowledgebaseData?.name?.length === 0 || isKnowledgeBaseCreating}
                isLoading={isKnowledgeBaseCreating}
              >
                Create
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateDialog;
