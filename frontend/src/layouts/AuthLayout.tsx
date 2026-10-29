import React, { useEffect } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { Car, ArrowLeft } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  const { theme } = useTheme();
  const { t } = useLanguage();

  // Memastikan Auth selalu beroperasi pada mode terang murni (menghapus dark mode di Auth)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    return () => {
      // Pulihkan preferensi dark mode jika pengguna kembali ke portal publik
      if (theme === 'dark') {
        root.classList.add('dark');
      }
    };
  }, [theme]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#09090B] flex flex-col justify-between p-4 sm:p-8 transition-colors">
      {/* Top Header Navigation - Sejajar proporsional dengan layout sistem */}
      <header className="max-w-7xl mx-auto w-full flex items-center justify-between py-2">
        <Link
          to="/vehicles"
          className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-[12px] border border-border/80 bg-card/80 hover:bg-card text-xs font-semibold text-muted-foreground hover:text-foreground shadow-sm backdrop-blur-md transition-all group hover:border-zinc-300"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          <span>{t('nav.explorePublicCatalog')}</span>
        </Link>
      </header>

      {/* Main Centered Auth Card Container (rounded-[28px]) */}
      <div className="my-auto py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-lg bg-card/90 border border-border/80 shadow-2xl rounded-[28px] p-6 sm:p-10 backdrop-blur-md relative overflow-hidden">
          {/* Top Brand Emblem */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="h-12 w-12 rounded-[16px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow-md mb-3">
              <Car className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">AutoMobil</h1>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Dealership Operating System
            </p>
          </div>

          {/* Child Auth Page View (Login / Register) */}
          <Outlet />
        </div>
      </div>

      {/* Auth Legal Footer dengan Tautan Resmi Bahasa Indonesia */}
      <footer className="max-w-7xl mx-auto w-full text-center py-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span>&copy; {new Date().getFullYear()} AutoMobil. Seluruh Hak Cipta Dilindungi.</span>
          <span className="text-border">&bull;</span>
          <Link
            to="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors underline underline-offset-4 font-medium"
          >
            Syarat &amp; Ketentuan
          </Link>
          <span className="text-border">&bull;</span>
          <Link
            to="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors underline underline-offset-4 font-medium"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
};
