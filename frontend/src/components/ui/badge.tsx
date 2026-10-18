import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-[8px] border px-2.5 py-0.5 text-[11px] font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-950 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-sm hover:opacity-90',
        secondary:
          'border-transparent bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-zinc-700',
        destructive:
          'bg-[#be123c] text-white border-[#9f1239] dark:bg-[rgba(136,19,55,0.85)] dark:text-[#fecdd3] dark:border-[rgba(244,63,94,0.4)] shadow-xs',
        danger:
          'bg-[#be123c] text-white border-[#9f1239] dark:bg-[rgba(136,19,55,0.85)] dark:text-[#fecdd3] dark:border-[rgba(244,63,94,0.4)] shadow-xs',
        positive:
          'bg-[#047857] text-white border-[#065f46] dark:bg-[rgba(6,78,59,0.85)] dark:text-[#6ee7b7] dark:border-[rgba(16,185,129,0.4)] shadow-xs',
        success:
          'bg-[#047857] text-white border-[#065f46] dark:bg-[rgba(6,78,59,0.85)] dark:text-[#6ee7b7] dark:border-[rgba(16,185,129,0.4)] shadow-xs',
        warning:
          'bg-[#f59e0b] text-[#141517] border-[#d97706] dark:bg-[rgba(120,53,15,0.85)] dark:text-[#fde68a] dark:border-[rgba(245,158,11,0.4)] shadow-xs',
        outline:
          'text-zinc-950 dark:text-zinc-50 border-zinc-200 dark:border-zinc-800',
        none: '',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  // If variant is not explicitly provided, detect if psych-badge classes were passed
  let resolvedVariant = variant;
  if (!resolvedVariant && className) {
    if (className.includes('psych-badge-positive')) {
      resolvedVariant = 'positive';
    } else if (className.includes('psych-badge-warning')) {
      resolvedVariant = 'warning';
    } else if (className.includes('psych-badge-danger')) {
      resolvedVariant = 'destructive';
    }
  }

  return (
    <div className={cn(badgeVariants({ variant: resolvedVariant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };

