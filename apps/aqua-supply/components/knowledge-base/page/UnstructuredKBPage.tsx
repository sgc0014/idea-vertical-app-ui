import { useKnowledgeBase } from '@/contexts/knowledge-base-context';
import { useFileProcessingStatus } from '@/hooks/data-fetching/useKnowledgebase';
import { toast } from '@/hooks/use-toast';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { TextInput } from '../inputs/text-input';
import { ResourcesTable } from '../resources-table/resources-table';
import { FileUploadSection } from './FileUploadSection';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ChevronDown, Plus, TextCursor, Upload } from 'lucide-react';
import { Small } from '@/components/ui/typography';
import { Button } from '@/components/ui/button';

export const UnstructuredKnowledgeBasePage = () => {
  const router = useRouter();

  const [processingFileIds, setProcessingFileIds] = useState<string[]>([]);
  const [showTextInput, setShowTextInput] = useState(false);
  const [showUploadPopup, setShowUploadPopup] = useState(false);

  const { isKnowledgeBaseLoading, knowledgebaseData, refetchKnowledgeBase } = useKnowledgeBase();

  // Handle file processing status for each file
  useFileProcessingStatus(router.query.knowledge_base as string, processingFileIds, {
    onSuccess: async fileId => {
      toast({
        title: 'File processed successfully',
      });
      setProcessingFileIds(prev => prev.filter(id => id !== fileId));
      await refetchKnowledgeBase();
    },
    onError: fileId => {
      toast({
        title: 'File processing failed',
        variant: 'destructive',
      });
      setProcessingFileIds(prev => prev.filter(id => id !== fileId));
    },
  });

  if (isKnowledgeBaseLoading) return null;

  return (
    <div className="px-10 py-4 space-y-6 max-h-[calc(100%-58px)] overflow-y-auto">
      <div className="space-y-2">
        <h4 className="text-text font-semibold text-xl leading-7">Data Source</h4>{' '}
        <Small className="text-gray-400">
          Upload unstructured knowledge bases to be used as a data source for agents and automation.
        </Small>
      </div>
      <div className="!mt-10">
        {!knowledgebaseData?.files || knowledgebaseData.files.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-text/80">
            <Small className="text-gray-400">
              {`There's no data source yet — add one now to get started!`}
            </Small>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="mt-4 flex items-center gap-2">
                  <Plus className="text-white dark:text-black text-sm" /> Add Data
                  <ChevronDown className="text-white dark:text-black text-sm" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setShowUploadPopup(true)}>
                  <Upload className="text-text text-md" />
                  Upload From Device
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setShowTextInput(true)}>
                  <TextCursor className="text-text" />
                  Add Markdown/Text
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <ResourcesTable
            data={knowledgebaseData?.files || []}
            isLoading={isKnowledgeBaseLoading}
            action={
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button className="flex items-center gap-2">
                      <Plus className="text-white dark:text-black text-sm" /> Add Data
                      <ChevronDown className="text-white dark:text-black text-sm" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => setShowUploadPopup(true)}>
                      <Upload className="text-text text-md" />
                      Upload From Device
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setShowTextInput(true)}>
                      <TextCursor className="text-text" />
                      Add Markdown/Text
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            }
          />
        )}
      </div>
      {/* Upload From Device Dialog */}
      <Dialog open={showUploadPopup} onOpenChange={setShowUploadPopup}>
        <DialogContent className="max-w-lg p-4 py-5">
          <FileUploadSection
            onFileProcessing={fileId => setProcessingFileIds(prev => [...prev, fileId])}
            onUploadComplete={() => setShowUploadPopup(false)}
          />
        </DialogContent>
      </Dialog>
      {/* Add Markdown/Text Dialog */}
      <TextInput open={showTextInput} onClose={() => setShowTextInput(false)} />
    </div>
  );
};
