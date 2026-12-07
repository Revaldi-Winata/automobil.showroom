import React, { useEffect } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { Car, ArrowLeft, ShieldCheck } from 'lucide-react';

export const AuthLayout: React.FC = () => {
  const { theme } = useTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark');
    return () => {
      if (theme === 'dark') {
        root.classList.add('dark');
      }
    };
  }, [theme]);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#1C1917] grid grid-cols-1 lg:grid-cols-12">
      {/* LEFT: Dark Showroom Visual & Branding (Sticky, tetap saat kanan di-scroll) */}
      <div className="relative lg:col-span-6 min-h-[280px] lg:sticky lg:top-0 lg:h-screen bg-[#141210] text-white flex flex-col justify-between p-6 sm:p-10 overflow-hidden">
        <img
          src="/images/showroom/hyundai-ioniq5.jpg"
          alt="AutoMobil Showroom"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/70 to-[#141210]/45"
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-flush-orange-600 text-white">
              <Car className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-base sm:text-lg">
              Auto<span className="text-flush-orange-500">Mobil</span>
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Beranda
          </Link>
        </div>

        {/* Bottom Editorial Copy */}
        <div className="relative z-10 max-w-md space-y-3 pt-12 lg:pt-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-medium text-flush-orange-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Portal Pelanggan &amp; Staf
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.1]">
            Kelola Transaksi &amp; <span className="text-flush-orange-500">Servis Anda.</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
            Pantau status pesanan, jadwal servis bengkel, riwayat pembayaran, dan komunikasi
            langsung dengan tim AutoMobil.
          </p>
        </div>
      </div>

      {/* RIGHT: Clean Form Area with Geometric Decorations */}
      <div className="relative lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14 overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-55"
            style={{
              backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full border-[16px] border-flush-orange-500/15" />
          <div className="absolute -bottom-16 -left-16 h-52 w-52 rounded-full bg-flush-orange-400/12" />
          <div className="absolute top-20 left-12 h-20 w-20 rounded-2xl border-2 border-dashed border-stone-400/45 rotate-12" />
        </div>

        <div className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-stone-200 shadow-[0_12px_36px_rgba(28,25,23,0.06)] p-6 sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
