import * as React from 'react';

import { cn } from '@/lib/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-text ring-offset-background ' +
            'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-gray-400 ' +
            'focus-visible:outline-none focus-visible:border-primary focus-visible:border-[1.5px] ' +
            'disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
          'placeholder:[text-indent:1.5px] [&::-webkit-input-placeholder]:text-indent[1.5px] [&::-moz-placeholder]:text-indent[1.5px] ',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };

