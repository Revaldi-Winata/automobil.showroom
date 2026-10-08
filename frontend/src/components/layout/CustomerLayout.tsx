import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Car, Phone, ShieldCheck, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const CustomerLayout: React.FC = () => {
  const location = useLocation();

  const navLinks = [
    { name: 'Beranda', path: '/' },
    { name: 'Katalog Mobil', path: '/catalog' },
    { name: 'Simulasi Kredit', path: '/credit-simulator' },
    { name: 'Jadwal Test Drive', path: '/test-drive' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Notification Bar */}
      <div className="bg-slate-900 text-slate-300 text-xs py-2 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-blue-400" /> +62 21 555-AUTO (2886)
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Authorized Multi-Brand Dealer & Service Center
            </span>
          </div>
          <div>
            <span>Senin - Sabtu: 08:00 - 18:00 WIB</span>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl text-blue-600 tracking-tight">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <Car className="w-5 h-5" />
            </div>
            <span>AutoMobil</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-sm font-medium transition-colors hover:text-blue-600 ${
                    isActive ? 'text-blue-600 font-semibold' : 'text-slate-600'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="outline" size="sm" className="gap-2">
                <UserIcon className="w-4 h-4" /> Masuk Staff / Customer
              </Button>
            </Link>
            <Link to="/backoffice">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                Backoffice Portal
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-bold text-lg text-white">
                <Car className="w-5 h-5 text-blue-400" />
                <span>AutoMobil IMS</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Platform Dealer Management System (IMS) terintegrasi untuk penjualan mobil baru, tukar tambah, simulasi kredit, dan bengkel servis resmi.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Layanan Kami</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/catalog" className="hover:text-white">Katalog Mobil Baru</Link></li>
                <li><Link to="/credit-simulator" className="hover:text-white">Kalkulator Simulasi Kredit</Link></li>
                <li><Link to="/test-drive" className="hover:text-white">Booking Test Drive</Link></li>
                <li><span className="text-slate-500">Layanan Bengkel & Service (Coming Soon)</span></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Portal Internal</h4>
              <ul className="space-y-2 text-xs">
                <li><Link to="/login" className="hover:text-white">Login Petugas Staff</Link></li>
                <li><Link to="/backoffice" className="hover:text-white">Dashboard Backoffice</Link></li>
                <li><a href="http://localhost:3000/api/docs" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Swagger API Documentation</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-white mb-3">Kontak & Lokasi</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Jl. Otomotif Raya Kav. 18, Jakarta Selatan<br />
                Email: support@automobil.local<br />
                Hotline: (021) 555-2886
              </p>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()} AutoMobil IMS. Project Pemrograman Web II - Kelompok 1.
          </div>
        </div>
      </footer>
    </div>
  );
};
