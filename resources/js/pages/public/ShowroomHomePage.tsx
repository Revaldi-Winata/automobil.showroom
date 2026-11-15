import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicShowroomApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import {
  Car,
  Search,
  ShieldCheck,
  Zap,
  Calendar,
  Gauge,
  Fuel,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  PhoneCall,
  SlidersHorizontal,
  ChevronRight,
  Scale,
  Check,
} from 'lucide-react';
import { useCompare } from '../../context/CompareContext';

export const ShowroomHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [quickSearch, setQuickSearch] = useState('');
  const [quickBrand, setQuickBrand] = useState('');
  const [quickCategory, setQuickCategory] = useState('');

  const { addToCompare, removeFromCompare, isInCompare } = useCompare();

  // Fetch featured vehicles
  const { data: featuredData, isLoading: isLoadingFeatured } = useQuery({
    queryKey: ['public-featured-vehicles'],
    queryFn: () => publicShowroomApi.getFeaturedVehicles(6),
  });

  // Fetch filter metadata for quick dropdowns
  const { data: filterMeta } = useQuery({
    queryKey: ['public-filter-metadata'],
    queryFn: () => publicShowroomApi.getFilterMetadata(),
  });

  const featuredVehicles = featuredData?.data || [];
  const brands = filterMeta?.data?.brands || [];
  const categories = filterMeta?.data?.categories || ['SUV', 'MPV', 'Sedan', 'Hatchback', 'EV / Hybrid'];

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (quickSearch.trim()) params.set('q', quickSearch.trim());
    if (quickBrand) params.set('brand', quickBrand);
    if (quickCategory) params.set('category', quickCategory);
    navigate(`/showroom?${params.toString()}`);
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-20">
      {/* 1. Hero Showcase Section - Solid Slate-900 Without Gradients or Blobs */}
      <section className="bg-slate-900 border-b border-slate-800 text-white pt-16 pb-20 md:pt-20 md:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-orange-400 text-xs font-semibold">
              <ShieldCheck className="h-4 w-4 text-orange-500" />
              <span>Showroom Digital Otomotif Resmi &amp; Terverifikasi</span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight font-heading leading-tight text-white">
              Eksplorasi Mobil Impian Anda dengan{' '}
              <span className="text-orange-500">
                Transparansi Mutlak
              </span>
            </h1>

            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto">
              Temukan armada mobil baru ATPM resmi dan mobil bekas bersertifikasi uji inspeksi 160-titik. Jaminan bebas kecelakaan, cicilan ringan mulai 2.4%, dan layanan simulasi kredit transparan.
            </p>

            {/* Hero Quick Search Box */}
            <div className="pt-2 max-w-4xl mx-auto">
              <form
                onSubmit={handleQuickSearchSubmit}
                className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 sm:p-4 rounded-[20px] shadow-xl text-slate-800 dark:text-slate-100 flex flex-col md:flex-row items-center gap-3"
              >
                <div className="flex-1 w-full relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value)}
                    placeholder="Cari merek, tipe model, atau varian..."
                    className="pl-10 h-12 rounded-[14px] border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus-visible:ring-orange-500"
                  />
                </div>

                <div className="w-full md:w-48">
                  <select
                    value={quickBrand}
                    onChange={(e) => setQuickBrand(e.target.value)}
                    className="w-full h-12 px-3 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    <option value="">Semua Merek</option>
                    {brands.map((b: any) => (
                      <option key={b.id} value={b.name}>
                        {b.name} ({b.available_vehicles_count})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="w-full md:w-44">
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                    className="w-full h-12 px-3 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    <option value="">Semua Tipe Bodi</option>
                    {categories.map((cat: string) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="submit"
                  className="w-full md:w-auto h-12 px-6 rounded-[14px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <Search className="h-4 w-4" />
                  <span>Cari Unit</span>
                </Button>
              </form>
            </div>

            {/* Quick Metrics */}
            <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto text-left">
              <div className="border-l-2 border-orange-500 pl-4">
                <p className="text-2xl font-black font-mono text-white">100%</p>
                <p className="text-xs text-slate-300">Inspeksi Bebas Banjir &amp; Tabrakan</p>
              </div>
              <div className="border-l-2 border-orange-500 pl-4">
                <p className="text-2xl font-black font-mono text-white">2.4%</p>
                <p className="text-xs text-slate-300">Bunga Spesial Promo OTR</p>
              </div>
              <div className="border-l-2 border-orange-500 pl-4">
                <p className="text-2xl font-black font-mono text-white">3 Tahun</p>
                <p className="text-xs text-slate-300">Garansi Mesin &amp; Transmisi</p>
              </div>
              <div className="border-l-2 border-orange-500 pl-4">
                <p className="text-2xl font-black font-mono text-white">24 Jam</p>
                <p className="text-xs text-slate-300">Layanan Darurat Derek Gratis</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Inventory Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-widest mb-1">
              <Award className="h-4 w-4" />
              <span>Pilihan Terbaik Minggu Ini</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading">
              Unit Unggulan &amp; Siap Pakai
            </h2>
          </div>
          <Link
            to="/showroom"
            className="inline-flex items-center gap-1 text-sm font-bold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 transition-colors"
          >
            <span>Lihat Seluruh Katalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {isLoadingFeatured ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-96 rounded-[20px] bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : featuredVehicles.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 p-8">
            <Car className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-bold">Katalog Sedang Diperbarui</h3>
            <p className="text-sm text-slate-500 mt-1">Armada kendaraan baru akan segera tersedia di showroom.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredVehicles.map((car: any) => {
              const inCompare = isInCompare(car.id);

              return (
                <div
                  key={car.id}
                  className="group bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-orange-300 dark:hover:border-orange-800 transition-all duration-200 flex flex-col overflow-hidden"
                >
                  {/* Clean 16:10 Photo Aspect Container without gradient overlay */}
                  <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                    <img
                      src={car.primaryPhoto}
                      alt={car.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />

                    {/* Top Solid Badge Tags */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                        Ready Stock
                      </span>
                      {car.conditionType === 'BRAND_NEW' ? (
                        <span className="bg-orange-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                          Baru (ATPM)
                        </span>
                      ) : (
                        <span className="bg-slate-800 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                          Bekas 160-Titik
                        </span>
                      )}
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className="bg-slate-900/90 text-white text-[11px] font-mono font-bold px-2.5 py-1 rounded-full">
                        {car.manufactureYear}
                      </span>
                    </div>

                    {/* Bottom Specs Strip (Solid Background Pills) */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
                      <span className="px-2 py-1 rounded-[6px] bg-slate-900/80 text-white text-[11px] font-medium flex items-center gap-1">
                        <Fuel className="h-3 w-3 text-orange-400" />
                        {car.fuelType}
                      </span>
                      <span className="px-2 py-1 rounded-[6px] bg-slate-900/80 text-white text-[11px] font-medium flex items-center gap-1 font-mono">
                        <Gauge className="h-3 w-3 text-orange-400" />
                        {car.odometer ? `${car.odometer.toLocaleString('id-ID')} km` : 'Unit Baru'}
                      </span>
                    </div>
                  </div>

                  {/* Car Details Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-bold tracking-wider text-orange-600 dark:text-orange-400 uppercase font-mono">
                        {car.brand?.name || 'AutoMobil'} &bull; {car.category}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1 group-hover:text-orange-600 transition-colors line-clamp-1">
                        {car.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                        {car.variant || car.model} &bull; {car.transmission}
                      </p>
                    </div>

                    {/* Price & Action Row */}
                    <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-semibold">Harga OTR</p>
                        <p className="text-base font-black font-mono text-slate-900 dark:text-white">
                          Rp {Number(car.price).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (inCompare) {
                              removeFromCompare(car.id);
                            } else {
                              addToCompare(car);
                            }
                          }}
                          aria-label={`Bandingkan ${car.title}`}
                          className={`h-9 px-2.5 rounded-[10px] text-xs font-bold border transition-colors flex items-center gap-1 ${
                            inCompare
                              ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-600 dark:text-orange-400'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500 hover:text-orange-600'
                          }`}
                        >
                          {inCompare ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                          <span className="hidden sm:inline">{inCompare ? 'Dipilih' : 'Bandingkan'}</span>
                        </button>

                        <Link
                          to={`/showroom/${car.id}`}
                          className="h-9 px-3.5 rounded-[10px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1"
                        >
                          <span>Detail</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Three Pillars of Trust */}
      <section className="bg-slate-100 dark:bg-slate-900 py-16 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white font-heading">
              Standar Kualitas Tertinggi Industri Otomotif
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2">
              Kami mengutamakan ketenangan pikiran Anda dengan standar inspeksi dan jaminan mutu menyeluruh.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-slate-950 p-8 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-[14px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Inspeksi 160 Titik Komprehensif</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Setiap unit kendaraan melalui 160 poin uji ketat oleh teknisi bersertifikasi ATPM, mencakup rangka, mesin, kelistrikan, dan sistem keselamatan aktif.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-950 p-8 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-[14px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Garansi Mesin 3 Tahun &amp; Servis</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Nikmati perlindungan garansi mesin dan transmisi hingga 3 tahun / 100.000 KM, serta gratis jasa servis dan penggantian oli berkala di bengkel resmi kami.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-950 p-8 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="h-12 w-12 rounded-[14px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Proses Kredit Cepat 1x24 Jam</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Didukung oleh 11 lembaga pembiayaan dan asuransi terkemuka yang terdaftar dan diawasi oleh OJK. Persetujuan kilat, uang muka terjangkau, dan tenor hingga 5 tahun.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Test Drive Banner CTA - Clean Solid Slate Without Gradients */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-[24px] bg-slate-900 border border-slate-800 text-white p-8 sm:p-12 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-400 font-mono">
              Pengalaman Berkendara Nyata
            </span>
            <h2 className="text-2xl sm:text-3xl font-black font-heading leading-tight text-white">
              Ingin Merasakan Performa Mobil Impian Sebelum Membeli?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              Jadwalkan sesi uji kendara (Test Drive) dengan konsultan spesialis kami. Kami siap menghadirkan armada pilihan atau menyambut Anda langsung di showroom utama Kampus UNPAM Viktor.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
            <Link
              to="/showroom"
              className="px-6 py-3 rounded-[12px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-sm text-center shadow-xs transition-colors"
            >
              Pilih Mobil &amp; Booking
            </Link>
            <Link
              to="/kontak"
              className="px-6 py-3 rounded-[12px] bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-sm text-center transition-colors"
            >
              Hubungi Konsultan
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
