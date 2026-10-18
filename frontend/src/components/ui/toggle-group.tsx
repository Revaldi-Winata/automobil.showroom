import * as React from 'react';
import { cn } from '../../lib/utils';

interface ToggleGroupContextValue {
  value: string;
  onValueChange: (val: string) => void;
}

const ToggleGroupContext = React.createContext<ToggleGroupContextValue | undefined>(undefined);

export interface ToggleGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
  onValueChange: (val: string) => void;
}

export const ToggleGroup: React.FC<ToggleGroupProps> = ({
  value,
  onValueChange,
  children,
  className,
  ...props
}) => {
  return (
    <ToggleGroupContext.Provider value={{ value, onValueChange }}>
      <div
        className={cn(
          'inline-flex items-center gap-1 rounded-[12px] bg-zinc-100 dark:bg-zinc-800 p-1 border border-zinc-200 dark:border-zinc-700/80',
          className
        )}
        {...props}
      >
        {children}
      </div>
    </ToggleGroupContext.Provider>
  );
};

export interface ToggleGroupItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export const ToggleGroupItem = React.forwardRef<HTMLButtonElement, ToggleGroupItemProps>(
  ({ className, value, children, ...props }, ref) => {
    const context = React.useContext(ToggleGroupContext);
    if (!context) throw new Error('ToggleGroupItem must be within ToggleGroup');

    const isSelected = context.value === value;

    return (
      <button
        ref={ref}
        type="button"
        onClick={() => context.onValueChange(value)}
        className={cn(
          'inline-flex items-center justify-center rounded-[8px] px-2.5 py-1 text-xs font-semibold transition-all select-none',
          isSelected
            ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 shadow-tinted-sm'
            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);
ToggleGroupItem.displayName = 'ToggleGroupItem';
