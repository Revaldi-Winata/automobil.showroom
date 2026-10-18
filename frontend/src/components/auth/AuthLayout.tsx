import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { ThemeToggle } from '../common/ThemeToggle';
import { LanguageToggle } from '../common/LanguageToggle';
import { useLanguage } from '../../context/LanguageContext';
import { cn } from '../../lib/utils';

export interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  showBackToHome?: boolean;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title,
  subtitle,
  showBackToHome = false,
  maxWidth = 'md',
}) => {
  const { t } = useLanguage();
  const location = useLocation();
  const isLoginPage = location.pathname === '/login' || location.pathname === '/auth/login';

  const maxWidthClass = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-xl',
    xl: 'max-w-2xl',
  }[maxWidth];

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between bg-canvas dark:bg-canvas-dark text-[#141517] dark:text-[#F8F9FA] transition-colors duration-200 overflow-x-hidden selection:bg-zinc-900 selection:text-white p-3 sm:p-5 lg:p-6 font-sans">
      {/* Subtle Studio Lighting Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden select-none">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[360px] bg-zinc-300/40 dark:bg-zinc-800/20 rounded-full blur-[100px]" />
      </div>

      {/* Header Bar */}
      <header className="relative z-10 w-full max-w-[1480px] mx-auto px-2 sm:px-4 py-2 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          {showBackToHome && !isLoginPage ? (
            <Link
              to="/login"
              className={cn(
                'inline-flex items-center gap-1.5 text-xs font-semibold',
                'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white',
                'px-3.5 py-2 rounded-[12px] border border-zinc-200 dark:border-zinc-800',
                'bg-surface dark:bg-surface-dark shadow-tinted-sm hover:opacity-90',
                'transition-all duration-150'
              )}
            >
              <ArrowLeft size={14} />
              <span>{t('common.back', 'Kembali')}</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-white shadow-tinted-sm shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs tracking-tight text-zinc-900 dark:text-white block leading-tight">
                  AutoMobil
                </span>
                <span className="text-[10px] font-mono text-zinc-500 block leading-tight">
                  Skymetrics OS
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      {/* Centered Mathematical Card (Rounded 28px) */}
      <main className="relative z-10 w-full flex-1 flex flex-col items-center justify-center px-2 py-4 sm:py-6">
        <div
          className={cn(
            'w-full mx-auto',
            maxWidthClass,
            'relative rounded-[28px]',
            'bg-surface dark:bg-surface-dark',
            'border border-zinc-200 dark:border-zinc-800',
            'shadow-tinted-xl',
            'p-6 sm:p-8',
            'transition-all duration-150'
          )}
        >
          {/* Brand Header */}
          <div className="text-center mb-5 space-y-1.5">
            <div className="flex justify-center mb-2">
              <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center text-white shadow-tinted-md">
                <Layers className="w-6 h-6" />
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
              {title}
            </h1>

            {subtitle && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Form Content */}
          <div className="w-full">{children}</div>
        </div>
      </main>

      {/* Minimal Mathematical Footer */}
      <footer className="relative z-10 w-full max-w-[1480px] mx-auto px-4 py-2 text-center text-[11px] font-mono text-zinc-400 dark:text-zinc-500 shrink-0">
        <p>AutoMobil IMS · Skymetrics Mathematically Scaled UI/UX · 8pt Grid</p>
      </footer>
    </div>
  );
};

export default AuthLayout;
