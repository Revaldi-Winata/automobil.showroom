import * as React from 'react';
import { cn } from '../../lib/utils';

export interface BadgeIndicatorProps extends React.HTMLAttributes<HTMLDivElement> {
  status?: 'active' | 'warning' | 'critical' | 'neutral';
  pulse?: boolean;
}

export const BadgeIndicator: React.FC<BadgeIndicatorProps> = ({
  status = 'active',
  pulse = true,
  children,
  className,
  ...props
}) => {
  const statusStyles = {
    active: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/20 bg-emerald-500/10',
    warning: 'text-amber-600 dark:text-amber-400 border-amber-500/20 bg-amber-500/10',
    critical: 'text-rose-600 dark:text-rose-400 border-rose-500/20 bg-rose-500/10',
    neutral: 'text-zinc-600 dark:text-zinc-400 border-zinc-500/20 bg-zinc-500/10',
  };

  const dotColors = {
    active: 'bg-emerald-500',
    warning: 'bg-amber-500',
    critical: 'bg-rose-500',
    neutral: 'bg-zinc-400',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-tight shadow-xs',
        statusStyles[status],
        className
      )}
      {...props}
    >
      <span className="relative flex h-2 w-2">
        {pulse && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75',
              dotColors[status]
            )}
          />
        )}
        <span
          className={cn('relative inline-flex h-2 w-2 rounded-full', dotColors[status])}
        />
      </span>
      {children}
    </div>
  );
};
