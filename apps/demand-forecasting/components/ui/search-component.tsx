import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface Props {
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  iconClassName?: string;
  value: string;
  onChange: (value: string) => void;
}

const SearchComponent = ({
  className,
  inputClassName,
  iconClassName,
  placeholder,
  onChange,
  value = '',
}: Props) => {
  return (
    <div className={cn('relative', className)}>
      <Search className={cn('absolute top-1/2 -translate-y-1/2 left-2 text-text', iconClassName)} />
      <Input
        type="text"
        placeholder={placeholder}
        className={cn(
          'px-9 rounded-full bg-transparent placeholder:text-sm hover:border-primary-lighter',
          inputClassName
        )}
        value={value}
        onChange={e => onChange(e.target.value)}
      />
      {value && (
        <X
          className={cn(
            'absolute top-1/2 -translate-y-1/2 right-2 cursor-pointer h-6 w-6 text-text',
            iconClassName
          )}
          onClick={() => onChange('')}
        />
      )}
    </div>
  );
};

export default SearchComponent;
