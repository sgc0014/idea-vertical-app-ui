import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { Tooltip } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import React from 'react';
import { columnNamePreferenceList } from '@/contexts/knowledge-base-context';
import { ColumnNamePreferenceType } from '@/hooks/data-fetching/useKnowledgebase';

interface ColumnNamePreferenceSelectorProps {
  value: string;
  onValueChange: (value: ColumnNamePreferenceType) => void;
  className?: string;
}

const tooltipMessage = (
  <div className="p-1">
    <p>
      <span className="font-bold">Column Name</span> uses the original
      <br /> name.
    </p>
    <p>
      <span className="font-bold">Alias Name</span> uses your custom name.
    </p>
  </div>
);

export const ColumnNamePreferenceSelector: React.FC<ColumnNamePreferenceSelectorProps> = ({
  value,
  onValueChange,
  className,
}) => (
  <div className={cn('mb-2 space-y-2', className)}>
    <Label className="flex items-center gap-1">
      Column Name Preference<span className="text-red-500">*</span>
      <Tooltip message={tooltipMessage}>
        <Info className="size-4 text-gray-500" />
      </Tooltip>
    </Label>
    <Select onValueChange={onValueChange} value={value}>
      <SelectTrigger className={cn('w-full text-gray-400', value && 'text-text')}>
        <SelectValue placeholder="Select column name preference" />
      </SelectTrigger>
      <SelectContent>
        {columnNamePreferenceList.map((option, i) => (
          <SelectItem key={i} value={option?.value || ''}>
            {option?.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

export default ColumnNamePreferenceSelector;
