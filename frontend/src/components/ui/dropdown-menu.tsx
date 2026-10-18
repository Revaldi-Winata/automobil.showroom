import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { cn } from '../../lib/utils';

interface DropdownContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const DropdownContext = React.createContext<DropdownContextValue | undefined>(undefined);

export const DropdownMenu: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);

  return (
    <DropdownContext.Provider value={{ open, setOpen, triggerRef }}>
      <div className="relative inline-block text-left">
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

export const DropdownMenuTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, onClick, ...props }, ref) => {
  const context = React.useContext(DropdownContext);
  if (!context) throw new Error('DropdownMenuTrigger must be inside DropdownMenu');

  const setTrigger = (node: HTMLButtonElement | null) => {
    (context.triggerRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref) {
      (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
    }
  };

  return (
    <button
      ref={setTrigger}
      type="button"
      onClick={(e) => {
        onClick?.(e);
        context.setOpen(!context.open);
      }}
      className={className}
      {...props}
    >
      {children}
    </button>
  );
});
DropdownMenuTrigger.displayName = 'DropdownMenuTrigger';

export const DropdownMenuContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { align?: 'left' | 'right' }
>(({ className, align = 'right', children, ...props }, ref) => {
  const context = React.useContext(DropdownContext);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [coords, setCoords] = React.useState<{ top: number; left?: number; right?: number } | null>(null);

  React.useEffect(() => {
    if (!context?.open || !context.triggerRef.current) return;

    const updatePosition = () => {
      if (!context.triggerRef.current) return;
      const rect = context.triggerRef.current.getBoundingClientRect();
      const menuHeight = 160;
      const spaceBelow = window.innerHeight - rect.bottom;
      const shouldFlip = spaceBelow < menuHeight && rect.top > menuHeight;

      const top = shouldFlip
        ? rect.top - menuHeight + window.scrollY - 6
        : rect.bottom + window.scrollY + 6;

      if (align === 'right') {
        const right = Math.max(8, window.innerWidth - rect.right - window.scrollX);
        setCoords({ top, right });
      } else {
        const left = Math.max(8, rect.left + window.scrollX);
        setCoords({ top, left });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        context.triggerRef.current &&
        !context.triggerRef.current.contains(e.target as Node)
      ) {
        context.setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        context.setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [context?.open, align]);

  if (!context || !context.open || !coords) return null;

  return ReactDOM.createPortal(
    <div
      ref={(node) => {
        (menuRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }}
      style={{
        position: 'absolute',
        top: `${coords.top}px`,
        ...(coords.right !== undefined ? { right: `${coords.right}px` } : { left: `${coords.left}px` }),
        zIndex: 9999,
      }}
      className={cn(
        'min-w-[170px] rounded-[16px] border border-zinc-200 dark:border-zinc-800 bg-[#F8F9FA] dark:bg-[#1A1B1E] p-1.5 shadow-2xl animate-in fade-in-80 zoom-in-95',
        className
      )}
      {...props}
    >
      {children}
    </div>,
    document.body
  );
});
DropdownMenuContent.displayName = 'DropdownMenuContent';

interface DropdownMenuItemProps extends React.HTMLAttributes<HTMLDivElement> {
  destructive?: boolean;
}

export const DropdownMenuItem = React.forwardRef<HTMLDivElement, DropdownMenuItemProps>(
  ({ className, destructive, children, onClick, ...props }, ref) => {
    const context = React.useContext(DropdownContext);

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
      onClick?.(e);
      context?.setOpen(false);
    };

    return (
      <div
        ref={ref}
        onClick={handleClick}
        className={cn(
          'relative flex cursor-pointer select-none items-center gap-2.5 rounded-[10px] px-3 py-2 text-xs font-semibold outline-none transition-colors',
          destructive
            ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
DropdownMenuItem.displayName = 'DropdownMenuItem';

export const DropdownMenuSeparator = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('-mx-1 my-1 h-px bg-zinc-200 dark:border-zinc-800 dark:bg-zinc-800', className)}
    {...props}
  />
);
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';
