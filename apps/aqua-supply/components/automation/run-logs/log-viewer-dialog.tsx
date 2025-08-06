import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LogsRenderer } from "@/components/ui/logs-renderer/logs-renderer";
import { Header } from "@/components/ui/header";
import { Button } from "@/components/ui/button";
import CollapseSvg from "../../../public/images/collapseSvg";

interface LogViewerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  logs: Array<{ text: string; isError: boolean }>;
}

export function LogViewerDialog({
  isOpen,
  onClose,
  logs,
}: LogViewerDialogProps) {
  const headerContent = (
    <Header
      end={
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="hover:bg-background-hover bg-background-first text-text"
        >
          <CollapseSvg className="h-3 w-3 text-text" />
        </Button>
      }
      className="px-4 py-3 bg-logsBackground border-none text-text"
    />
  );
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="m-0 max-w-[calc(100vw-40px)] h-[calc(100vh-40px)] p-0 bg-logsBackground border-none text-text">
        <LogsRenderer logs={logs} header={headerContent} />
      </DialogContent>
    </Dialog>
  );
}
