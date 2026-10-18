import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  maxWidth?: string;
}

export const Sheet: React.FC<SheetProps> = ({ open, onOpenChange, children, maxWidth }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={() => onOpenChange(false)}
      />
      <div className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10">
        <div className={cn("w-screen animate-in slide-in-from-right duration-300", maxWidth || "max-w-md")}>
          {children}
        </div>
      </div>
    </div>
  );
};

export const SheetContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { onClose?: () => void }
>(({ className, children, onClose, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'relative h-full flex flex-col justify-between bg-surface dark:bg-surface-dark border-l border-zinc-200 dark:border-zinc-800 p-6 shadow-tinted-xl',
      className
    )}
    {...props}
  >
    {onClose && (
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-[10px] p-1.5 text-zinc-500 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 transition"
      >
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </button>
    )}
    {children}
  </div>
));
SheetContent.displayName = 'SheetContent';

export const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 text-left pb-4 border-b border-zinc-200 dark:border-zinc-800', className)} {...props} />
);
SheetHeader.displayName = 'SheetHeader';

export const SheetTitle = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className={cn('text-base font-bold text-zinc-900 dark:text-white', className)} {...props} />
);
SheetTitle.displayName = 'SheetTitle';

export const SheetDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-xs text-zinc-500 dark:text-zinc-400', className)} {...props} />
);
SheetDescription.displayName = 'SheetDescription';

export const SheetFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center justify-end gap-2.5 pt-4 border-t border-zinc-200 dark:border-zinc-800', className)} {...props} />
);
SheetFooter.displayName = 'SheetFooter';
