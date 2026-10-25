import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Car,
  LayoutDashboard,
  Boxes,
  Users,
  Compass,
  Globe,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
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
import { UserRole } from '../types/auth';

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  allowedRoles?: UserRole[];
}

export const DashboardLayout: React.FC = () => {
  const { t, language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<boolean>(false);

  // Daftar item navigasi modular dengan batasan peran (RBAC)
  const navItems: NavItem[] = [
    {
      title: t('nav.dashboard'),
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      title: t('nav.inventory'),
      href: '/dashboard/inventory',
      icon: Boxes,
      allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    },
    {
      title: t('nav.users'),
      href: '/dashboard/users',
      icon: Users,
      allowedRoles: ['ADMIN'],
    },
    {
      title: t('nav.explorePublicCatalog'),
      href: '/vehicles',
      icon: Compass,
    },
  ];

  // Filter item berdasarkan role pengguna saat ini
  const visibleNavItems = navItems.filter((item) => {
    if (!item.allowedRoles) return true;
    return role ? item.allowedRoles.includes(role) : false;
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors selection:bg-zinc-800 selection:text-[#FAFAFA]">
      {/* Sidebar Cockpit Navigation */}
      <aside
        className={`sticky top-0 h-screen border-r bg-card/60 backdrop-blur-md flex flex-col justify-between transition-all duration-300 z-30 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Sidebar Header Brand */}
          <div className="h-16 px-4 flex items-center justify-between border-b">
            {!collapsed && (
              <Link to="/dashboard" className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">AutoMobil IMS</h2>
                  <p className="text-[10px] text-muted-foreground font-mono">Dealership OS v1.0</p>
                </div>
              </Link>
            )}
            {collapsed && (
              <div className="mx-auto">
                <div className="h-9 w-9 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  <Car className="h-5 w-5" />
                </div>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollapsed(!collapsed)}
              className="h-8 w-8 p-0 rounded-[8px] text-muted-foreground hover:text-foreground hidden md:flex items-center justify-center"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>

          {/* User Profile Snippet in Sidebar */}
          {!collapsed && user && (
            <div className="p-4 border-b bg-muted/20">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9 rounded-[12px]">
                  <AvatarFallback className="text-xs font-bold">
                    {user.fullName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold truncate">{user.fullName}</p>
                  <p className="text-[10px] text-muted-foreground font-mono truncate">{user.email}</p>
                  <Badge variant="outline" className="mt-1 text-[9px] font-mono px-1.5 py-0">
                    {user.role}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Items List */}
          <nav className="p-3 space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-[12px] text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                  title={collapsed ? item.title : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t space-y-2">
          {!collapsed && (
            <div className="px-2 py-1 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>
                API Connected
              </span>
              <span>Port 5000</span>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={logout}
            className={`w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-[12px] flex items-center gap-2 ${
              collapsed ? 'justify-center px-0' : 'justify-start'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t('common.logout')}</span>}
          </Button>
        </div>
      </aside>

      {/* Main App Content View */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="sticky top-0 z-20 h-16 border-b bg-background/85 backdrop-blur-md px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-bold tracking-tight capitalize">
              {location.pathname.replace('/dashboard', '').replace('/', '') || 'Overview'}
            </h1>
            {role && (
              <Badge variant="secondary" className="font-mono text-[10px] px-2 py-0.5">
                <ShieldCheck className="h-3 w-3 mr-1 text-emerald-500 inline" />
                {role}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="h-8 px-2.5 rounded-[10px] flex items-center gap-1.5 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5" />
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

            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 px-2 rounded-[10px] flex items-center gap-2">
                    <Avatar className="h-6 w-6 rounded-[8px]">
                      <AvatarFallback className="text-[10px]">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold hidden md:inline truncate max-w-[120px]">
                      {user.fullName}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="font-bold text-xs truncate">{user.fullName}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/vehicles')}>
                    <ExternalLink className="h-4 w-4 mr-2" />
                    <span>{t('nav.viewPublicSite')}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>{t('common.logout')}</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {/* Dashboard Main Workspace */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
