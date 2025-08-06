import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MultiTextInput } from '@/components/ui/multi-text-input';
import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import ColumnNamePreferenceSelector from '../inputs/ColumnNamePreferenceSelector';
import {
  ColumnNamePreferenceType,
  KnowledgeBaseType,
} from '@/hooks/data-fetching/useKnowledgebase';

const EditGenralForm = () => {
  const { knowledgebaseData, setKnowledgebaseData, dbStructureId } = useKnowledgeBase();

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: string
  ) => {
    const { value } = e.target;
    setKnowledgebaseData(prevData => ({
      ...prevData,
      [field]: value,
    }));
  };

  const handleDisplayModeInput = (value: ColumnNamePreferenceType) => {
    setKnowledgebaseData(prevData => ({
      ...prevData,
      display_mode: value,
    }));
  };

  return (
    <div className="max-w-[1000px]">
      <div className="space-y-4 mt-6">
        <div className="space-y-2">
          <Label>
            Name<span className="text-red-500">*</span>
          </Label>
          <Input
            className="bg-background-second"
            placeholder="Knowledge Base Name"
            value={knowledgebaseData.name || ''}
            // disabled={agentState?.is_ideaboxai_template_agent}
            onChange={e => handleInputChange(e, 'name')}
          />
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea
            placeholder="Describe your knowledge base..."
            className="min-h-[100px]"
            value={knowledgebaseData?.description || ''}
            onChange={e => handleInputChange(e, 'description')}
          />
        </div>

        <div className="space-y-2">
          <Label>Tags</Label>
          <MultiTextInput
            placeholder="Add tags to categorize your knowledge base..."
            value={knowledgebaseData?.tags || []}
            onValueChange={(tags: string[]) =>
              setKnowledgebaseData(prevData => ({ ...prevData, tags }))
            }
            suggestions={[]}
            createOption={{
              label: 'Create new tag',
              onCreate: async (newTag: string) => {
                // Add the new tag to the current tags
                const currentTags = knowledgebaseData?.tags || [];
                setKnowledgebaseData(prevData => ({
                  ...prevData,
                  tags: [...currentTags, newTag],
                }));
              },
              showOnlyForNewValues: true,
            }}
          />
        </div>
        {dbStructureId &&
          knowledgebaseData?.knowledge_base_type === KnowledgeBaseType.STRUCTURED && (
            <div className="space-y-2">
              <ColumnNamePreferenceSelector
                value={knowledgebaseData?.display_mode as ColumnNamePreferenceType}
                onValueChange={value => handleDisplayModeInput(value)}
              />
            </div>
          )}
      </div>
    </div>
  );
};

export default EditGenralForm;
