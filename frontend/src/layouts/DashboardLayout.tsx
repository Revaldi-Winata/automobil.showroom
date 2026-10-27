import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import {
  Car,
  LayoutDashboard,
  Boxes,
  Users,
  Compass,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
  ExternalLink,
  TrendingUp,
  Calendar,
  Receipt,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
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
  const { user, role, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // Auto-close mobile navigation drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  // Daftar item navigasi modular dengan batasan peran (RBAC) - Model Hibrida
  const navItems: NavItem[] = [
    {
      title: 'Dashboard Overview',
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      title: 'CRM Pipeline',
      href: '/dashboard/crm',
      icon: TrendingUp,
      allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    },
    {
      title: 'Test Drives',
      href: '/dashboard/test-drives',
      icon: Calendar,
      allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    },
    {
      title: 'Sales & Bookings',
      href: '/dashboard/sales',
      icon: Receipt,
      allowedRoles: ['ADMIN', 'SALES', 'SALES_MANAGER', 'FINANCE_STAFF', 'MANAGEMENT'],
    },
    {
      title: 'Inventory',
      href: '/dashboard/inventory',
      icon: Boxes,
      allowedRoles: ['ADMIN', 'INVENTORY_STAFF', 'SALES', 'SALES_MANAGER', 'MANAGEMENT'],
    },
    {
      title: 'Staff Management',
      href: '/dashboard/users',
      icon: Users,
      allowedRoles: ['ADMIN'],
    },
    {
      title: 'Settings',
      href: '/dashboard/settings',
      icon: Settings,
    },
    {
      title: 'Explore Public Catalog',
      href: '/vehicles',
      icon: Compass,
    },
  ];

  // Filter item berdasarkan role pengguna saat ini
  const visibleNavItems = navItems.filter((item) => {
    if (!item.allowedRoles) return true;
    return role ? item.allowedRoles.includes(role) : false;
  });

  const getPageTitle = () => {
    if (location.pathname === '/dashboard/crm') return 'CRM Pipeline & Leads';
    if (location.pathname === '/dashboard/test-drives') return 'Test Drives Management';
    if (location.pathname === '/dashboard/sales') return 'Sales & Bookings';
    if (location.pathname === '/dashboard/inventory') return 'Inventory Management';
    if (location.pathname === '/dashboard/users') return 'Staff & Access Management';
    if (location.pathname === '/dashboard/settings') return 'Settings & Preferences';
    return 'Dashboard Overview';
  };

  const getBreadcrumbCurrent = () => {
    if (location.pathname === '/dashboard/crm') return 'CRM Pipeline';
    if (location.pathname === '/dashboard/test-drives') return 'Test Drives';
    if (location.pathname === '/dashboard/sales') return 'Sales & Bookings';
    if (location.pathname === '/dashboard/inventory') return 'Inventory';
    if (location.pathname === '/dashboard/users') return 'Staff Management';
    if (location.pathname === '/dashboard/settings') return 'Settings';
    return 'Overview';
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors selection:bg-zinc-800 selection:text-[#FAFAFA]">
      {/* Mobile Drawer Overlay Backdrop (<768px) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden animate-in fade-in-0 duration-200"
          onClick={() => setMobileDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Off-Canvas Navigation Drawer (<768px) */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-card border-r shadow-2xl flex flex-col justify-between transition-transform duration-300 ease-in-out md:hidden ${
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div>
          {/* Mobile Drawer Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b">
            <Link
              to="/dashboard"
              className="flex items-center gap-3"
              onClick={() => setMobileDrawerOpen(false)}
            >
              <div className="h-9 w-9 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                <Car className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold tracking-tight">AutoMobil IMS</h2>
                <p className="text-[10px] text-muted-foreground font-mono">Dealership OS v1.0</p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(false)}
              className="h-10 w-10 min-h-[44px] min-w-[44px] p-0 rounded-sm text-muted-foreground hover:text-foreground flex items-center justify-center"
              aria-label="Close navigation drawer"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Mobile Navigation Links */}
          <nav className="p-3 space-y-1.5 overflow-y-auto max-h-[calc(100vh-140px)]">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setMobileDrawerOpen(false)}
                  className={`flex items-center gap-3 py-3 px-3 min-h-[44px] rounded-md text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Mobile Drawer Footer */}
        <div className="p-3 border-t space-y-2">
          <div className="px-3 py-2 items-center justify-between text-[11px] text-muted-foreground font-mono flex bg-muted/30 rounded-sm border border-border/40">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
              Sistem Operasional
            </span>
            <span className="text-[10px] text-emerald-500 font-bold">ONLINE</span>
          </div>
          <Button
            variant="ghost"
            onClick={() => {
              setMobileDrawerOpen(false);
              logout();
            }}
            className="w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-md min-h-[44px] flex items-center gap-2 justify-start px-3"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Keluar (Sign Out)</span>
          </Button>
        </div>
      </div>

      {/* Desktop & Tablet Sidebar Cockpit (>= 768px) */}
      <aside
        className={`sticky top-0 h-screen border-r bg-card/60 backdrop-blur-md hidden md:flex flex-col justify-between transition-all duration-300 z-30 shrink-0 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Sidebar Header Brand */}
          <div className="h-16 px-4 flex items-center justify-between border-b">
            {!collapsed ? (
              <Link to="/dashboard" className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold shadow">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">AutoMobil IMS</h2>
                  <p className="text-[10px] text-muted-foreground font-mono">Dealership OS v1.0</p>
                </div>
              </Link>
            ) : (
              <div className="mx-auto">
                <div className="h-9 w-9 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  <Car className="h-5 w-5" />
                </div>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollapsed(!collapsed)}
              className="h-9 w-9 min-h-[36px] p-0 rounded-sm text-muted-foreground hover:text-foreground hidden md:flex items-center justify-center"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>

          {/* Navigation Items List */}
          <nav className="p-3 space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`flex items-center gap-3 py-2.5 min-h-[44px] rounded-md text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-zinc-800 text-zinc-100 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-700/60 shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  } ${collapsed ? 'justify-center px-0' : 'justify-start px-3'}`}
                  title={item.title}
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
            <div className="px-3 py-2 items-center justify-between text-[11px] text-muted-foreground font-mono flex bg-muted/30 rounded-sm border border-border/40">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                Sistem Operasional
              </span>
              <span className="text-[10px] text-emerald-500 font-bold">ONLINE</span>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={logout}
            className={`w-full text-xs font-semibold text-destructive hover:bg-destructive/10 rounded-md min-h-[44px] flex items-center gap-2 ${
              collapsed ? 'justify-center px-0' : 'justify-start px-3'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Keluar (Sign Out)</span>}
          </Button>
        </div>
      </aside>

      {/* Main App Content View */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Header */}
        <header className="sticky top-0 z-20 h-16 border-b bg-background/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger Drawer Trigger (<768px) */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden h-10 w-10 min-h-[44px] min-w-[44px] p-0 rounded-sm text-muted-foreground hover:text-foreground flex items-center justify-center shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Contextual Breadcrumbs */}
            <div className="flex flex-col min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                <Link to="/dashboard" className="hover:text-foreground transition-colors truncate">
                  Dashboard
                </Link>
                {location.pathname !== '/dashboard' && (
                  <>
                    <ChevronRight className="h-3 w-3 text-muted-foreground/50 shrink-0" />
                    <span className="text-foreground font-semibold truncate">
                      {getBreadcrumbCurrent()}
                    </span>
                  </>
                )}
              </nav>
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate hidden sm:block">
                {getPageTitle()}
              </h1>
            </div>

            {role && (
              <Badge variant="secondary" className="font-mono text-[10px] px-2 py-0.5 hidden sm:inline-flex shrink-0">
                <ShieldCheck className="h-3 w-3 mr-1 text-emerald-500 inline" />
                {role}
              </Badge>
            )}
          </div>

          {/* Right Header Controls: Profile Dropdown with Embedded Theme Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-10 min-h-[44px] px-2.5 sm:px-3 rounded-md flex items-center gap-2 border border-border/40 hover:bg-muted/60 transition-colors"
                  >
                    <Avatar className="h-7 w-7 rounded-sm">
                      <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold hidden md:inline truncate max-w-[130px]">
                      {user.fullName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden md:inline" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64 rounded-xl p-2">
                  <DropdownMenuLabel className="p-2">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 rounded-sm">
                        <AvatarFallback className="text-xs font-bold bg-primary/15 text-primary">
                          {user.fullName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="overflow-hidden">
                        <p className="font-bold text-xs truncate">{user.fullName}</p>
                        <p className="text-[10px] text-muted-foreground font-mono truncate">{user.email}</p>
                        <Badge variant="outline" className="mt-1 font-mono text-[9px] px-1.5 py-0">
                          {user.role}
                        </Badge>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="my-1.5" />

                  {/* Embedded Theme Switcher inside User Profile Menu */}
                  <div className="px-3 py-2 flex items-center justify-between min-h-[40px] rounded-sm bg-muted/40 border border-border/40 my-1">
                    <span className="text-xs font-semibold flex items-center gap-2">
                      {theme === 'dark' ? (
                        <>
                          <Moon className="h-4 w-4 text-zinc-300" />
                          <span>Dark Mode</span>
                        </>
                      ) : (
                        <>
                          <Sun className="h-4 w-4 text-amber-500" />
                          <span>Light Mode</span>
                        </>
                      )}
                    </span>
                    <Switch
                      checked={theme === 'dark'}
                      onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                      aria-label="Toggle Dark and Light Mode"
                    />
                  </div>

                  <DropdownMenuSeparator className="my-1.5" />
                  <DropdownMenuItem
                    onClick={() => navigate('/dashboard/settings')}
                    className="rounded-sm text-xs cursor-pointer py-2.5 min-h-[40px]"
                  >
                    <Settings className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>Settings & Preferences</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate('/vehicles')}
                    className="rounded-sm text-xs cursor-pointer py-2.5 min-h-[40px]"
                  >
                    <ExternalLink className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>Lihat Web Publik (Showroom)</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1.5" />
                  <DropdownMenuItem
                    onClick={logout}
                    className="rounded-sm text-xs cursor-pointer py-2.5 min-h-[40px] text-destructive focus:text-destructive focus:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Keluar (Sign Out)</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>

        {/* Dashboard Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
