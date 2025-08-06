import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface UnsavedChangesDialogProps {
  open: boolean;
  onDiscard: () => void;
  onStay: () => void;
}

export function UnsavedChangesDialog({ open, onDiscard, onStay }: UnsavedChangesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onStay}>
      <DialogContent
        size="sm"
        hasClose={false}
        className="flex flex-col justify-center items-center"
      >
        <DialogHeader className="flex flex-col justify-center items-center">
          <DialogTitle className="text-text">Unsaved Changes</DialogTitle>
          <DialogDescription className="text-center px-4">
            You have unsaved changes. Do you want to leave without saving them?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex justify-center gap-4 flex-row-reverse py-0 pt-1">
          <button
            onClick={onDiscard}
            className="text-sm bg-gray-100 text-text rounded px-4 py-2 hover:bg-gray-200"
            type="button"
          >
            Discard Changes
          </button>
          <button
            onClick={onStay}
            className="text-sm bg-primary text-white rounded px-4 py-2 hover:bg-primary/90"
            type="button"
          >
            Stay on Page
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
