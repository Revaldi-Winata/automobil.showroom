import React from 'react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  MapPin,
  Phone,
  Clock,
  Zap,
  ShieldCheck,
  Navigation,
  Building,
  Car,
  Compass,
  MessageCircle,
} from 'lucide-react';

export const ShowroomLocatorPage: React.FC = () => {
  const showroomInfo = {
    name: 'AutoMobil Main Showroom Experience Center',
    city: 'Tangerang Selatan',
    address: 'Jl. Raya Puspitek No. 46, Buaran, Kec. Serpong, Kota Tangerang Selatan, Banten 15310 (Kampus UNPAM Viktor)',
    phone: '0800-1-AUTOMOBIL / (021) 7412-566',
    whatsapp: '6281200000000',
    hours: 'Senin – Minggu: 08.30 – 20.00 WIB (Buka Setiap Hari)',
    facilities: [
      'Area Display Unit Mobil Baru ATPM & Bekas 160-Titik',
      'Lintasan Uji Kendara (Test Drive Area)',
      'Stasiun Pengisian Daya EV Ultra-Fast 150kW',
      'VIP Customer & Negotiation Lounge',
      'Bengkel Resmi & Pelayanan Cepat (Fast-Lane Service)',
      'Konsultasi Simulasi Kredit & Trade-In Instan',
    ],
    mapQuery: 'Universitas+Pamulang+Kampus+Viktor',
  };

  const handleOpenWhatsApp = () => {
    window.open(
      `https://wa.me/${showroomInfo.whatsapp}?text=Halo%20AutoMobil,%20saya%20ingin%20berkunjung%20ke%20Showroom%20Kampus%20UNPAM%20Viktor`,
      '_blank'
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <MapPin className="h-3.5 w-3.5 text-orange-600" />
          <span>Lokasi Showroom Resmi</span>
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white font-heading">
          Showroom Utama AutoMobil
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Kunjungi showroom tunggal kami di Kampus UNPAM Viktor untuk melihat langsung seluruh armada fisik kendaraan, menikmati fasilitas konsultasi eksklusif, serta menjadwalkan sesi uji kendara privat.
        </p>
      </div>

      {/* Main Single Showroom Showcase Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[28px] overflow-hidden shadow-sm hover:border-orange-300 dark:hover:border-orange-800 transition-all">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
          {/* Left Details Column (7 cols) */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-mono">
                    Buka Hari Ini &bull; Siap Melayani
                  </span>
                </div>
                <Badge className="bg-orange-600 text-white font-mono text-xs px-3 py-1 font-bold">
                  SHOWROOM UTAMA TUNGGAL
                </Badge>
              </div>

              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-heading">
                  {showroomInfo.name}
                </h2>
                <p className="text-xs text-orange-600 dark:text-orange-400 font-mono font-semibold mt-1">
                  Pusat Kendaraan Resmi &bull; Serpong, Tangerang Selatan
                </p>
              </div>

              {/* Info Items */}
              <div className="space-y-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                  <MapPin className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block mb-0.5">Alamat Lengkap:</span>
                    <span className="leading-relaxed">{showroomInfo.address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                  <Clock className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block mb-0.5">Jam Operasional:</span>
                    <span>{showroomInfo.hours}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-[14px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                  <Phone className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block mb-0.5">Kontak &amp; Layanan Pelanggan:</span>
                    <span className="font-mono">{showroomInfo.phone}</span>
                  </div>
                </div>
              </div>

              {/* Facilities */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3 font-mono">
                  Fasilitas Unggulan Showroom:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {showroomInfo.facilities.map((fac, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 p-2.5 rounded-[10px] bg-orange-50/60 dark:bg-orange-950/30 text-slate-800 dark:text-slate-200 border border-orange-100 dark:border-orange-900/40"
                    >
                      <ShieldCheck className="h-4 w-4 text-orange-600 shrink-0" />
                      <span className="font-medium text-[11px] leading-tight">{fac}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${showroomInfo.mapQuery}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 h-12 rounded-[14px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <Navigation className="h-4 w-4" />
                <span>Buka Petunjuk Arah (Google Maps)</span>
              </a>
              <Button
                onClick={handleOpenWhatsApp}
                className="flex-1 h-12 rounded-[14px] bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Hubungi Konsultan Showroom</span>
              </Button>
            </div>
          </div>

          {/* Right Visual / Map Embed Preview Column (5 cols) */}
          <div className="lg:col-span-5 bg-slate-100 dark:bg-slate-800/80 p-6 sm:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase font-mono">Peta Lokasi</span>
                <span className="text-[11px] text-orange-600 font-semibold flex items-center gap-1">
                  <Compass className="h-3.5 w-3.5" />
                  GPS Terverifikasi
                </span>
              </div>

              {/* Map Preview Graphic */}
              <div className="rounded-[20px] overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-xs">
                <div className="h-16 w-16 mx-auto rounded-full bg-orange-100 dark:bg-orange-950 flex items-center justify-center text-orange-600">
                  <Building className="h-8 w-8" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    Kampus UNPAM Viktor
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Jl. Raya Puspitek No. 46, Buaran, Serpong, Tangerang Selatan
                  </p>
                </div>
                <div className="pt-2">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${showroomInfo.mapQuery}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 hover:text-orange-700 underline underline-offset-4"
                  >
                    <span>Buka Tampilan Satelit &amp; Rute</span>
                    <Navigation className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Transit & Access Tips */}
              <div className="p-4 rounded-[16px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                <span className="font-bold text-slate-900 dark:text-white block font-mono text-[11px] uppercase">
                  Aksesibilitas &amp; Parkir:
                </span>
                <ul className="space-y-1.5 list-disc list-inside text-[11px]">
                  <li>5 menit dari Pintu Tol Serpong - BSD</li>
                  <li>Tersedia area parkir pengunjung luas &amp; gratis</li>
                  <li>Disediakan spot pengisian daya mobil listrik (EV Charger)</li>
                </ul>
              </div>
            </div>

            <div className="pt-6 text-center text-slate-400 text-[11px]">
              Kenyamanan dan kepuasan Anda adalah prioritas utama kami.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
