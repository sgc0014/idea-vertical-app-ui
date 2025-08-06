import * as React from 'react';
import { X, Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { createPortal } from 'react-dom';

export interface MultiTextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string[];
  onValueChange: (values: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  maxSuggestions?: number;
  createOption?: {
    label: string;
    onCreate: (value: string) => void;
    showOnlyForNewValues?: boolean;
  };
  className?: string;
  inputClassName?: string;
  suggestionsClassName?: string;
  maxHeight?: string;
}

export const MultiTextInput = React.forwardRef<HTMLInputElement, MultiTextInputProps>(
  ({
    value,
    onValueChange,
    placeholder = 'Type here...',
    suggestions = [],
    maxSuggestions = 10,
    createOption,
    className,
    inputClassName,
    suggestionsClassName,
    maxHeight = 'max-h-24',
    ...props
  }) => {
    const [inputValue, setInputValue] = React.useState('');
    const [isFocused, setIsFocused] = React.useState(false);
    const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
    const [dropdownPosition, setDropdownPosition] = React.useState({ top: 0, left: 0, width: 0 });
    const inputRef = React.useRef<HTMLInputElement>(null);
    const suggestionsRef = React.useRef<HTMLDivElement>(null);
    const containerRef = React.useRef<HTMLDivElement>(null);

    // Filter suggestions based on input value
    const filteredSuggestions = React.useMemo(() => {
      if (!inputValue.trim()) {
        return suggestions.slice(0, maxSuggestions);
      }

      const filtered = suggestions.filter(
        suggestion =>
          suggestion.toLowerCase().includes(inputValue.toLowerCase()) && !value.includes(suggestion)
      );

      // Add create option if enabled and input value is not empty
      const result = [...filtered];
      if (createOption && inputValue.trim() && !suggestions.includes(inputValue.trim())) {
        if (!createOption.showOnlyForNewValues || !filtered.length) {
          result.unshift(inputValue.trim());
        }
      }

      return result.slice(0, maxSuggestions);
    }, [inputValue, suggestions, value, maxSuggestions, createOption]);

    // Update dropdown position when suggestions change
    React.useEffect(() => {
      if (isFocused && filteredSuggestions.length > 0) {
        updateDropdownPosition();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filteredSuggestions.length, isFocused]);

    // Handle window resize to update dropdown position
    React.useEffect(() => {
      const handleResize = () => {
        if (isFocused && filteredSuggestions.length > 0) {
          updateDropdownPosition();
        }
      };

      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isFocused, filteredSuggestions.length]);

    // Handle click outside to close dropdown
    React.useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target as Node) &&
          suggestionsRef.current &&
          !suggestionsRef.current.contains(event.target as Node)
        ) {
          setIsFocused(false);
          setHighlightedIndex(-1);
        }
      };

      if (isFocused) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
          document.removeEventListener('mousedown', handleClickOutside);
        };
      }
    }, [isFocused]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(e.target.value);
      setHighlightedIndex(-1);
    };

    const updateDropdownPosition = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const dropdownHeight = Math.min(filteredSuggestions.length * 40, 192); // 40px per item, max 192px

        // Check if there's enough space below the input
        const spaceBelow = viewportHeight - rect.bottom;
        const shouldShowAbove = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

        // Check if dropdown would be cut off horizontally
        const spaceRight = viewportWidth - rect.left;
        const adjustedLeft =
          spaceRight < rect.width ? Math.max(0, viewportWidth - rect.width - 8) : rect.left;

        // Use getBoundingClientRect() which gives us position relative to viewport
        // This is more reliable when the input is inside a dialog or other positioned container
        const newPosition = {
          top: shouldShowAbove ? rect.top - dropdownHeight - 4 : rect.bottom + 4,
          left: adjustedLeft,
          width: rect.width,
        };

        // Fallback: if the position seems invalid, use a safe default
        if (
          newPosition.top < 0 ||
          newPosition.top > viewportHeight ||
          newPosition.left < 0 ||
          newPosition.left > viewportWidth
        ) {
          newPosition.top = Math.max(
            0,
            Math.min(rect.bottom + 4, viewportHeight - dropdownHeight - 8)
          );
          newPosition.left = Math.max(0, Math.min(rect.left, viewportWidth - rect.width - 8));
        }

        setDropdownPosition(newPosition);
      }
    };

    const handleInputFocus = () => {
      setIsFocused(true);
      // Update position after a small delay to ensure the input is rendered
      setTimeout(updateDropdownPosition, 0);
    };

    const handleInputBlur = () => {
      // Delay hiding suggestions to allow for clicks
      setTimeout(() => {
        setIsFocused(false);
        setHighlightedIndex(-1);
      }, 150);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredSuggestions[highlightedIndex]) {
          handleSelectSuggestion(filteredSuggestions[highlightedIndex]);
        } else if (inputValue.trim()) {
          handleAddValue(inputValue.trim());
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex(prev => (prev < filteredSuggestions.length - 1 ? prev + 1 : prev));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : -1));
      } else if (e.key === 'Escape') {
        setIsFocused(false);
        setHighlightedIndex(-1);
        inputRef.current?.blur();
      }
    };

    const handleAddValue = (newValue: string) => {
      if (newValue.trim() && !value.includes(newValue.trim())) {
        onValueChange([...value, newValue.trim()]);
        setInputValue('');
        setHighlightedIndex(-1);
      }
    };

    const handleRemoveValue = (valueToRemove: string) => {
      onValueChange(value.filter(v => v !== valueToRemove));
    };

    const handleSelectSuggestion = (suggestion: string) => {
      if (suggestion === inputValue.trim() && createOption) {
        // This is a new value being created
        createOption.onCreate(suggestion);
        handleAddValue(suggestion);
      } else {
        // This is an existing suggestion
        handleAddValue(suggestion);
      }
    };

    const handleSuggestionClick = (suggestion: string, index: number) => {
      setHighlightedIndex(index);
      handleSelectSuggestion(suggestion);
    };

    const handleSuggestionMouseEnter = (index: number) => {
      setHighlightedIndex(index);
    };

    return (
      <div ref={containerRef} className={cn('relative', className)}>
        {/* Input field with tags */}
        <div
          className={cn(
            'flex flex-wrap items-start gap-1 min-h-[2.5rem] px-3 py-2 text-sm border border-gray-300 rounded-md',
            'bg-background-second text-text',
            'focus-within:outline-none focus-within:border-primary focus-within:border-[1.5px]',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            // Add max height and scrolling
            maxHeight,
            'overflow-y-auto',
            inputClassName
          )}
        >
          {/* Tags display */}
          {value.map((tag, index) => (
            <Badge
              key={`${tag}-${index}`}
              variant="secondary"
              className="mr-1 mb-1 font-normal bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-sm"
              onClick={e => {
                e.stopPropagation();
                handleRemoveValue(tag);
              }}
            >
              {tag}
              <button
                className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    handleRemoveValue(tag);
                  }
                }}
                onMouseDown={e => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={e => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleRemoveValue(tag);
                }}
              >
                <X className="h-3 w-3 text-gray-500 hover:text-gray-700" />
              </button>
            </Badge>
          ))}

          {/* Input field */}
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
            placeholder={value.length === 0 ? placeholder : ''}
            className={cn(
              'flex-1 min-w-0 bg-transparent border-none outline-none',
              'placeholder-muted-foreground',
              'disabled:opacity-50 disabled:cursor-not-allowed'
            )}
            {...props}
          />
        </div>

        {/* Suggestions dropdown */}
        {isFocused &&
          filteredSuggestions.length > 0 &&
          typeof window !== 'undefined' &&
          createPortal(
            <div
              ref={suggestionsRef}
              className={cn(
                'fixed bg-background border border-input rounded-md shadow-lg',
                'max-h-48 overflow-y-auto',
                // Use a very high z-index to ensure it appears above dialogs
                'z-[99999]',
                // Ensure pointer events work
                'pointer-events-auto',
                suggestionsClassName
              )}
              style={{
                top: dropdownPosition.top,
                left: dropdownPosition.left,
                width: dropdownPosition.width,
                // Ensure the dropdown is positioned correctly relative to the viewport
                position: 'fixed' as const,
                // Ensure pointer events work
                pointerEvents: 'auto',
              }}
              onClick={e => {
                e.stopPropagation();
              }}
            >
              {filteredSuggestions.map((suggestion, index) => {
                const isNewValue = suggestion === inputValue.trim() && createOption;
                const isHighlighted = index === highlightedIndex;

                return (
                  <div
                    key={`${suggestion}-${index}`}
                    className={cn(
                      'px-3 py-2 text-sm cursor-pointer flex items-center gap-2',
                      isHighlighted
                        ? 'bg-accent text-accent-foreground'
                        : 'text-foreground hover:bg-accent',
                      'transition-colors duration-150',
                      // Ensure pointer events work
                      'pointer-events-auto'
                    )}
                    style={{
                      pointerEvents: 'auto',
                    }}
                    onClick={e => {
                      e.stopPropagation();
                      handleSuggestionClick(suggestion, index);
                    }}
                    onMouseEnter={() => handleSuggestionMouseEnter(index)}
                  >
                    {isNewValue ? <Plus className="h-4 w-4 text-muted-foreground" /> : null}
                    <span className={isNewValue ? 'text-muted-foreground' : ''}>
                      {isNewValue ? `"${suggestion}"` : suggestion}
                    </span>
                  </div>
                );
              })}
            </div>,
            document.body
          )}
      </div>
    );
  }
);

MultiTextInput.displayName = 'MultiTextInput';
