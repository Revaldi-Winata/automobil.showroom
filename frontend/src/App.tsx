import React from 'react';
import { useLanguage } from './context/LanguageContext';
import { useTheme } from './context/ThemeContext';
import { Button } from './components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Moon, Sun, Globe, CheckCircle2, Database, ShieldCheck, Car } from 'lucide-react';

export const App: React.FC = () => {
  const { t, language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 md:p-12 transition-colors">
      {/* Top Navbar Header */}
      <header className="flex items-center justify-between border-b pb-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">AutoMobil IMS</h1>
            <p className="text-xs text-muted-foreground font-mono">Dealership OS v1.0.0</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={toggleLanguage} className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            <span className="uppercase text-xs font-semibold">{language}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={toggleTheme} className="flex items-center gap-2">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      {/* Main Container Hero */}
      <main className="my-auto py-12 max-w-4xl mx-auto w-full space-y-8">
        <div className="space-y-3 text-center">
          <Badge variant="secondary" className="px-3 py-1 text-xs uppercase tracking-wider font-mono">
            {t('common.status')}
          </Badge>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            {t('common.ready')}
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-sm md:text-base">
            {t('common.subtitle')}
          </p>
        </div>

        {/* Status Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Database className="h-5 w-5 text-zinc-500" />
                {t('common.backendStatus')}
              </CardTitle>
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <CardDescription className="text-xs font-mono">
                NestJS REST API (Port 5000) • Prisma ORM • MySQL via XAMPP (Port 3306)
              </CardDescription>
              <div className="mt-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                <span className="text-xs font-medium text-muted-foreground">{t('common.connected')}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-zinc-500" />
                {t('common.frontendStatus')}
              </CardTitle>
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <CardDescription className="text-xs font-mono">
                React 19 • Vite • Tailwind CSS • shadcn/ui • Luxury Monochrome Design System
              </CardDescription>
              <div className="mt-4 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 inline-block"></span>
                <span className="text-xs font-medium text-muted-foreground">ID/EN Localization • Dark/Light Mode</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-xs text-muted-foreground border-t pt-6 font-mono">
        AutoMobil IMS &copy; 2026 PT. SolusiWeb Teknologi &bull; All Rights Reserved
      </footer>
    </div>
  );
};

export default App;
