import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../lib/utils';

interface ThemeToggleProps {
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle visual theme"
      title={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
      className={cn(
        'relative inline-flex items-center justify-center w-9 h-9 rounded-full',
        'border border-zinc-200 dark:border-zinc-800',
        'bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xs',
        'text-zinc-700 dark:text-zinc-300',
        'hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-100',
        'active:scale-95 transition-all duration-150 cursor-pointer select-none',
        className
      )}
    >
      {theme === 'dark' ? (
        <Sun size={16} strokeWidth={1.75} className="transition-transform rotate-0" />
      ) : (
        <Moon size={16} strokeWidth={1.75} className="transition-transform -rotate-12" />
      )}
    </button>
  );
};
