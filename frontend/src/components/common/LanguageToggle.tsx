import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../lib/utils';

interface LanguageToggleProps {
  className?: string;
  variant?: 'pill' | 'button';
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  className,
  variant = 'button',
}) => {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label="Toggle language / Ganti bahasa"
      title={language === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
      className={cn(
        'relative inline-flex items-center justify-center w-9 h-9',
        variant === 'pill' ? 'rounded-full' : 'rounded-[12px]',
        'border border-zinc-200 dark:border-zinc-800',
        'bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xs',
        'text-zinc-700 dark:text-zinc-300 shadow-tinted-sm',
        'hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 dark:focus-visible:ring-zinc-100',
        'active:scale-95 transition-all duration-150 cursor-pointer select-none font-mono text-[11px] font-bold tracking-wider leading-none',
        className
      )}
    >
      <span>
        {language.toUpperCase()}
      </span>
    </button>
  );
};
