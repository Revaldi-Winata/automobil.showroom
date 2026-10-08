import React from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  ShieldCheck,
  Calculator,
  Calendar,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Wrench,
  Clock,
  Award,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export const LandingPage: React.FC = () => {
  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-300 border border-blue-500/30 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Dealer Otomotif Modern #1 Terpercaya
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
              Temukan Mobil Impian Anda dengan <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">Kemudahan Nyata</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
              AutoMobil menghadirkan ribuan pilihan kendaraan multi-brand terbaik dengan simulasi kredit transparan, appraisal tukar-tambah instan, dan jaminan servis bengkel resmi.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link to="/catalog">
                <Button size="lg" className="bg-blue-600 hover:bg-blue-500 text-white gap-2 font-semibold shadow-lg shadow-blue-600/30">
                  <Car className="w-5 h-5" /> Jelajahi Katalog Mobil
                </Button>
              </Link>
              <Link to="/credit-simulator">
                <Button size="lg" variant="outline" className="text-white border-slate-700 bg-slate-800/60 hover:bg-slate-700 gap-2">
                  <Calculator className="w-5 h-5" /> Hitung Simulasi Kredit
                </Button>
              </Link>
            </div>
          </div>

          {/* Quick Booking / Promo Card */}
          <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/10 shadow-2xl space-y-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-400" /> Booking Test Drive Instan
            </h2>
            <p className="text-sm text-slate-300">
              Rasakan langsung kenyamanan berkendara unit pilihan Anda. Dapatkan sesi test drive eksklusif didampingi Sales Executive kami.
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Unit selalu prima, disterilkan & bahan bakar terisi
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Pilihan jadwal fleksibel 7 hari seminggu
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Konsultasi gratis paket pembiayaan leasing
              </div>
            </div>
            <Link to="/test-drive" className="block">
              <Button className="w-full bg-white text-slate-900 hover:bg-slate-100 font-semibold gap-2">
                Pilih Jadwal Test Drive Sekarang <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Kenapa Memilih AutoMobil?</h2>
          <p className="text-sm text-slate-500 mt-2">
            Standar pelayanan komprehensif mulai dari pemilihan unit, administrasi kepemilikan, hingga garansi purna jual.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="hover:shadow-lg transition-shadow border-slate-200">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">100% Inspeksi Transparan</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Setiap unit melalui verifikasi 150+ titik standar pabrikan, bebas banjir, bebas tabrakan berat, serta odometer asli.
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-slate-200">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Calculator className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Simulasi Pembiayaan Terbuka</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Kalkulasi bunga, tenor 1–5 tahun, dan integrasi mitra leasing terpercaya (BCA Finance, Mandiri Tunas Finance) tanpa biaya tersembunyi.
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow border-slate-200">
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">Bengkel Resmi & Suku Cadang Asli</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dukungan purna jual dengan teknisi tersertifikasi, suku cadang original bergaransi, dan sistem riwayat servis digital.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Stats Counter */}
      <section className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-4xl font-extrabold text-blue-400">1.200+</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Unit Terjual</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold text-emerald-400">99.4%</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Kepuasan Pelanggan</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold text-amber-400">15 Menit</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Appraisal Trade-in</p>
          </div>
          <div>
            <p className="text-4xl font-extrabold text-purple-400">3 Tahun</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">Garansi Mesin & Transmisi</p>
          </div>
        </div>
      </section>
    </div>
  );
};
