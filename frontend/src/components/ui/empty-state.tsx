import * as React from 'react';
import { cn } from '../../lib/utils';
import { Inbox } from 'lucide-react';
import { Button } from './button';

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[20px] border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center animate-in fade-in-50',
        className
      )}
      {...props}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-zinc-100 dark:bg-zinc-800 text-zinc-400 mb-3.5 shadow-tinted-sm">
        {icon || <Inbox className="h-6 w-6" />}
      </div>
      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 mb-1">{title}</h4>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mb-4 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction} className="rounded-[10px] text-xs">
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
