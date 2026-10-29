import React, { useEffect } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Car,
  Globe,
  Sun,
  Moon,
  LogIn,
  UserPlus,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { AiAssistantDrawer } from '../components/public/AiAssistantDrawer';

export const PublicLayout: React.FC = () => {
  const { t, language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  // Memastikan tema yang dipilih (terang/gelap) aktif saat berada di portal web depan
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col transition-colors">
      {/* Top Navbar Header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand Logo & Title */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="h-10 w-10 rounded-[14px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow transition-transform group-hover:scale-105">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-tight">AutoMobil</span>
              <span className="text-[10px] text-muted-foreground font-mono tracking-widest uppercase">
                Integrated Dealership OS
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <Link
              to="/vehicles"
              className="px-3 py-2 text-sm font-medium rounded-[10px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {t('nav.catalog')}
            </Link>
            {isAuthenticated && (
              <Link
                to="/dashboard"
                className="px-3 py-2 text-sm font-medium rounded-[10px] text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center gap-1.5"
              >
                <LayoutDashboard className="h-4 w-4" />
                {t('nav.dashboard')}
              </Link>
            )}
          </nav>

          {/* Actions & Utilities */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="h-9 px-2.5 rounded-[12px] flex items-center gap-1.5 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="uppercase">{language}</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="h-9 w-9 p-0 rounded-[12px] flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-9 px-2 rounded-[12px] flex items-center gap-2">
                    <Avatar className="h-7 w-7 rounded-[10px]">
                      <AvatarFallback className="text-[10px]">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold hidden sm:inline max-w-[120px] truncate">
                      {user.fullName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="font-bold text-xs truncate">{user.fullName}</p>
                    <Badge variant="secondary" className="mt-1 font-mono text-[9px] px-1.5 py-0">
                      {user.role}
                    </Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4 mr-2" />
                    <span>{t('nav.dashboard')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>{t('common.logout')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2 ml-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/login')}
                  className="rounded-[12px] text-xs font-semibold h-9"
                >
                  <LogIn className="h-3.5 w-3.5 mr-1.5" />
                  {t('common.login')}
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate('/register')}
                  className="rounded-[12px] text-xs font-semibold h-9 hidden sm:inline-flex"
                >
                  <UserPlus className="h-3.5 w-3.5 mr-1.5" />
                  {t('common.register')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Luxury Monochrome Footer */}
      <footer className="border-t bg-card/60 backdrop-blur-sm py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-[10px] bg-primary flex items-center justify-center text-primary-foreground font-bold">
              <Car className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold">AutoMobil</p>
              <p className="text-xs text-muted-foreground font-mono">
                Dealership Management System &bull; Semester 7 Pemrograman Web II
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-muted-foreground font-mono">
            <span>MySQL 3306</span>
            <span>&bull;</span>
            <span>NestJS 5000</span>
            <span>&bull;</span>
            <span>React 19 Vite</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-xs text-muted-foreground">
            <span>&copy; {new Date().getFullYear()} AutoMobil. Seluruh Hak Cipta Dilindungi.</span>
            <span className="hidden sm:inline text-border">&bull;</span>
            <div className="flex items-center gap-3">
              <Link to="/terms" className="hover:text-foreground transition-colors underline underline-offset-4 font-medium">
                Syarat &amp; Ketentuan
              </Link>
              <span className="text-border">&bull;</span>
              <Link to="/privacy" className="hover:text-foreground transition-colors underline underline-offset-4 font-medium">
                Kebijakan Privasi
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating AI Vehicle Assistant Drawer (Modul 12) */}
      <AiAssistantDrawer />
    </div>
  );
};
