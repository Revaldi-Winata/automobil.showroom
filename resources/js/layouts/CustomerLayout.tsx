import React, { useMemo } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../components/ui/dropdown-menu';
import {
  LayoutDashboard,
  Car,
  Wrench,
  Receipt,
  KeyRound,
  Heart,
  UserCheck,
  LogOut,
  ShieldCheck,
  Phone,
} from 'lucide-react';

interface CustomerNavItem {
  id: string;
  title: string;
  href: string;
  icon: React.ElementType;
}

export const CustomerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Daftar navigasi utama portal pelanggan
  const navItems: CustomerNavItem[] = useMemo(
    () => [
      {
        id: 'overview',
        title: 'Garasi Saya',
        href: '/dashboard',
        icon: LayoutDashboard,
      },
      {
        id: 'catalog',
        title: 'Katalog Showroom',
        href: '/dashboard/catalog',
        icon: Car,
      },
      {
        id: 'orders',
        title: 'Pesanan & SPK',
        href: '/dashboard/my-orders',
        icon: Receipt,
      },
      {
        id: 'services',
        title: 'Servis & Bengkel',
        href: '/dashboard/my-services',
        icon: Wrench,
      },
      {
        id: 'activity',
        title: 'Test Drive & Trade-In',
        href: '/dashboard/my-activity',
        icon: KeyRound,
      },
      {
        id: 'wishlist',
        title: 'Garasi Impian',
        href: '/dashboard/my-wishlist',
        icon: Heart,
      },
      {
        id: 'profile',
        title: 'Profil & Pengaturan',
        href: '/dashboard/profile',
        icon: UserCheck,
      },
    ],
    []
  );

  // 5 Navigasi Inti untuk Bottom Navigation Bar di Layar Mobile (< 768px)
  const mobileBottomItems = useMemo(
    () => [
      { id: 'overview', title: 'Garasi', href: '/dashboard', icon: LayoutDashboard },
      { id: 'catalog', title: 'Katalog', href: '/dashboard/catalog', icon: Car },
      { id: 'orders', title: 'Pesanan', href: '/dashboard/my-orders', icon: Receipt },
      { id: 'services', title: 'Servis', href: '/dashboard/my-services', icon: Wrench },
      { id: 'profile', title: 'Akun', href: '/dashboard/profile', icon: UserCheck },
    ],
    []
  );

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(href);
  };

  const userInitials = useMemo(() => {
    const name = user?.fullName || user?.email || 'Customer';
    return name
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex transition-colors selection:bg-orange-500/20 selection:text-orange-900">
      {/* ========================================================
          1. DESKTOP SIDEBAR COCKPIT (>= 768px / md:flex)
          Spans full height 100vh pinned to left, exact match to DESIGN.md
          ======================================================== */}
      <aside className="sticky top-0 h-screen w-64 border-r border-border bg-card hidden md:flex flex-col justify-between shrink-0 select-none print:hidden z-30">
        <div className="flex-1 flex flex-col min-h-0">
          {/* Header Brand */}
          <div className="h-14 px-4 flex items-center justify-between border-b border-border shrink-0">
            <Link to="/dashboard" className="flex items-center gap-2.5 group">
              <div className="h-8 w-8 rounded-lg bg-zinc-900 flex items-center justify-center text-white font-bold shadow-xs transition-transform group-hover:scale-105 shrink-0">
                <Car className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex flex-col justify-center">
                <h2 className="text-sm font-bold tracking-tight text-foreground leading-tight truncate">
                  AutoMobil
                </h2>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-orange-600 leading-tight">
                  Portal Pelanggan
                </span>
              </div>
            </Link>
          </div>

          {/* User Status Card & Navigation Links */}
          <div className="flex-1 flex flex-col min-h-0 p-3 space-y-4 overflow-y-auto">
            {/* Profil Singkat */}
            <div className="p-3 rounded-[14px] bg-slate-50 border border-border/80 shadow-xs flex items-center gap-2.5">
              <Avatar className="h-8 w-8 rounded-full border border-border shrink-0">
                <AvatarFallback className="bg-orange-100 text-orange-800 font-bold text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 truncate">
                <p className="text-xs font-bold text-foreground truncate">{user?.fullName || 'Pelanggan'}</p>
                <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  <span className="truncate">Pelanggan Resmi</span>
                </div>
              </div>
            </div>

            {/* Nav List */}
            <nav className="space-y-1">
              <p className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Menu Layanan Konsumen
              </p>
              {navItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white font-semibold shadow-xs'
                        : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-muted-foreground'}`} />
                    <span className="truncate flex-1">{item.title}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Footer: WhatsApp & Logout */}
        <div className="p-3 border-t border-border space-y-2 shrink-0">
          <a
            href="https://wa.me/6281234567890?text=Halo%20AutoMobil%20Concierge,%20saya%20butuh%20bantuan."
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-8 px-2.5 rounded-lg border border-border/80 bg-slate-50 hover:bg-slate-100 flex items-center gap-2 text-xs font-medium text-foreground transition-colors"
          >
            <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">Concierge WA Showroom</span>
          </a>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="w-full h-8 px-2.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg justify-start gap-2"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Keluar Akun</span>
          </Button>
        </div>
      </aside>

      {/* ========================================================
          2. MAIN CONTENT WRAPPER (Topbar + Main Content Area)
          ======================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 h-14 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between print:hidden">
          {/* Brand khusus Mobile */}
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="h-8 w-8 rounded-lg bg-zinc-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              AM
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-foreground block leading-tight">
                AutoMobil
              </span>
              <span className="text-[10px] text-orange-600 font-semibold tracking-wider uppercase block leading-tight">
                Portal Pelanggan
              </span>
            </div>
          </div>

          <div className="hidden md:block">
            <span className="text-xs font-medium text-muted-foreground">
              Selamat Datang di Portal Resmi AutoMobil IMS
            </span>
          </div>

          {/* Right Topbar User Profile */}
          <div className="flex items-center gap-2.5">
            <a
              href="https://wa.me/6281234567890?text=Halo%20AutoMobil%20Concierge,%20saya%20butuh%20bantuan."
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-border/80 bg-white hover:bg-slate-50 text-xs font-medium text-foreground transition-colors shadow-xs"
            >
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              <span>Concierge WA</span>
            </a>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-muted/60 transition-colors focus:outline-hidden cursor-pointer"
                  aria-label="Menu Akun Pelanggan"
                >
                  <Avatar className="h-8 w-8 rounded-full border border-border shadow-xs">
                    <AvatarFallback className="bg-orange-100 text-orange-800 font-bold text-xs">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="text-xs font-semibold text-foreground leading-tight max-w-[140px] truncate">
                      {user?.fullName || 'Pelanggan'}
                    </span>
                    <span className="text-[10px] text-muted-foreground leading-tight">
                      Member Terverifikasi
                    </span>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-lg p-1 bg-card border-border shadow-md">
                <DropdownMenuLabel className="px-2.5 py-1.5 text-xs text-muted-foreground font-normal">
                  Masuk sebagai <strong className="text-foreground font-semibold block truncate">{user?.email}</strong>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate('/dashboard/profile')}
                  className="px-2.5 py-1.5 text-xs rounded-md cursor-pointer gap-2"
                >
                  <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Profil & Akun Saya</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/dashboard/my-orders')}
                  className="px-2.5 py-1.5 text-xs rounded-md cursor-pointer gap-2"
                >
                  <Receipt className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Pesanan & Dokumen SPK</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/dashboard/my-services')}
                  className="px-2.5 py-1.5 text-xs rounded-md cursor-pointer gap-2"
                >
                  <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Jadwal Servis Berkala</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="px-2.5 py-1.5 text-xs rounded-md cursor-pointer gap-2 text-rose-600 focus:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Keluar Akun</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content Area: max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 matching DashboardLayout */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6 pb-24 md:pb-8">
          <Outlet />
        </main>
      </div>

      {/* ========================================================
          3. MOBILE BOTTOM NAVIGATION BAR (< 768px)
          Fixed floating bar at the bottom
          ======================================================== */}
      <nav
        aria-label="Navigasi Bawah Seluler"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-card/95 backdrop-blur-md border-t border-border shadow-lg flex items-center justify-around px-2 print:hidden"
      >
        {mobileBottomItems.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              to={item.href}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-lg transition-colors ${
                active ? 'text-zinc-900 font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${active ? 'text-orange-600' : 'text-muted-foreground'}`} />
                {active && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-orange-600" />
                )}
              </div>
              <span className={`text-[10px] mt-1 truncate ${active ? 'font-bold text-foreground' : 'font-normal'}`}>
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default CustomerLayout;
