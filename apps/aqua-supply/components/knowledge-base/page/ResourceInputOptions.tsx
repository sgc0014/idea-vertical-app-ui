import { Button } from "@/components/ui/button";
import { File, FileText, Link, Play } from "lucide-react";
import React from "react";

interface ResourceInputOptionsProps {
  onDriveClick?: () => void;
  onYoutubeClick?: () => void;
  onLinkClick?: () => void;
  onTextClick?: () => void;
  disabled?: boolean;
}

export const ResourceInputOptions: React.FC<ResourceInputOptionsProps> = ({ onDriveClick, onYoutubeClick, onLinkClick, onTextClick, disabled }) => {
  return (
    <div className="flex flex-wrap w-full gap-2">
      {onDriveClick && (
        <Button variant="outline" className="flex-1 text-sm bg-gray-100 hover:bg-gray-200 text-text" onClick={onDriveClick} disabled={disabled}>
          <File className="h-4 w-4 mr-2" />
          Add Google Drive, Box, Dropbox, One Drive
        </Button>
      )}
      {onYoutubeClick && (
        <Button variant="outline" className="flex-1 text-sm bg-gray-100 hover:bg-gray-200 text-text" onClick={onYoutubeClick} disabled={disabled}>
          <Play className="h-4 w-4 mr-2" />
          Add Youtube
        </Button>
      )}
      {onLinkClick && (
        <Button variant="outline" className="flex-1 text-sm bg-gray-100 hover:bg-gray-200 text-text" onClick={onLinkClick} disabled={disabled}>
          <Link className="h-4 w-4 mr-2" />
          Add Link
        </Button>
      )}
      {onTextClick && (
        <Button variant="outline" className="text-sm bg-gray-100 hover:bg-gray-200 text-text" onClick={onTextClick} disabled={disabled}>
          <FileText className="h-4 w-4 mr-2" />
          Add Markdown/Text
        </Button>
      )}
    </div>
  );
};
