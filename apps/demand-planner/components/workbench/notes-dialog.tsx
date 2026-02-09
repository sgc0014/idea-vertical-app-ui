import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Check } from "lucide-react";

interface NotesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  week: string;
  currentNote: string;
  onSave: (note: string) => void;
  isFutureData:boolean
  isPublished:boolean
}

export default function NotesDialog({
  open,
  onOpenChange,
  week,
  currentNote,
  onSave,
  isFutureData,
  isPublished
}: NotesDialogProps) {
  const [note, setNote] = useState(currentNote);

  useEffect(() => {
    if (open) {
      setNote(currentNote === "-" ? "" : currentNote);
    }
  }, [open, currentNote]);

  const handleSave = () => {
    onSave(note.trim() || "-");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-gray-500" />
            <DialogTitle>{isFutureData && !isPublished ? 'Edit Notes' : 'View Notes'} - {week}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Notes
            </label>
            <Textarea
              placeholder={isFutureData && !isPublished ? 'Enter notes for this week...' : 'Notes for this week...'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-[120px] resize-none"
              maxLength={500}
              disabled={!isFutureData || isPublished}
            />
            <div className="text-xs text-gray-500 dark:text-gray-400 text-right">
              {note.length}/500 characters
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline"  onClick={() => onOpenChange(false)}>
            {isFutureData && !isPublished ? 'Cancel': "Close"}
          </Button>
          <Button
          disabled={!isFutureData || isPublished}
            onClick={handleSave}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Check className="h-4 w-4 " />
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
