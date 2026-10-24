import React, { useState, useEffect, useRef } from 'react';
import {
  Layers,
  PanelLeftClose,
  PanelLeft,
  LayoutDashboard,
  CarFront,
  Users,
  Wrench,
  Component,
  Sun,
  Moon,
  LogOut,
  User,
  Settings,
  ExternalLink,
  ChevronUp,
  LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { LanguageToggle } from '../common/LanguageToggle';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Tooltip } from '../ui/tooltip';

export interface DashboardLayoutProps {
  children?: React.ReactNode;
}

interface NavItemConfig {
  id: string;
  labelKey: string;
  defaultLabel: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  exact?: boolean;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close profile menu when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setIsProfileMenuOpen(false);
    logout();
    navigate('/login');
  };

  // Operational navigation items (dynamic based on role: Customer vs Staff)
  const isCustomer = user?.role === 'CUSTOMER';
  const operationalItems: NavItemConfig[] = isCustomer
    ? [
        {
          id: 'dashboard',
          labelKey: 'sidebar.customerPortal',
          defaultLabel: 'Portal Pelanggan VIP',
          path: '/dashboard',
          icon: LayoutDashboard,
          exact: true,
        },
        {
          id: 'inventory',
          labelKey: 'sidebar.catalog',
          defaultLabel: 'Katalog & Booking Mobil',
          path: '/dashboard/inventory',
          icon: CarFront,
        },
        {
          id: 'crm',
          labelKey: 'sidebar.myTestDrives',
          defaultLabel: 'Janji Uji Kendara',
          path: '/dashboard/crm',
          icon: Users,
        },
        {
          id: 'workshop',
          labelKey: 'sidebar.myServices',
          defaultLabel: 'Servis Bengkel & Garansi',
          path: '/dashboard/workshop',
          icon: Wrench,
        },
        {
          id: 'settings',
          labelKey: 'sidebar.myAccount',
          defaultLabel: 'Pengaturan Akun VIP',
          path: '/dashboard/settings',
          icon: Settings,
        },
      ]
    : [
        {
          id: 'dashboard',
          labelKey: 'sidebar.dashboard',
          defaultLabel: 'Ringkasan Dasbor',
          path: '/dashboard',
          icon: LayoutDashboard,
          exact: true,
        },
        {
          id: 'inventory',
          labelKey: 'sidebar.inventory',
          defaultLabel: 'Inventaris Unit',
          path: '/dashboard/inventory',
          icon: CarFront,
        },
        {
          id: 'crm',
          labelKey: 'sidebar.crm',
          defaultLabel: 'CRM & Test Drive',
          path: '/dashboard/crm',
          icon: Users,
        },
        {
          id: 'workshop',
          labelKey: 'sidebar.workshop',
          defaultLabel: 'Bengkel & Servis',
          path: '/dashboard/workshop',
          icon: Wrench,
        },
        {
          id: 'settings',
          labelKey: 'sidebar.settings',
          defaultLabel: 'Pengaturan Sistem',
          path: '/dashboard/settings',
          icon: Settings,
        },
      ];

  // Design system & catalog items
  const systemItems: NavItemConfig[] = [
    {
      id: 'library',
      labelKey: 'sidebar.library',
      defaultLabel: 'Library UI/UX',
      path: '/dashboard/library',
      icon: Component,
      badge: '36 UI',
    },
  ];

  // Helper to test if a navigation link is currently active
  const isNavActive = (item: NavItemConfig) => {
    if (item.exact || item.path === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/dashboard/';
    }
    if (item.id === 'library') {
      return (
        location.pathname.startsWith('/dashboard/library') ||
        location.pathname.startsWith('/library')
      );
    }
    return location.pathname.startsWith(item.path);
  };

  const renderNavItem = (item: NavItemConfig) => {
    const active = isNavActive(item);
    const label = t(item.labelKey, item.defaultLabel);
    const Icon = item.icon;

    if (isSidebarCollapsed) {
      return (
        <Tooltip key={item.id} content={label} side="right">
          <Link
            to={item.path}
            className={`w-10 h-10 mx-auto rounded-[14px] flex items-center justify-center transition-all cursor-pointer ${
              active
                ? 'bg-zinc-800 text-white shadow-tinted-sm ring-1 ring-zinc-700'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
            }`}
            aria-label={label}
          >
            <Icon className="w-5 h-5 shrink-0" />
          </Link>
        </Tooltip>
      );
    }

    return (
      <Link
        key={item.id}
        to={item.path}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-[14px] transition-all cursor-pointer group ${
          active
            ? 'bg-zinc-800 text-white font-semibold text-xs shadow-tinted-sm border border-zinc-700/80'
            : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50 font-medium text-xs border border-transparent'
        }`}
        title={label}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 transition-colors ${
              active ? 'text-white' : 'text-zinc-400 group-hover:text-white'
            }`}
          />
          <span className="sidebar-text truncate">{label}</span>
        </div>

        {item.badge ? (
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[6px] bg-zinc-700 text-zinc-300 border border-zinc-600/60 group-hover:bg-zinc-600">
            {item.badge}
          </span>
        ) : active ? (
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm shrink-0" />
        ) : null}
      </Link>
    );
  };

  return (
    <div className="h-screen w-full flex overflow-hidden bg-canvas dark:bg-canvas-dark text-[#141517] dark:text-[#F8F9FA] font-sans antialiased selection:bg-zinc-800 selection:text-white">
      {/* ===================================================================== */}
      {/* 1. PRIMARY SIDEBAR (FIXED / NON-SCROLLING CONTAINER)                  */}
      {/* ===================================================================== */}
      <aside
        className={`app-sidebar h-screen shrink-0 overflow-visible transition-all duration-300 z-40 bg-[#141517] dark:bg-[#1A1B1E] text-[#F8F9FA] border-r border-zinc-800 flex flex-col justify-between p-4 ${
          isSidebarCollapsed ? 'w-[72px] sidebar-collapsed' : 'w-[260px]'
        }`}
      >
        <div className="space-y-6 flex-1 overflow-y-auto overflow-x-hidden">
          {/* Brand Logo & Collapse Toggle */}
          <div className="flex items-center justify-between px-0.5 relative">
            {!isSidebarCollapsed ? (
              <>
                <Link to="/dashboard" className="flex items-center gap-3 min-w-0 group cursor-pointer">
                  <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-white shadow-tinted-sm shrink-0 group-hover:scale-105 transition-transform">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="sidebar-text truncate">
                    <span className="font-bold text-sm tracking-tight text-white block leading-snug">
                      AutoMobil
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 block">
                      Core OS
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed(true)}
                  className="p-1.5 rounded-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white shrink-0 transition cursor-pointer"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </>
            ) : (
              /* When collapsed: Logo shows 3-stack icon, reveals expand icon ONLY ON HOVER */
              <div
                onClick={() => setIsSidebarCollapsed(false)}
                className="w-10 h-10 mx-auto rounded-[14px] bg-gradient-to-br from-zinc-700 to-zinc-900 flex items-center justify-center text-white shadow-tinted-sm transition-transform hover:scale-105 cursor-pointer relative group"
                title="Buka sidebar"
                aria-label="Expand sidebar"
              >
                <Layers className="w-5 h-5 block group-hover:hidden transition-all" />
                <PanelLeft className="w-5 h-5 hidden group-hover:block transition-all text-white" />
              </div>
            )}
          </div>

          {/* Section 1: Operational Showroom Navigation */}
          <div className="space-y-1.5">
            {!isSidebarCollapsed && (
              <div className="sidebar-section-title px-1 text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold mb-1">
                {isCustomer
                  ? t('sidebar.customerMenu', 'Menu Pelanggan VIP')
                  : t('sidebar.operations', 'Operasional Showroom')}
              </div>
            )}
            <div className="space-y-1">
              {operationalItems.map(renderNavItem)}
            </div>
          </div>

          {/* Section 2: Design System & Catalog Navigation */}
          {!isCustomer && (
            <div className="space-y-1.5 pt-2">
              {!isSidebarCollapsed ? (
                <div className="sidebar-section-title px-1 text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold mb-1">
                  {t('sidebar.system', 'Sistem & Desain')}
                </div>
              ) : (
                <div className="my-2 h-[1px] bg-zinc-800 w-8 mx-auto" />
              )}
              <div className="space-y-1">
                {systemItems.map(renderNavItem)}
              </div>
            </div>
          )}
        </div>

        {/* Profile Card & Interactive Submenu */}
        <div ref={profileRef} className="pt-4 border-t border-zinc-800 relative shrink-0">
          {/* Profile Dropup / Popover Submenu */}
          {isProfileMenuOpen && (
            <div
              className={`absolute z-[100] bg-[#1A1B1E] border border-zinc-700/80 rounded-[20px] shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-150 ${
                isSidebarCollapsed
                  ? 'left-[calc(100%+12px)] bottom-0 w-64'
                  : 'bottom-full left-0 right-0 mb-3'
              }`}
            >
              {/* Header: User Info */}
              <div className="p-3 bg-zinc-900/80 rounded-[14px] border border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-[10px] bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                    {user?.fullName?.slice(0, 2).toUpperCase() || 'AD'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">
                      {user?.fullName || 'Revaldi Winata'}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">
                      {user?.email || 'admin@automobil.local'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Submenu List */}
              <div className="py-1.5 space-y-1">
                {/* 1. Profil Saya */}
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    alert(`Profil Pengguna:\nNama: ${user?.fullName || 'Revaldi Winata'}\nEmail: ${user?.email || 'admin@automobil.local'}\nPeran: ${user?.role || 'ADMIN'}`);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition cursor-pointer"
                >
                  <User className="w-4 h-4 text-zinc-400" />
                  <span>{t('dashboard.myProfile', 'Profil Saya')}</span>
                </button>

                {/* 2. Pengaturan Akun */}
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    navigate('/dashboard/settings');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-zinc-400" />
                  <span>{t('dashboard.accountSettings', 'Pengaturan Akun')}</span>
                </button>

                {/* 3. Halaman Depan Showroom */}
                <button
                  type="button"
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    navigate('/dashboard/inventory');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-800/80 transition cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-zinc-400" />
                  <span className="flex-1 text-left">{t('dashboard.showroomFront', 'Katalog Armada')}</span>
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-emerald-400 border-zinc-700">
                    Live
                  </Badge>
                </button>

                <Separator className="my-1 bg-zinc-800" />

                {/* 4. Keluar Sesi */}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-400" />
                  <span>{t('dashboard.logout', 'Keluar Sesi')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Profile Card Button Trigger */}
          <button
            type="button"
            onClick={() => setIsProfileMenuOpen((prev) => !prev)}
            className={
              isSidebarCollapsed
                ? `w-10 h-10 mx-auto rounded-[14px] flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-tinted-sm ${
                    isProfileMenuOpen
                      ? 'bg-zinc-700 ring-2 ring-white/30 text-white'
                      : 'bg-zinc-800 border border-zinc-700 hover:border-zinc-500 text-white'
                  }`
                : `w-full p-2.5 rounded-[16px] text-left transition flex items-center justify-between cursor-pointer group ${
                    isProfileMenuOpen
                      ? 'bg-zinc-800 ring-1 ring-zinc-700'
                      : 'hover:bg-zinc-800/70 border border-transparent hover:border-zinc-800'
                  }`
            }
            title="Buka menu profil"
            aria-label="Buka menu profil"
          >
            {isSidebarCollapsed ? (
              <span className="font-bold text-xs tracking-wider">
                {user?.fullName?.slice(0, 2).toUpperCase() || 'RW'}
              </span>
            ) : (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-zinc-800 border border-zinc-700 flex items-center justify-center text-white font-bold text-xs shrink-0 group-hover:border-zinc-500 transition">
                    {user?.fullName?.slice(0, 2).toUpperCase() || (
                      <User className="w-4 h-4 text-zinc-300" />
                    )}
                  </div>
                  <div className="sidebar-text truncate">
                    <div className="text-xs font-semibold text-white truncate">
                      {user?.fullName || 'Revaldi Winata'}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      {user?.role ? user.role.replace('_', ' ') : 'ADMIN'}
                    </div>
                  </div>
                </div>

                <ChevronUp
                  className={`w-4 h-4 text-zinc-400 transition-transform ${
                    isProfileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* 2. INDEPENDENT MAIN CANVAS                                            */}
      {/* ===================================================================== */}
      <div className="flex-1 h-screen overflow-y-auto min-w-0 flex flex-col">
        {/* STICKY TOPBAR */}
        <header className="sticky top-0 z-30 h-14 bg-surface/85 dark:bg-surface-dark/85 backdrop-blur-md px-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-end shrink-0 gap-2.5">
          <LanguageToggle />
          <Button
            variant="secondary"
            size="icon"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-[12px] shadow-tinted-sm hover:opacity-90 cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
            )}
          </Button>
        </header>

        {/* PAGE CONTENT CONTAINER */}
        <main id="top-canvas" className="flex-1 p-6 space-y-6 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
