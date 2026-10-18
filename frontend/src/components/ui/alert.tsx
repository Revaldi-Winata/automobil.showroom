import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { Info, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';

const alertVariants = cva(
  'relative w-full rounded-[16px] border p-4 text-xs [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground [&>svg~*]:pl-7 shadow-tinted-sm',
  {
    variants: {
      variant: {
        default:
          'bg-surface dark:bg-surface-dark border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100',
        info: 'bg-sky-500/10 border-sky-500/30 text-sky-900 dark:text-sky-200 [&>svg]:text-sky-500',
        success:
          'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200 [&>svg]:text-emerald-500',
        warning:
          'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200 [&>svg]:text-amber-500',
        destructive:
          'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200 [&>svg]:text-rose-500',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  icon?: React.ReactNode;
}

export const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', icon, children, ...props }, ref) => {
    const defaultIcon = () => {
      switch (variant) {
        case 'info':
          return <Info className="h-4 w-4" />;
        case 'success':
          return <CheckCircle2 className="h-4 w-4" />;
        case 'warning':
          return <AlertTriangle className="h-4 w-4" />;
        case 'destructive':
          return <AlertCircle className="h-4 w-4" />;
        default:
          return <Info className="h-4 w-4" />;
      }
    };

    return (
      <div
        ref={ref}
        role="alert"
        className={cn(alertVariants({ variant }), className)}
        {...props}
      >
        {icon !== undefined ? icon : defaultIcon()}
        {children}
      </div>
    );
  }
);
Alert.displayName = 'Alert';

export const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, children, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn('mb-1 font-bold leading-none tracking-tight text-xs', className)}
    {...props}
  >
    {children}
  </h5>
));
AlertTitle.displayName = 'AlertTitle';

export const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('text-[11px] leading-relaxed opacity-90', className)}
    {...props}
  />
));
AlertDescription.displayName = 'AlertDescription';
