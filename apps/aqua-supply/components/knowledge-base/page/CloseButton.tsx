import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

interface CloseButtonProps {
  onClose: () => void;
}

const CloseButton = ({ onClose }: CloseButtonProps) => {
  return (
    <div className="relative mx-auto flex justify-center items-center max-w-6xl !mt-0">
      <div className="absolute right-0 top-4 z-20 px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="h-8 w-8 rounded-full border-none hover:border-none"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default CloseButton;
