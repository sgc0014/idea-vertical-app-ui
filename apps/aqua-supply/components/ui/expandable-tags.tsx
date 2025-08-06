import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface TagItem {
  id?: string;
  label: string;
  imageUrl?: string;
}

interface ExpandableTagsProps {
  tags: (string | TagItem)[];
  maxDisplayTags?: number;
  onAddClick?: () => void;
  addButtonText?: string;
  className?: string;
  showAvatars?: boolean;
}

export function ExpandableTags({
  tags = [],
  maxDisplayTags = 2,
  onAddClick,
  addButtonText,
  className,
  showAvatars = false,
}: ExpandableTagsProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const normalizedTags = tags.map(tag => (typeof tag === 'string' ? { label: tag } : tag));

  if (!tags.length && onAddClick) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={onAddClick}
        className="h-7 text-xs text-text hover:text-gray-500"
      >
        + Add {addButtonText || 'Items'}
      </Button>
    );
  }

  if (!tags.length) {
    return <span className="text-muted-foreground text-sm">None</span>;
  }

  const displayTags = isExpanded ? normalizedTags : normalizedTags.slice(0, maxDisplayTags);
  const remainingCount = normalizedTags.length - maxDisplayTags;

  return (
    <div className={cn('space-y-2 max-w-[250px]', className)}>
      <div
        className={cn('flex flex-wrap gap-1 w-full', isExpanded && 'max-h-[120px] overflow-y-auto')}
      >
        {displayTags.map(tag => (
          <Badge
            key={tag.id || tag.label}
            variant="secondary"
            className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-sm truncate max-w-full inline-flex items-center gap-1 pl-0.5 pr-2"
          >
            {showAvatars && (
              <Avatar className="h-5 w-5">
                <AvatarImage src={tag.imageUrl} alt={tag.label} />
                <AvatarFallback className="text-[10px]">
                  {tag.label.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            )}
            <span>{tag.label}</span>
          </Badge>
        ))}
        {!isExpanded && remainingCount > 0 && (
          <Badge
            variant="secondary"
            className="text-xs bg-primary/10 hover:bg-primary/20 text-primary rounded-sm cursor-pointer truncate"
            onClick={() => setIsExpanded(true)}
          >
            +{remainingCount} more
          </Badge>
        )}
      </div>
      {isExpanded && normalizedTags.length > maxDisplayTags && (
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-xs text-muted-foreground hover:text-gray-500 w-full"
          onClick={() => setIsExpanded(false)}
        >
          Show less
          <ChevronUp className="h-3 w-3 ml-1" />
        </Button>
      )}
    </div>
  );
}
