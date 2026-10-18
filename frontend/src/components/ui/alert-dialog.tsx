import * as React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './button';

interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export const AlertDialog: React.FC<AlertDialogProps> = ({ open, onOpenChange, children }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-150"
        onClick={() => onOpenChange(false)}
      />
      {/* Content wrapper */}
      <div className="relative z-50 w-full max-w-md animate-in zoom-in-95 duration-150">
        {children}
      </div>
    </div>
  );
};

export const AlertDialogContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'relative w-full rounded-[28px] bg-surface dark:bg-surface-dark p-6 border border-zinc-200 dark:border-zinc-800 shadow-tinted-xl space-y-4',
      className
    )}
    {...props}
  >
    {children}
  </div>
));
AlertDialogContent.displayName = 'AlertDialogContent';

export const AlertDialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 text-left', className)} {...props} />
);
AlertDialogHeader.displayName = 'AlertDialogHeader';

export const AlertDialogTitle = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) => (
  <h2
    className={cn('text-base font-bold text-zinc-900 dark:text-zinc-100', className)}
    {...props}
  />
);
AlertDialogTitle.displayName = 'AlertDialogTitle';

export const AlertDialogDescription = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) => (
  <p
    className={cn('text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed', className)}
    {...props}
  />
);
AlertDialogDescription.displayName = 'AlertDialogDescription';

export const AlertDialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800', className)}
    {...props}
  />
);
AlertDialogFooter.displayName = 'AlertDialogFooter';

export const AlertDialogAction = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof Button>
>(({ className, variant = 'destructive', ...props }, ref) => (
  <Button ref={ref} variant={variant} size="sm" className={cn('rounded-[12px]', className)} {...props} />
));
AlertDialogAction.displayName = 'AlertDialogAction';

export const AlertDialogCancel = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<typeof Button>
>(({ className, variant = 'secondary', ...props }, ref) => (
  <Button ref={ref} variant={variant} size="sm" className={cn('rounded-[12px]', className)} {...props} />
));
AlertDialogCancel.displayName = 'AlertDialogCancel';
