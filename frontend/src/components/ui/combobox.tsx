import * as React from 'react';
import { ChevronsUpDown, Check, Search } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ComboboxOption {
  value: string;
  label: string;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  onValueChange: (val: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  icon?: React.ReactNode;
  className?: string;
}

export const Combobox: React.FC<ComboboxProps> = ({
  options,
  value,
  onValueChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  icon,
  className,
}) => {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const filtered = options.filter((opt) =>
    opt.label.toLowerCase().includes(search.toLowerCase().trim())
  );

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          'flex h-10 w-full items-center justify-between rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-surface dark:bg-surface-dark px-3.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 shadow-tinted-sm hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-950 dark:focus:ring-white select-none cursor-pointer',
          open && 'border-zinc-400 dark:border-zinc-600'
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </div>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 text-zinc-400" />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full rounded-[14px] border border-zinc-200 dark:border-zinc-800 bg-surface dark:bg-surface-dark p-2 shadow-tinted-xl animate-in fade-in-80 zoom-in-95 space-y-1.5">
          <div className="flex items-center px-2.5 py-1.5 rounded-[10px] bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700">
            <Search className="w-3.5 h-3.5 text-zinc-400 mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs outline-none placeholder:text-zinc-400 font-medium"
              autoFocus
            />
          </div>

          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {filtered.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <div
                  key={opt.value}
                  onClick={() => {
                    onValueChange(opt.value);
                    setOpen(false);
                    setSearch('');
                  }}
                  className={cn(
                    'flex items-center justify-between px-2.5 py-2 rounded-[10px] text-xs cursor-pointer transition select-none',
                    isSelected
                      ? 'bg-zinc-100 dark:bg-zinc-800 font-bold text-zinc-900 dark:text-white'
                      : 'hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 text-zinc-700 dark:text-zinc-300'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <p className="py-4 text-center text-xs text-zinc-400">No results found.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
