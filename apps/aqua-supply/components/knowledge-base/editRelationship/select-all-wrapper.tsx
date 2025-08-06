import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface SelectAllWrapperProps {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
  checkboxClassName?: string;
}

export const SelectAllWrapper = ({
  id,
  checked,
  onCheckedChange,
  className,
  checkboxClassName,
}: SelectAllWrapperProps) => {
  return (
    <div className={cn('flex items-center font-medium', className)}>
      <div>
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          className={checkboxClassName}
        />
      </div>
    </div>
  );
};
