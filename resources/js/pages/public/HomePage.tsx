import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  BadgePercent,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '../../components/ui/button';

interface FeaturedCar {
  id: string;
  name: string;
  year: number;
  price: string;
  mileage: string;
  transmission: string;
  fuel: string;
  badge: string;
  image: string;
}

const featuredCars: FeaturedCar[] = [
  {
    id: '1',
    name: 'Hyundai Ioniq 5 Signature',
    year: 2023,
    price: 'Rp 645.000.000',
    mileage: '11.000 km',
    transmission: 'EV Single',
    fuel: 'Listrik',
    badge: 'Low KM',
    image: '/images/showroom/hyundai-ioniq5.jpg',
  },
  {
    id: '2',
    name: 'Toyota Innova Zenix Hybrid',
    year: 2024,
    price: 'Rp 568.000.000',
    mileage: '8.500 km',
    transmission: 'e-CVT',
    fuel: 'Hybrid',
    badge: 'Ready Stock',
    image: '/images/showroom/toyota-innova-zenix.jpg',
  },
  {
    id: '3',
    name: 'Honda HR-V SE',
    year: 2024,
    price: 'Rp 395.000.000',
    mileage: '9.200 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    badge: 'Certified',
    image: '/images/showroom/honda-hrv.jpg',
  },
  {
    id: '4',
    name: 'Toyota Fortuner 2.8 VRZ',
    year: 2023,
    price: 'Rp 585.000.000',
    mileage: '15.400 km',
    transmission: '6-Speed AT',
    fuel: 'Diesel',
    badge: 'Certified',
    image: '/images/showroom/toyota-fortuner.jpg',
  },
  {
    id: '5',
    name: 'Mitsubishi Xpander Ultimate',
    year: 2023,
    price: 'Rp 278.000.000',
    mileage: '18.100 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    badge: 'Ready Stock',
    image: '/images/showroom/mitsubishi-xpander.jpg',
  },
  {
    id: '6',
    name: 'Wuling Air EV Long Range',
    year: 2024,
    price: 'Rp 215.000.000',
    mileage: '4.300 km',
    transmission: 'EV Single',
    fuel: 'Listrik',
    badge: 'Low KM',
    image: '/images/showroom/wuling-air-ev.jpg',
  },
  {
    id: '7',
    name: 'Toyota Avanza 1.5 G',
    year: 2023,
    price: 'Rp 238.000.000',
    mileage: '21.000 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    badge: 'Ready Stock',
    image: '/images/showroom/toyota-avanza.jpg',
  },
  {
    id: '8',
    name: 'Honda Brio RS',
    year: 2024,
    price: 'Rp 212.000.000',
    mileage: '6.800 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    badge: 'Low KM',
    image: '/images/showroom/honda-brio.jpg',
  },
];

export const HomePage: React.FC = () => {
  const [catalogOffset, setCatalogOffset] = useState(0);
  const visibleCount = 3;
  const maxOffset = Math.max(0, featuredCars.length - visibleCount);
  const visibleCars = featuredCars.slice(catalogOffset, catalogOffset + visibleCount);
  return (
    <div className="pb-12">
      {/* FULL-SCREEN HERO SECTION */}
      <section className="relative min-h-screen pt-28 pb-16 px-4 sm:px-6 flex flex-col justify-between text-white overflow-hidden">
        <img
          src="/images/showroom/hyundai-ioniq5.jpg"
          alt="Showroom AutoMobil"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Subtle 29% overlay */}
        <div aria-hidden="true" className="absolute inset-0 bg-black/[0.40]" />

        <div />

        <div className="relative z-10 mx-auto max-w-6xl w-full flex flex-col lg:flex-row lg:items-end justify-between gap-10">
          <div className="max-w-xl space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-flush-orange-400 [-webkit-text-stroke:0.3px_rgba(20,18,16,0.4)]">
              AutoMobil Showroom
            </p>

            <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.03em] text-white leading-[1.06] [-webkit-text-stroke:0.6px_rgba(20,18,16,0.35)]">
              Mobil Pilihan,{' '}
              <span className="text-flush-orange-500">Kualitas Teruji.</span>
            </h1>

            <p className="text-sm sm:text-base text-white/95 leading-relaxed max-w-md [-webkit-text-stroke:0.3px_rgba(20,18,16,0.35)]">
              Inspeksi 150+ titik. Harga transparan. Siap test drive.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                asChild
                size="lg"
                className="group rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white px-7 h-11 text-sm font-medium transition-colors duration-200"
              >
                <Link to="/catalog" className="flex items-center gap-2">
                  Lihat Katalog
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full bg-transparent border-white/40 text-white hover:bg-black/20 hover:border-white/60 px-7 h-11 text-sm font-medium transition-colors duration-200"
              >
                <Link to="/financing">Simulasi Kredit</Link>
              </Button>
            </div>
          </div>

          {/* Minimalist Bottom-Right Spec Strip */}
          <div className="flex flex-wrap items-center gap-6 sm:gap-8 border-t lg:border-t-0 lg:border-l border-white/25 pt-5 lg:pt-0 lg:pl-8 text-xs text-white/90 [-webkit-text-stroke:0.25px_rgba(20,18,16,0.35)]">
            <div>
              <p className="text-lg font-semibold text-white tabular-nums">150+</p>
              <p className="text-white/80">Titik Inspeksi</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-white tabular-nums">100%</p>
              <p className="text-white/80">Bebas Tabrak &amp; Banjir</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-white tabular-nums">1 Tahun</p>
              <p className="text-white/80">Garansi Mesin</p>
            </div>
          </div>
        </div>
      </section>

      {/* SLOGAN STRIP ANTARA HERO & TENTANG SHOWROOM */}
      <section className="bg-[#141210] text-white py-10 px-4 sm:px-6 border-y border-white/10">
        <div className="mx-auto max-w-4xl text-center space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-flush-orange-400">
            Standar AutoMobil
          </p>
          <p className="text-xl sm:text-3xl font-semibold tracking-tight text-white">
            Bukan Sekadar Jual Beli — Kami Menjaga Kualitas Setiap Kilometer.
          </p>
        </div>
      </section>

      {/* NON-HERO SECTIONS WITH CLEAN GEOMETRIC BACKGROUND */}
      <div className="relative bg-[#FAFAF9] overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              backgroundImage: 'radial-gradient(#d6d3d1 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="absolute top-[38%] -right-16 h-56 w-56 rounded-full border-[14px] border-flush-orange-500/15" />
          <div className="absolute bottom-24 left-[8%] h-24 w-24 rounded-2xl border-2 border-dashed border-stone-300/80 rotate-12" />
          <div className="absolute bottom-16 right-[14%] h-10 w-10 rotate-45 bg-flush-orange-400/15" />
        </div>

        {/* TENTANG SHOWROOM (FULL-BLEED LEFT IMAGE) */}
        <section className="relative z-10 bg-transparent overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Full-to-left-edge image */}
            <div className="lg:col-span-6 min-h-[340px] lg:min-h-[520px] bg-stone-200">
              <img
                src="/storage/showroom/foto-showroom.jpg"
                alt="Showroom AutoMobil"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="lg:col-span-6 px-4 sm:px-8 lg:px-14 py-14 lg:py-20 flex flex-col justify-center max-w-2xl">
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
                    Tentang Showroom
                  </p>
                  <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-stone-900 leading-[1.12] mt-2">
                    Pengalaman Membeli Mobil yang Tenang &amp; Terukur.
                  </h2>
                </div>

                <div className="divide-y divide-stone-200 border-y border-stone-200">
                  <div className="py-4">
                    <h3 className="text-sm font-semibold text-stone-900">Kurasi Ketat</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Hanya unit dengan riwayat servis jelas dan kondisi bodi orisinal yang masuk showroom.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="text-sm font-semibold text-stone-900">Transparansi Penuh</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Laporan inspeksi 150+ titik dan dokumen kendaraan tersedia sebelum transaksi.
                    </p>
                  </div>
                  <div className="py-4">
                    <h3 className="text-sm font-semibold text-stone-900">Pendampingan Personal</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Tim sales membantu mulai dari konsultasi unit, simulasi kredit, hingga serah terima.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEPUTAR SHOWROOM / PROMO (PRIMARY COLOR SECTION) */}
        <section id="promo" className="relative z-10 bg-flush-orange-600 px-4 sm:px-6 py-16">
          <div className="mx-auto max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            {/* Left: Clean editorial text directly on primary background (no card) */}
            <div className="text-white space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                <BadgePercent className="h-3.5 w-3.5" />
                Program Pembiayaan
              </div>
              <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Bunga Ringan &amp; DP Mulai 15%
              </h3>
              <p className="text-sm text-white/90 leading-relaxed max-w-md">
                Proses persetujuan cepat dengan rekanan leasing resmi dan tenor hingga 5 tahun.
              </p>
              <a
                href="#kontak"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-white pt-1"
              >
                Tanya Simulasi
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>

            {/* Right: Contrasting dark card */}
            <div className="rounded-3xl bg-[#141210] text-white p-7 sm:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-flush-orange-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  Tukar Tambah
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                  Trade-In Mobil Lama Anda
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  Penaksiran harga transparan di showroom atau langsung di rumah Anda.
                </p>
              </div>
              <a
                href="#kontak"
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-flush-orange-400"
              >
                Ajukan Penaksiran
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </section>

        {/* KATALOG UNIT (2026 AESTHETIC GRID, NO IMAGE ZOOM) */}
        <section id="katalog" className="relative z-10 px-4 sm:px-6 pt-16">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
                  Koleksi Showroom
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-1.5">
                  Katalog Unit
                </h2>
              </div>
              <Button
                asChild
                variant="outline"
                className="rounded-full bg-white border-stone-200 text-stone-800 self-start sm:self-auto"
              >
                <Link to="/catalog">
                  Lihat Semua Unit
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {visibleCars.map((car) => (
                <Link
                  key={car.id}
                  to={`/catalog/${car.id}`}
                  className="group block rounded-[28px] bg-white p-3.5 border border-stone-200/75 shadow-[0_8px_30px_rgba(28,25,23,0.04)] transition-all duration-300 hover:border-stone-300 hover:shadow-[0_18px_40px_rgba(28,25,23,0.08)]"
                >
                  <div className="relative aspect-[16/10] rounded-2xl bg-stone-100 overflow-hidden">
                    <img
                      src={car.image}
                      alt={car.name}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#141210]/85 px-3 py-1 text-[11px] font-medium text-white">
                      {car.badge}
                    </span>
                  </div>

                  <div className="pt-4 pb-1.5 px-1.5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold tracking-tight text-stone-900 group-hover:text-flush-orange-600 transition-colors">
                          {car.name}
                        </h3>
                        <p className="text-sm font-semibold text-flush-orange-600 tabular-nums mt-0.5">
                          {car.price}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-700 group-hover:bg-flush-orange-600 group-hover:text-white transition-colors shrink-0">
                        Detail
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-stone-500 pt-2 border-t border-stone-100 tabular-nums">
                      <span>{car.year}</span>
                      <span>·</span>
                      <span>{car.mileage}</span>
                      <span>·</span>
                      <span>{car.fuel}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Carousel Controls (< >) */}
            <div className="mt-6 flex items-center justify-between">
              <span className="text-xs text-stone-500 tabular-nums">
                Menampilkan {catalogOffset + 1}–{Math.min(catalogOffset + visibleCount, featuredCars.length)} dari {featuredCars.length} unit
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Unit sebelumnya"
                  disabled={catalogOffset === 0}
                  onClick={() => setCatalogOffset((prev) => Math.max(0, prev - 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-stone-200 text-stone-800 disabled:opacity-35 hover:border-stone-400 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Unit berikutnya"
                  disabled={catalogOffset >= maxOffset}
                  onClick={() => setCatalogOffset((prev) => Math.min(maxOffset, prev + 1))}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-stone-200 text-stone-800 disabled:opacity-35 hover:border-stone-400 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* LAYANAN SHOWROOM (EDITORIAL LIST, DARK STONE BG) */}
        <section id="simulasi" className="relative z-10 bg-[#141210] text-white px-4 sm:px-6 py-20 mt-16">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-400">
                  Layanan Terpadu
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white mt-1.5">
                  Layanan Showroom
                </h2>
              </div>
              <p className="text-sm text-stone-400 max-w-sm">
                Dukungan penuh dari pemilihan unit hingga perawatan berkala.
              </p>
            </div>

            <div className="divide-y divide-white/10 border-y border-white/10">
              {[
                {
                  num: '01',
                  title: 'Pembelian Tunai & Kredit',
                  desc: 'Pilihan pembayaran fleksibel dengan proses verifikasi cepat dan rekanan leasing resmi.',
                },
                {
                  num: '02',
                  title: 'Komparasi Harga & Unit',
                  desc: 'Bandingkan spesifikasi, tahun, odometer, dan harga antar unit secara transparan.',
                },
                {
                  num: '03',
                  title: 'Test Drive di Showroom',
                  desc: 'Jadwalkan kunjungan untuk uji berkendara unit pilihan langsung di showroom kami.',
                },
                {
                  num: '04',
                  title: 'Servis, Bengkel & Sparepart',
                  desc: 'Perawatan berkala, pengecekan unit, dan penjualan suku cadang resmi.',
                },
                {
                  num: '05',
                  title: 'Trade-In Mobil Lama',
                  desc: 'Penaksiran harga transparan dan proses tukar tambah cepat dalam satu hari.',
                },
                {
                  num: '06',
                  title: 'Garansi & After-Sales',
                  desc: 'Garansi mesin 1 tahun, pengurusan dokumen STNK/BPKB, dan dukungan bengkel rekanan.',
                },
              ].map((srv) => (
                <div
                  key={srv.num}
                  className="group py-7 px-2 sm:px-4 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center transition-colors hover:bg-white/[0.04]"
                >
                  <span className="md:col-span-1 text-sm font-bold tracking-widest tabular-nums text-flush-orange-500">
                    {srv.num}
                  </span>
                  <h3 className="md:col-span-4 text-lg sm:text-xl font-semibold tracking-tight text-white group-hover:text-flush-orange-400 transition-colors">
                    {srv.title}
                  </h3>
                  <p className="md:col-span-6 text-sm text-stone-400 leading-relaxed">
                    {srv.desc}
                  </p>
                  <div className="md:col-span-1 flex md:justify-end">
                    <ArrowRight className="h-5 w-5 text-stone-500 group-hover:text-flush-orange-400 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PARTNER LEASING RESMI (3-ROW GRID WITH LARGE ICONS) */}
        <section id="partner" className="relative z-10 bg-white border-y border-stone-200 py-14 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-600">
                  Partner Leasing Resmi
                </p>
                <h2 className="text-2xl font-semibold tracking-tight text-stone-900 mt-1">
                  Rekanan Pembiayaan Terpercaya
                </h2>
              </div>
              <span className="text-xs text-stone-400">Terdaftar &amp; Diawasi OJK</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { code: 'BCA', file: 'bca.png', name: 'PT BCA Finance' },
                { code: 'MTF', file: 'Mandiri.png', name: 'PT Mandiri Tunas Finance' },
                { code: 'ADR', file: 'Adira Dinamika Multi.png', name: 'PT Adira Dinamika Multi Finance' },
                { code: 'CNAF', file: 'CIMB Niaga.jpg', name: 'PT CIMB Niaga Auto Finance' },
                { code: 'CLP', file: 'Clipan.png', name: 'PT Clipan Finance Indonesia' },
                { code: 'MYB', file: 'Maybank Indonesia.png', name: 'PT Maybank Indonesia Finance' },
                { code: 'OTO', file: 'Oto Multiartha.jpg', name: 'PT Oto Multiartha' },
                { code: 'FIF', file: 'Federal International.png', name: 'PT Federal International Finance' },
                { code: 'ACC', file: 'Astra Credit Companies.jpg', name: 'PT Astra Credit Companies' },
              ].map((p) => (
                <div
                  key={p.code}
                  className="flex items-center gap-4 rounded-2xl bg-stone-50 border border-stone-200/80 p-4"
                >
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white border border-stone-200 p-2 overflow-hidden">
                    <img
                      src={`/storage/logo-partner/${p.file}`}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span className="text-sm font-semibold text-stone-900 leading-snug">
                    {p.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CARD BESAR HUBUNGI SALES */}
        <section id="kontak" className="relative z-10 px-4 sm:px-6 pt-20">
          <div className="mx-auto max-w-6xl rounded-3xl bg-[#141210] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="relative z-10 max-w-xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-flush-orange-400">
                <Sparkles className="h-3.5 w-3.5" />
                Konsultasi Unit · Respon Cepat
              </div>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                Siap Menemukan Mobil yang Tepat?
              </h2>
              <p className="text-sm text-stone-300 leading-relaxed">
                Hubungi tim sales kami untuk cek ketersediaan unit, simulasi cicilan, atau
                jadwalkan test drive hari ini.
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
              <Button
                asChild
                size="lg"
                className="group rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white px-7 h-12 text-sm font-medium transition-colors"
              >
                <a
                  href="https://wa.me/6281234567890"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2"
                >
                  Hubungi Sales
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </a>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
