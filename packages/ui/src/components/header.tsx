import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface HeaderProps {
  start?: ReactNode;
  center?: () => React.JSX.Element;
  end?: ReactNode;
  className?: string;
}

export function Header({ start, center, end, className }: HeaderProps) {
  return (
    <header
      className={cn(
        'px-6 py-2 border-b border-b-sidebar-border bg-background-first',
        'flex items-center justify-between w-full z-30',
        className
      )}
    >
      <div className="flex items-center">{start}</div>
      {center && <div className="flex items-center">{center()}</div>}
      <div className="flex items-center">{end}</div>
    </header>
  );
}
