import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

import { Dispatch, SetStateAction, useState } from 'react';

import { Button } from '../ui/button';
import { useExportWorkFlowCanvas } from '@/hooks/data-fetching/useAutomation';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
export function AutomationExportDialog({
  exportOpen,
  setExportOpen,
  automationId,
}: {
  setExportOpen: Dispatch<SetStateAction<boolean>>;
  exportOpen: boolean;
  automationId: string;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { mutateAsync: exportWorkFlow, isPending: exportWorkFlowLoading } =
    useExportWorkFlowCanvas();

  const onExportClick = async () => {
    try {
      const response = await exportWorkFlow({ description, name, workflow_ids: [automationId] });
      // The response is in JSON file format
      const jsonString = JSON.stringify(response, null, 2); // Format with indentation
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
    } finally {
      setExportOpen(false);
    }
  };

  return (
    <Dialog onOpenChange={setExportOpen} open={exportOpen}>
      <DialogContent className="min-w-[700px]">
        <DialogHeader className="mb-2 text-left">
          <DialogTitle>Export Automation File</DialogTitle>
          <DialogDescription>Download flow as JSON</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label>
            Name <span className="text-red-500">*</span>
          </Label>
          <Input
            className="bg-background-second"
            placeholder="Type agent name"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea
            placeholder="Describe your automation"
            className="min-h-[100px]"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button
            onClick={onExportClick}
            isLoading={exportWorkFlowLoading}
            disabled={!name || exportWorkFlowLoading}
          >
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
