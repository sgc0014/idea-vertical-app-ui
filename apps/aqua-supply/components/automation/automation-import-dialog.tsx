import { Trash2, Upload } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

import { Dispatch, SetStateAction, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { useImportWorkFlowCanvas } from '@/hooks/data-fetching/useAutomation';
import { Small } from '../ui/typography';
import { useRouter } from 'next/router';

export function AutomationImportDialog({
  importOpen,
  setImportOpen,
}: {
  setImportOpen: Dispatch<SetStateAction<boolean>>;
  importOpen: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { mutateAsync: importWorkFlow, isPending: importWorkFlowLoading } =
    useImportWorkFlowCanvas();
  const router = useRouter();

  const handleFileSelect = (files: FileList) => {
    const selectedFile = files[0];
    if (selectedFile.type !== 'application/json') {
      toast({
        title: 'Invalid file type',
        description: 'Please upload only .json file',
        variant: 'destructive',
      });
      return;
    }
    setSelectedFile(selectedFile);
  };

  const onImportClick = async () => {
    if (!selectedFile) return;
    try {
      const response = await importWorkFlow({
        file: selectedFile,
        // Name and description is optional / not required but BE has it required so
        // it's setup like so, remove after BE makes it correct
        description: 'Description',
        name: 'Name',
      });
      setImportOpen(false);
      router.push('/dashboard/automation/' + response?.data?.results?.[0]?.data?.id);
    } catch (error) {
      toast({
        title: 'Error saving workflow',
        variant: 'destructive',
      });
      console.error(error);
    }
  };

  return (
    <Dialog
      onOpenChange={open => {
        setImportOpen(open);
        setSelectedFile(null);
      }}
      open={importOpen}
    >
      <DialogContent className="min-w-[700px]">
        <DialogHeader className="mb-2 text-left">
          <DialogTitle>Import Automation File</DialogTitle>
          <DialogDescription>Upload JSON file</DialogDescription>
        </DialogHeader>

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple={false}
          accept=".json"
          onChange={e => {
            if (e.target.files) {
              handleFileSelect(e.target.files);
            }
          }}
        />
        {selectedFile ? (
          <div className="bg-gray-100 p-2 rounded-md flex justify-between px-4">
            <Small className="text-sm">{selectedFile?.name}</Small>
            <Button
              variant={'icon_rounded'}
              size={'icon_small'}
              className="bg-transparent border-none"
              onClick={() => setSelectedFile(null)}
            >
              <Trash2 size={18} />
            </Button>
          </div>
        ) : (
          <div
            className={cn(
              'w-full min-h-[110px] border !bg-background-second rounded-xl border-dashed border-gray-300 cursor-pointer transition-colors px-6 flex flex-col items-center justify-center text-center',
              // isDragging ? 'border-primary bg-primary/5' :
              'bg-gray-100 hover:bg-gray-200'

              // isCreateKnowledgebase && 'cursor-not-allowed'
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex flex-col items-center justify-center gap-2">
              <Upload size={22} className="text-gray-600" />
              <span>
                Drop JSON file here or{' '}
                <span className="text-primary underline cursor-pointer">browse file</span>
              </span>
              <span className="text-sm text-gray-500 mt-2">json file only</span>
            </div>
          </div>
        )}
        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button variant="outline" onClick={() => setSelectedFile(null)}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            onClick={onImportClick}
            isLoading={importWorkFlowLoading}
            disabled={importWorkFlowLoading || !selectedFile}
          >
            Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
