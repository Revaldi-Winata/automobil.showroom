import React, { useEffect, useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Car,
  LogIn,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  PhoneCall,
  MessageCircle,
  MapPin,
  ShieldCheck,
  Clock,
  Zap,
  ArrowRight,
  Menu,
  X,
  ExternalLink,
  RefreshCw,
  PackageCheck,
  Wrench,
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
import { OjkPartnerMarquee } from '../components/public/OjkPartnerMarquee';
import { CompareDock } from '../components/public/CompareDock';
import { useCompare } from '../context/CompareContext';

export const PublicLayout: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { compareVehicles } = useCompare();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Selalu pastikan public showroom menggunakan mode terang elegan (non-glare clean canvas)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { href: '/', label: 'Beranda' },
    { href: '/showroom', label: 'Katalog Mobil' },
    { href: '/compare', label: 'Komparasi', badge: compareVehicles.length > 0 ? `${compareVehicles.length}` : undefined },
    { href: '/simulasi-kredit', label: 'Simulasi Kredit' },
    { href: '/lokasi', label: 'Lokasi Showroom' },
    { href: '/kontak', label: 'Kontak' },
  ];

  const showroomServices = [
    {
      href: '/test-drive',
      label: 'Reservasi Test Drive',
      description: 'Uji kendara rute khusus kampus UNPAM Viktor',
      icon: Car,
    },
    {
      href: '/reservasi-servis',
      label: 'Reservasi Servis Bengkel',
      description: 'Booking jadwal servis umum maupun garansi showroom',
      icon: Wrench,
    },
    {
      href: '/tukar-tambah',
      label: 'Kalkulator Tukar Tambah',
      description: 'Estimasi taksiran mobil lama & potongan DP',
      icon: RefreshCw,
    },
    {
      href: '/lacak-pesanan',
      label: 'Lacak Pesanan SPK',
      description: 'Pantau 5 tahapan progres alokasi & pengiriman unit',
      icon: PackageCheck,
    },
  ];

  const isLayananActive = showroomServices.some(
    (service) => location.pathname === service.href || location.pathname.startsWith(`${service.href}/`)
  );

  const handleOpenWhatsApp = () => {
    window.open('https://wa.me/6281200000000?text=Halo%20AutoMobil,%20saya%20tertarik%20dengan%20katalog%20kendaraan%20Anda', '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors selection:bg-orange-500 selection:text-white overflow-x-hidden">
      {/* 1. Top Announcement Ticker Bar */}
      <div className="bg-slate-900 text-slate-100 border-b border-slate-800 text-[11px] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 z-50">
        <div className="flex items-center gap-2 min-w-0 max-w-2xl">
          <span className="bg-orange-600 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shrink-0">
            Resmi Terverifikasi
          </span>
          <span className="text-slate-300 truncate">
            Bunga Ringan Mulai 2.4% &bull; Gratis Asuransi All-Risk 1 Tahun &bull; Sertifikasi Inspeksi 160 Titik
          </span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-slate-300 text-[11px] ml-auto">
          <a
            href="https://maps.google.com/?q=Universitas+Pamulang+Kampus+Viktor"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-orange-400 flex items-center gap-1.5 transition-colors group"
            title="Buka lokasi showroom di Google Maps"
          >
            <MapPin className="h-3.5 w-3.5 text-orange-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="text-slate-200">Showroom Utama: Kampus UNPAM Viktor, Jl. Raya Puspitek No. 46, Serpong</span>
          </a>
        </div>
      </div>

      {/* 2. Sticky Header (Clean, Spacious & Refined h-16) */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/95 border-b border-slate-200/80 shadow-[0_1px_3px_0_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 lg:gap-6">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0 py-1">
            <div className="h-9 w-9 rounded-xl bg-orange-600 flex items-center justify-center text-white shadow-xs transition-transform duration-200 group-hover:scale-105 group-hover:bg-orange-700">
              <Car className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight text-slate-900 leading-none font-heading group-hover:text-orange-600 transition-colors">
                AutoMobil
              </span>
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mt-1 leading-none">
                Showroom Resmi
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links (Airy, Single-line text-[13px]) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <Link
              to="/"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                location.pathname === '/'
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              Beranda
            </Link>

            <Link
              to="/showroom"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                location.pathname.startsWith('/showroom')
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              Katalog Mobil
            </Link>

            {/* "Layanan" Dropdown Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer outline-none whitespace-nowrap ${
                    isLayananActive
                      ? 'bg-orange-50 text-orange-600 font-semibold'
                      : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
                  }`}
                >
                  <span>Layanan</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-80 p-2 shadow-xl border-slate-200 rounded-xl bg-white">
                <DropdownMenuLabel className="text-[11px] font-mono uppercase tracking-wider text-slate-400 px-2 py-1">
                  Layanan Showroom
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="my-1 border-slate-100" />
                {showroomServices.map((service) => {
                  const Icon = service.icon;
                  const isActive =
                    location.pathname === service.href ||
                    location.pathname.startsWith(`${service.href}/`);
                  return (
                    <DropdownMenuItem
                      key={service.href}
                      onClick={() => navigate(service.href)}
                      className={`cursor-pointer rounded-lg p-2.5 transition-colors flex items-start gap-3 my-0.5 ${
                        isActive
                          ? 'bg-orange-50 text-orange-600'
                          : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${
                        isActive
                          ? 'bg-orange-600 text-white'
                          : 'bg-orange-100 text-orange-600'
                      }`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold leading-tight">{service.label}</div>
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                          {service.description}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            <Link
              to="/compare"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                location.pathname.startsWith('/compare')
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              <span>Komparasi</span>
              {compareVehicles.length > 0 && (
                <span className="h-4 min-w-[16px] px-1 rounded-full bg-orange-600 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                  {compareVehicles.length}
                </span>
              )}
            </Link>

            <Link
              to="/simulasi-kredit"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                location.pathname.startsWith('/simulasi-kredit')
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              Simulasi Kredit
            </Link>

            <Link
              to="/lokasi"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                location.pathname.startsWith('/lokasi')
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              Lokasi Showroom
            </Link>

            <Link
              to="/kontak"
              className={`px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap ${
                location.pathname.startsWith('/kontak')
                  ? 'bg-orange-50 text-orange-600 font-semibold'
                  : 'text-slate-600 hover:text-orange-600 hover:bg-slate-50'
              }`}
            >
              Kontak
            </Link>
          </nav>

          {/* Right Action Utilities (Clean & Simplified) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Authenticated Staff or Login Link */}
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="hidden sm:flex h-9 px-2 rounded-xl items-center gap-2 hover:bg-slate-100">
                    <Avatar className="h-7 w-7 rounded-lg bg-orange-100 text-orange-800">
                      <AvatarFallback className="text-[10px] font-bold">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs font-semibold text-slate-700 max-w-[100px] truncate">{user.fullName}</span>
                    <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <p className="font-bold text-xs truncate">{user.fullName}</p>
                    <Badge variant="secondary" className="mt-1 font-mono text-[9px] px-1.5 py-0 bg-orange-100 text-orange-800">
                      {user.role}
                    </Badge>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <LayoutDashboard className="h-4 w-4 mr-2 text-orange-600" />
                    <span>Dasbor Internal</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4 mr-2" />
                    <span>Keluar Akun</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex text-[13px] font-semibold text-slate-600 hover:text-orange-600 px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-colors items-center gap-1.5"
                title="Akses Staf Dealer"
              >
                <LogIn className="h-3.5 w-3.5 text-orange-600" />
                <span>Login</span>
              </Link>
            )}

            {/* Hubungi Sales CTA Button */}
            <Button
              size="sm"
              onClick={handleOpenWhatsApp}
              className="h-9 px-4 rounded-full bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs shadow-xs inline-flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Hubungi Sales</span>
            </Button>

            {/* Mobile Hamburger Drawer Trigger (< 1024px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka Menu Navigasi"
              className="lg:hidden h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700 hover:bg-slate-200 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Mobile Navigation Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Menu Panel */}
          <div className="fixed inset-y-0 right-0 w-full max-w-xs bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-50 p-6 border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-[10px] bg-orange-600 flex items-center justify-center text-white">
                  <Car className="h-4 w-4" />
                </div>
                <span className="font-extrabold text-base text-slate-900 dark:text-white font-heading">
                  AutoMobil
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup Menu"
                className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-4 overflow-y-auto">
              {/* Primary Links */}
              <div className="space-y-1">
                <p className="px-4 text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold mb-1">
                  Menu Utama
                </p>
                {navLinks.map((link) => {
                  const isActive =
                    location.pathname === link.href ||
                    (link.href !== '/' && location.pathname.startsWith(link.href));
                  return (
                    <Link
                      key={link.href}
                      to={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-4 py-2.5 rounded-[12px] text-sm font-semibold transition-colors min-h-[44px] ${
                        isActive
                          ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{link.label}</span>
                      {link.badge && (
                        <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-orange-600 text-white font-mono text-xs font-bold flex items-center justify-center">
                          {link.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Layanan Showroom Group */}
              <div className="space-y-1 pt-3 border-t border-slate-200 dark:border-slate-800">
                <p className="px-4 text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 font-bold mb-1">
                  Layanan Showroom
                </p>
                {showroomServices.map((service) => {
                  const Icon = service.icon;
                  const isActive =
                    location.pathname === service.href ||
                    location.pathname.startsWith(`${service.href}/`);
                  return (
                    <Link
                      key={service.href}
                      to={service.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-[12px] text-sm font-semibold transition-colors min-h-[44px] ${
                        isActive
                          ? 'bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg shrink-0 ${
                        isActive
                          ? 'bg-orange-600 text-white'
                          : 'bg-orange-100 dark:bg-orange-950/80 text-orange-600 dark:text-orange-400'
                      }`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block leading-tight">{service.label}</span>
                        <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {service.description}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <Button
                onClick={handleOpenWhatsApp}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold h-10 flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Hubungi Sales (WhatsApp)</span>
              </Button>
              <a
                href="https://maps.google.com/?q=Universitas+Pamulang+Kampus+Viktor"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-slate-100 text-slate-800 text-xs font-medium flex items-center justify-center gap-2 text-center hover:bg-slate-200 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                <span className="truncate">Kampus UNPAM Viktor, Serpong</span>
              </a>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5 text-orange-600" />
                <span>Login Staf Internal</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 4. Main Page Dynamic Body */}
      <main className="flex-1 min-w-0">
        <Outlet />
      </main>

      {/* Continuous OJK Partner Marquee (Mounted above footer) */}
      <OjkPartnerMarquee />

      {/* 5. Company Showroom Footer - Solid Primary Warm Orange */}
      <footer className="bg-orange-600 dark:bg-orange-700 text-white pt-16 pb-20 sm:pb-8 transition-colors border-t border-orange-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-orange-500/50">
            {/* Column 1: Brand & Credibility */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-[12px] bg-white flex items-center justify-center text-orange-600 font-bold shadow-sm">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xl font-extrabold text-white font-heading tracking-tight block">
                    AutoMobil
                  </span>
                  <span className="text-[10px] text-orange-100 font-mono block font-medium uppercase tracking-wider">
                    Authorized Dealership
                  </span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-orange-50 mb-4">
                Penyedia kendaraan baru ATPM resmi dan unit bekas berkualitas standar inspeksi 160-titik. Pelayanan profesional, transparan, dan terpercaya untuk seluruh kebutuhan otomotif Anda.
              </p>
              <div className="flex items-center gap-2 text-xs font-semibold text-white bg-orange-700/80 border border-orange-400/50 px-3 py-1.5 rounded-[10px] w-fit shadow-xs">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                <span>Sertifikasi Mutu ISO 9001:2015</span>
              </div>
            </div>

            {/* Column 2: Showroom Catalog */}
            <div>
              <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider font-heading">
                Katalog &amp; Layanan
              </h4>
              <ul className="space-y-2.5 text-xs text-orange-100">
                <li>
                  <Link to="/showroom" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Mobil Baru ATPM Resmi</span>
                  </Link>
                </li>
                <li>
                  <Link to="/showroom?condition_type=CERTIFIED_PRE_OWNED" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Mobil Bekas Bersertifikat 160 Titik</span>
                  </Link>
                </li>
                <li>
                  <Link to="/test-drive" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Reservasi Test Drive</span>
                  </Link>
                </li>
                <li>
                  <Link to="/tukar-tambah" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Kalkulator Tukar Tambah</span>
                  </Link>
                </li>
                <li>
                  <Link to="/lacak-pesanan" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Lacak Pesanan SPK</span>
                  </Link>
                </li>
                <li>
                  <Link to="/simulasi-kredit" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Simulasi Kredit &amp; Angsuran</span>
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 opacity-60" />
                    <span>Komparasi Spesifikasi Unit</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Showroom Location (Kampus UNPAM Viktor) */}
            <div>
              <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider font-heading">
                Lokasi Showroom
              </h4>
              <ul className="space-y-3 text-xs text-orange-100">
                <li>
                  <a
                    href="https://maps.google.com/?q=Universitas+Pamulang+Kampus+Viktor"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 hover:text-white transition-colors group"
                    title="Buka rute di Google Maps"
                  >
                    <MapPin className="h-4 w-4 text-white shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                    <div>
                      <span className="font-bold text-white block">Kampus UNPAM Viktor</span>
                      <span className="leading-relaxed">Jl. Raya Puspitek No. 46, Buaran, Kec. Serpong, Kota Tangerang Selatan, Banten 15310</span>
                    </div>
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-white shrink-0" />
                  <span>Buka Setiap Hari: 08.30 – 20.00 WIB</span>
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>Stasiun Pengisian Daya EV 150kW Ultra-Fast</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>Garansi Resmi ATPM &amp; Bengkel Rekanan SPK</span>
                </li>
              </ul>
            </div>

            {/* Column 4: Hotline & Assistance */}
            <div>
              <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-wider font-heading">
                Bantuan &amp; Konsultasi
              </h4>
              <p className="text-xs text-orange-100 mb-3 leading-relaxed">
                Layanan informasi unit, simulasi kredit OTR, dan bantuan darurat jalan raya:
              </p>
              <div className="bg-orange-700/90 border border-orange-400/50 p-3 rounded-[12px] mb-3">
                <span className="text-[10px] text-orange-200 font-bold uppercase tracking-wider block font-mono">
                  Hotline Bebas Pulsa:
                </span>
                <span className="text-xl font-black text-white font-mono">
                  1500-888
                </span>
              </div>
              <Button
                size="sm"
                onClick={handleOpenWhatsApp}
                className="w-full bg-white hover:bg-orange-50 active:bg-orange-100 text-orange-700 font-bold rounded-[12px] text-xs h-10 flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-95"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span>Konsultasi via WhatsApp</span>
              </Button>
            </div>
          </div>

          {/* Bottom Copyright & Legal Links */}
          <div className="pt-6 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-orange-100">
            <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-6 text-center sm:text-left">
              <p>
                &copy; {new Date().getFullYear()} AutoMobil Dealership Systems. Seluruh Hak Cipta Dilindungi.
              </p>
              <div className="flex items-center gap-3 sm:gap-4 text-orange-200">
                <span className="hidden sm:inline" aria-hidden="true">&bull;</span>
                <Link to="/terms" className="hover:text-white underline underline-offset-4">
                  Syarat &amp; Ketentuan
                </Link>
                <span aria-hidden="true">&bull;</span>
                <Link to="/privacy" className="hover:text-white underline underline-offset-4">
                  Kebijakan Privasi
                </Link>
                <span aria-hidden="true">&bull;</span>
                <Link to="/login" className="hover:text-white flex items-center gap-1 font-semibold">
                  <LogIn className="h-3 w-3" />
                  <span>Login</span>
                </Link>
              </div>
            </div>

            {/* Explicit safe clearance buffer for floating AutoChat CTA and drawer */}
            <div className="hidden lg:block w-36 shrink-0" aria-hidden="true" />
          </div>
        </div>
      </footer>

      {/* Floating Compare Dock (When >= 1 vehicle selected) */}
      <CompareDock />

      {/* Floating AI Vehicle Assistant Drawer (Modul 12) */}
      <AiAssistantDrawer />
    </div>
  );
};
