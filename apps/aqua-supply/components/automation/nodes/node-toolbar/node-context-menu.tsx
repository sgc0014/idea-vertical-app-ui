import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import OpenSvg from '../../../../public/images/openSvg';
import PencilSvg from '../../../../public/images/pencilSvg';
import DuplicateSvg from '../../../../public/images/duplicateSvg';
import { NODE_FAMILIES } from '@/utilities/constants';
import { NODE_TYPES } from '@/utilities/automation_constants';

interface NodeContextMenuProps {
  componentType?: string;
  isOpen: boolean;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  selectedOption?: string;
  componentFamily?: string;
}

export function NodeContextMenu({
  componentType,
  componentFamily,
  isOpen,
  onOpen,
  onRename,
  onDuplicate,
  selectedOption,
}: NodeContextMenuProps) {
  if (!isOpen) return null;

  const isIterateNode = componentType?.toLowerCase()?.includes(NODE_TYPES.ITERATE);

  return (
    <div className="bg-automation-action-bg rounded-md shadow-sm border border-border w-[202px] z-50">
      {!isIterateNode && (
        <Button
          variant="ghost"
          className={cn(
            'w-full flex items-center gap-2 justify-start px-3 py-1.5 text-sm font-normal',
            selectedOption === 'open' && 'bg-primary-light/20'
          )}
          onClick={onOpen}
        >
          <OpenSvg className="h-4 w-4" />
          Open
        </Button>
      )}
      <Button
        variant="ghost"
        className={cn(
          'w-full flex items-center gap-2 justify-start px-3 py-1.5 text-sm font-normal',
          selectedOption === 'rename' && 'bg-primary-light/20'
        )}
        onClick={onRename}
      >
        <PencilSvg className="h-4 w-4" />
        Rename
      </Button>
      {componentFamily !== NODE_FAMILIES.TRIGGER && (
        <Button
          variant="ghost"
          className={cn(
            'w-full flex items-center gap-2 justify-start px-3 py-1.5 text-sm font-normal',
            selectedOption === 'duplicate' && 'bg-primary-light/20'
          )}
          onClick={onDuplicate}
        >
          <DuplicateSvg className="h-4 w-4" />
          Duplicate
        </Button>
      )}
    </div>
  );
}
