import * as React from 'react';
import { cn } from '../../lib/utils';

export interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  maxHeight?: string | number;
}

export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(
  ({ className, maxHeight = '300px', children, style, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('relative overflow-y-auto overflow-x-hidden pr-1.5', className)}
        style={{ maxHeight, ...style }}
        {...props}
      >
        {children}
      </div>
    );
  }
);
ScrollArea.displayName = 'ScrollArea';
