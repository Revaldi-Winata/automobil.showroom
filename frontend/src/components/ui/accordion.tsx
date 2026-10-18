import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

interface AccordionContextValue {
  openItems: string[];
  toggleItem: (id: string) => void;
}

const AccordionContext = React.createContext<AccordionContextValue | undefined>(undefined);

export const Accordion: React.FC<{
  type?: 'single' | 'multiple';
  defaultValue?: string | string[];
  children: React.ReactNode;
  className?: string;
}> = ({ type = 'single', defaultValue, children, className }) => {
  const [openItems, setOpenItems] = React.useState<string[]>(
    Array.isArray(defaultValue) ? defaultValue : defaultValue ? [defaultValue] : []
  );

  const toggleItem = (id: string) => {
    if (type === 'single') {
      setOpenItems((prev) => (prev.includes(id) ? [] : [id]));
    } else {
      setOpenItems((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    }
  };

  return (
    <AccordionContext.Provider value={{ openItems, toggleItem }}>
      <div className={cn('divide-y divide-zinc-200 dark:divide-zinc-800', className)}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
};

export const AccordionItem = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { value: string }
>(({ className, value, children, ...props }, ref) => (
  <div ref={ref} className={cn('py-1', className)} {...props}>
    {React.Children.map(children, (child) => {
      if (React.isValidElement(child)) {
        return React.cloneElement(child as React.ReactElement<any>, { itemValue: value });
      }
      return child;
    })}
  </div>
));
AccordionItem.displayName = 'AccordionItem';

export const AccordionTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { itemValue?: string }
>(({ className, itemValue = '', children, ...props }, ref) => {
  const context = React.useContext(AccordionContext);
  const isOpen = context?.openItems.includes(itemValue);

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => context?.toggleItem(itemValue)}
      className={cn(
        'flex w-full items-center justify-between py-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100 transition-all hover:opacity-80 text-left',
        className
      )}
      {...props}
    >
      <span>{children}</span>
      <ChevronDown
        className={cn(
          'h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200',
          isOpen && 'rotate-180'
        )}
      />
    </button>
  );
});
AccordionTrigger.displayName = 'AccordionTrigger';

export const AccordionContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { itemValue?: string }
>(({ className, itemValue = '', children, ...props }, ref) => {
  const context = React.useContext(AccordionContext);
  const isOpen = context?.openItems.includes(itemValue);

  if (!isOpen) return null;

  return (
    <div
      ref={ref}
      className={cn(
        'pb-3 pt-1 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed animate-in fade-in-50 duration-150',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});
AccordionContent.displayName = 'AccordionContent';
