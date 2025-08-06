import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface LogsRendererProps {
  logs: Array<{ text: string; isError: boolean }>;
  header?: React.ReactNode;
  floatingContent?: React.ReactNode;
  className?: string;
  logsClassName?: string;
  autoScroll?: boolean;
}

export function LogsRenderer({
  logs,
  header,
  floatingContent,
  className,
  logsClassName,
  autoScroll = true,
}: LogsRendererProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);

  useEffect(() => {
    if (!autoScroll || !scrollRef.current || !isAtBottom || isUserScrolling) return;

    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [logs, autoScroll, isAtBottom, isUserScrolling]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 1;

    setIsAtBottom(isBottom);
    setIsUserScrolling(!isBottom);
  };

  return (
    <div className={cn('flex flex-col h-full relative', className)}>
      {header}
      {floatingContent && <div className=" fixed top-2 right-2 z-10">{floatingContent}</div>}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={cn(
          'flex-1 overflow-auto p-4 bg-logsBackground relative',
          'font-mono text-sm text-gray-300 dark:text-white',
          '[&::-webkit-scrollbar]:w-2',
          '[&::-webkit-scrollbar-thumb]:rounded-lg',
          '[&::-webkit-scrollbar-thumb]:bg-gray-600',
          '[&::-webkit-scrollbar-track]:bg-transparent'
        )}
      >
        <pre className={cn('whitespace-pre-wrap', logsClassName)}>
          {logs.map((log, index) => (
            <div key={index} className={cn('py-1 flex', log.isError && 'text-red-500')}>
              <span className="text-gray-500 w-8 flex-shrink-0 text-right pr-2">{index + 1}</span>
              <span>{log.text}</span>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}
