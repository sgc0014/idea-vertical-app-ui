import { cn } from '@/lib/utils';
import { NODE_TYPES } from '@/utilities/automation_constants';
import { humaniseSnakeCase } from '@/utilities/string';
import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

interface NodeDescriptionProps {
  description?: string;
  descriptionId?: string;
  compiledConfig?: any;
  setHasDescription?: (hasDescription: boolean) => void;
  nodeHeight?: number;
}

export function NodeDescription({
  description,
  descriptionId,
  compiledConfig,
  setHasDescription,
  nodeHeight,
}: NodeDescriptionProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);

  const getDescription = () => {
    if (descriptionId && compiledConfig) {
      if (compiledConfig.component_type?.toLowerCase()?.includes(NODE_TYPES.PROMPT)) {
        const parameterizedBrackets = compiledConfig?.predefined_properties?.find(
          (prop: any) => prop.id === 'parameterized_brackets'
        );

        return parameterizedBrackets?.[descriptionId?.toLowerCase()] || description;
      } else {
        return (
          compiledConfig?.predefined_properties?.find((prop: any) => prop.id === descriptionId)
            ?.value || description
        );
      }
    }
    return description;
  };

  const descriptionText = getDescription();

  useEffect(() => {
    if (setHasDescription) {
      setHasDescription(!!descriptionText);
    }
  }, [descriptionText, setHasDescription]);

  if (!descriptionText) return null;

  const handleWheel = (e: React.WheelEvent) => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const isScrollable = container.scrollHeight > container.clientHeight;
    const isAtTop = container.scrollTop === 0;
    const isAtBottom = container.scrollTop + container.clientHeight === container.scrollHeight;

    // Only prevent default if we're actually scrolling the content
    if (isScrollable && !(isAtTop && e.deltaY < 0) && !(isAtBottom && e.deltaY > 0)) {
      e.preventDefault();
      e.stopPropagation();
      container.scrollTop += e.deltaY;
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        ' gap-[10px] mb-2 rounded-[4px] px-2 bg-gray-200/90 dark:bg-background-hover  mx-3 items-center min-h-[28px] max-h-16',
        'overflow-y-auto',
        '[&::-webkit-scrollbar]:w-2',
        '[&::-webkit-scrollbar-thumb]:rounded-lg',
        '[&::-webkit-scrollbar-thumb]:bg-gray-400/50',
        '[&::-webkit-scrollbar-track]:bg-transparent',
        'hover:[&::-webkit-scrollbar-thumb]:bg-gray-300'
      )}
      style={{ minHeight: `${nodeHeight}px` }}
      onWheelCapture={handleWheel}
    >
      <p
        className={`text-sm ${
          theme === 'dark' ? 'text-gray-500' : 'text-text'
        } py-1 pr-1 items-center`}
      >
        {descriptionText ? humaniseSnakeCase(descriptionText) : ''}
      </p>
    </div>
  );
}
