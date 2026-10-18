import * as React from 'react';
import { cn } from '../../lib/utils';
import { Check } from 'lucide-react';

export interface TimelineStep {
  id: string;
  title: string;
  description?: string;
  status: 'completed' | 'current' | 'pending';
  timestamp?: string;
}

export interface TimelineProps {
  steps: TimelineStep[];
  className?: string;
}

export const Timeline: React.FC<TimelineProps> = ({ steps, className }) => {
  return (
    <div className={cn('space-y-4', className)}>
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <div key={step.id} className="relative flex items-start gap-3">
            {/* Vertical connector line */}
            {!isLast && (
              <div
                className={cn(
                  'absolute left-3.5 top-7 bottom-0 w-0.5 -ml-px',
                  step.status === 'completed'
                    ? 'bg-emerald-500'
                    : 'bg-zinc-200 dark:bg-zinc-800'
                )}
              />
            )}

            {/* Step icon / node */}
            <div
              className={cn(
                'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold shadow-tinted-sm transition-colors',
                step.status === 'completed' &&
                  'bg-emerald-500 border-emerald-600 text-white',
                step.status === 'current' &&
                  'bg-zinc-950 dark:bg-white border-zinc-950 dark:border-white text-white dark:text-zinc-950 ring-4 ring-zinc-500/20',
                step.status === 'pending' &&
                  'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-400'
              )}
            >
              {step.status === 'completed' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <span>{idx + 1}</span>
              )}
            </div>

            {/* Step Content */}
            <div className="min-w-0 flex-1 pb-4">
              <div className="flex items-center justify-between gap-2">
                <p
                  className={cn(
                    'text-xs font-semibold',
                    step.status === 'current'
                      ? 'text-zinc-950 dark:text-white font-bold'
                      : 'text-zinc-700 dark:text-zinc-300'
                  )}
                >
                  {step.title}
                </p>
                {step.timestamp && (
                  <span className="text-[10px] font-mono text-zinc-400">
                    {step.timestamp}
                  </span>
                )}
              </div>
              {step.description && (
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                  {step.description}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
