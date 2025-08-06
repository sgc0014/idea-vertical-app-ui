import { Textarea } from "@/components/ui/textarea";
import * as React from "react";
import GenerateStarsSvg from "../../../public/images/generateStarsSvg";
import UndoSvg from "../../../public/images/undoSvg";
import Loader from "./loader";
import { Button } from "./button";
import { Tooltip } from "./tooltip";

export interface TextareaWithGenerateProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  onGenerateClick?: () => void;
  onCancelClick?: () => void;
  isGenerating?: boolean;
  previousValue?: string;
  handleUndo?: () => void;
}

const TextareaWithGenerate = React.forwardRef<HTMLTextAreaElement, TextareaWithGenerateProps>(
  ({ className, onGenerateClick, onCancelClick, isGenerating, previousValue, handleUndo, ...props }) => {
    return (
      <div className="relative">
        <Textarea {...props} className={className} />
        <div className="absolute bottom-2 right-2">
          {isGenerating ? (
            <Button
              variant="secondary"
              className="hover:bg-accent hover:text-accent-foreground"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onCancelClick?.();
              }}
            >
              <Loader size={16} />
              Cancel
            </Button>
          ) : (
            <Tooltip message={previousValue ? <p>Undo</p> : <p>AI Improve</p>}>
              <Button
                size="icon"
                variant="icon_rounded"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (previousValue) {
                    handleUndo?.();
                  } else {
                    onGenerateClick?.();
                  }
                }}
              >
                {previousValue ? <UndoSvg /> : <GenerateStarsSvg />}
              </Button>
            </Tooltip>
          )}
        </div>
      </div>
    );
  }
);

TextareaWithGenerate.displayName = "TextareaWithGenerate";

export { TextareaWithGenerate };
