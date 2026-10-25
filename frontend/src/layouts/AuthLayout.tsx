import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/ui/button';
import { Car, Globe, Sun, Moon, ArrowLeft } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  const { t, language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-4 sm:p-8 transition-colors selection:bg-zinc-800 selection:text-[#FAFAFA]">
      {/* Top Header Utilities */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between py-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <div className="h-8 w-8 rounded-[10px] border border-border flex items-center justify-center group-hover:bg-muted transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </div>
          <span>{t('nav.backToHome')}</span>
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="h-8 px-2.5 rounded-[10px] flex items-center gap-1.5 text-xs font-semibold"
          >
            <Globe className="h-3 w-3" />
            <span className="uppercase">{language}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="h-8 w-8 p-0 rounded-[10px] flex items-center justify-center"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {/* Main Centered Auth Card Container (rounded-[28px]) */}
      <div className="my-auto py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-lg bg-card/90 border border-border/80 shadow-2xl rounded-[28px] p-6 sm:p-10 backdrop-blur-md relative overflow-hidden">
          {/* Top Brand Emblem */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-[16px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow-md mb-3">
              <Car className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">AutoMobil IMS</h1>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Dealership Operating System
            </p>
          </div>

          {/* Child Auth Page View (Login / Register) */}
          <Outlet />
        </div>
      </div>

      {/* Auth Footer */}
      <div className="max-w-6xl mx-auto w-full text-center py-2 text-xs text-muted-foreground font-mono">
        AutoMobil IMS &bull; Antialiased Luxury Monochrome Design System
      </div>
    </div>
  );
};
