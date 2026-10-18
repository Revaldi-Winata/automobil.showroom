import * as React from 'react';
import { cn } from '../../lib/utils';

export interface HoverCardProps {
  children: React.ReactNode;
  content: React.ReactNode;
  className?: string;
}

export const HoverCard: React.FC<HoverCardProps> = ({ children, content, className }) => {
  const [open, setOpen] = React.useState(false);
  const timeoutRef = React.useRef<number | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setOpen(true), 150);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => setOpen(false), 200);
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {open && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-64 rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-surface dark:bg-surface-dark p-4 shadow-tinted-xl animate-in fade-in-50 zoom-in-95',
            className
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
};
