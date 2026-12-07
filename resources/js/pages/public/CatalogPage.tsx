import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, RotateCcw, ShieldCheck, FileCheck2, Sparkles, Scale } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { usePublicVehicles } from '../../hooks/usePublicVehicles';

export interface CatalogVehicle {
  id: string;
  name: string;
  brand: string;
  category: 'SUV' | 'MPV' | 'EV' | 'City Car';
  year: number;
  price: number;
  priceFormatted: string;
  mileage: string;
  transmission: string;
  fuel: 'Bensin' | 'Diesel' | 'Hybrid' | 'Listrik';
  engineCapacity: string;
  seatCapacity: number;
  color: string;
  bpkbStatus: string;
  stnkStatus: string;
  badge: string;
  image: string;
  features: string[];
}

export const catalogVehicles: CatalogVehicle[] = [
  {
    id: '1',
    name: 'Hyundai Ioniq 5 Signature',
    brand: 'Hyundai',
    category: 'EV',
    year: 2023,
    price: 645000000,
    priceFormatted: 'Rp 645.000.000',
    mileage: '11.000 km',
    transmission: 'EV Single Speed',
    fuel: 'Listrik',
    engineCapacity: '72.6 kWh',
    seatCapacity: 5,
    color: 'Gravity Gold Matte',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Low KM',
    image: '/images/showroom/hyundai-ioniq5.jpg',
    features: ['Vision Roof', 'Bose 8-Speaker', 'V2L (Vehicle-to-Load)', '360° Camera', 'ADAS SmartSense'],
  },
  {
    id: '2',
    name: 'Toyota Innova Zenix Hybrid',
    brand: 'Toyota',
    category: 'MPV',
    year: 2024,
    price: 568000000,
    priceFormatted: 'Rp 568.000.000',
    mileage: '8.500 km',
    transmission: 'e-CVT',
    fuel: 'Hybrid',
    engineCapacity: '1.987 cc',
    seatCapacity: 7,
    color: 'Platinum White Pearl',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Ready Stock',
    image: '/images/showroom/toyota-innova-zenix.jpg',
    features: ['Toyota Safety Sense 3.0', 'Captain Seat + Ottoman', 'Panoramic Sunroof', 'Power Backdoor', 'Wireless Charger'],
  },
  {
    id: '3',
    name: 'Honda HR-V SE',
    brand: 'Honda',
    category: 'SUV',
    year: 2024,
    price: 395000000,
    priceFormatted: 'Rp 395.000.000',
    mileage: '9.200 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    engineCapacity: '1.498 cc',
    seatCapacity: 5,
    color: 'Sand Khaki Pearl',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Certified',
    image: '/images/showroom/honda-hrv.jpg',
    features: ['Panoramic Glass Roof', 'Honda Sensing', 'LaneWatch', 'Walk-Away Auto Lock', 'LED Sequential'],
  },
  {
    id: '4',
    name: 'Toyota Fortuner 2.8 VRZ',
    brand: 'Toyota',
    category: 'SUV',
    year: 2023,
    price: 585000000,
    priceFormatted: 'Rp 585.000.000',
    mileage: '15.400 km',
    transmission: '6-Speed AT',
    fuel: 'Diesel',
    engineCapacity: '2.755 cc',
    seatCapacity: 7,
    color: 'Attitude Black',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Certified',
    image: '/images/showroom/toyota-fortuner.jpg',
    features: ['360° Camera', 'Kick Sensor Power Backdoor', 'Wireless Charger', 'Paddle Shift', 'Cruise Control'],
  },
  {
    id: '5',
    name: 'Mitsubishi Xpander Ultimate',
    brand: 'Mitsubishi',
    category: 'MPV',
    year: 2023,
    price: 278000000,
    priceFormatted: 'Rp 278.000.000',
    mileage: '18.100 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    engineCapacity: '1.499 cc',
    seatCapacity: 7,
    color: 'Quartz White Pearl',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Ready Stock',
    image: '/images/showroom/mitsubishi-xpander.jpg',
    features: ['Electric Parking Brake', 'Cruise Control', '9" Head Unit', 'Keyless Entry', 'Dual SRS Airbags'],
  },
  {
    id: '6',
    name: 'Wuling Air EV Long Range',
    brand: 'Wuling',
    category: 'EV',
    year: 2024,
    price: 215000000,
    priceFormatted: 'Rp 215.000.000',
    mileage: '4.300 km',
    transmission: 'EV Single Speed',
    fuel: 'Listrik',
    engineCapacity: '26.7 kWh',
    seatCapacity: 4,
    color: 'Pristine White',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Low KM',
    image: '/images/showroom/wuling-air-ev.jpg',
    features: ['Dual 10.25" Screen', 'WIND Voice Command', 'IoV Remote Control', 'Electronic Parking Brake', 'IP67 Battery'],
  },
  {
    id: '7',
    name: 'Toyota Avanza 1.5 G',
    brand: 'Toyota',
    category: 'MPV',
    year: 2023,
    price: 238000000,
    priceFormatted: 'Rp 238.000.000',
    mileage: '21.000 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    engineCapacity: '1.496 cc',
    seatCapacity: 7,
    color: 'Silver Metallic',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Ready Stock',
    image: '/images/showroom/toyota-avanza.jpg',
    features: ['New Front-Wheel Drive', '9" Audio Display', 'Start/Stop Button', 'Digital AC', 'Hill Start Assist'],
  },
  {
    id: '8',
    name: 'Honda Brio RS',
    brand: 'Honda',
    category: 'City Car',
    year: 2024,
    price: 212000000,
    priceFormatted: 'Rp 212.000.000',
    mileage: '6.800 km',
    transmission: 'CVT',
    fuel: 'Bensin',
    engineCapacity: '1.199 cc',
    seatCapacity: 5,
    color: 'Phoenix Orange Pearl',
    bpkbStatus: 'BPKB Ready (In Hand)',
    stnkStatus: 'STNK Aktif',
    badge: 'Low KM',
    image: '/images/showroom/honda-brio.jpg',
    features: ['RS Aero Kit', 'LED Headlights', '7" Touchscreen', 'Smart Entry', 'ABS + EBD'],
  },
];

const categories = ['Semua', 'SUV', 'MPV', 'EV', 'City Car'] as const;
const fuels = ['Semua', 'Bensin', 'Hybrid', 'Listrik', 'Diesel'] as const;
const PAGE_SIZE = 5; // 1 Spotlight + 4 Grid per halaman

const formatMonthly = (price: number) => {
  const est = Math.round(((price * 0.8) * (1 + 0.065 * 5)) / 60 / 100000) / 10;
  return `Cicilan mulai Rp ${est.toFixed(1).replace('.', ',')} jt/bln`;
};

export const CatalogPage: React.FC = () => {
  const { data: vehicles = catalogVehicles } = usePublicVehicles();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof categories)[number]>('Semua');
  const [fuelFilter, setFuelFilter] = useState<(typeof fuels)[number]>('Semua');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = vehicles.filter((car) => {
      const matchSearch =
        !q ||
        car.name.toLowerCase().includes(q) ||
        car.brand.toLowerCase().includes(q) ||
        car.fuel.toLowerCase().includes(q);
      const matchCategory = category === 'Semua' || car.category === category;
      const matchFuel = fuelFilter === 'Semua' || car.fuel === fuelFilter;
      return matchSearch && matchCategory && matchFuel;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [vehicles, search, category, fuelFilter, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, category, fuelFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page]
  );

  const resetFilters = () => {
    setSearch('');
    setCategory('Semua');
    setFuelFilter('Semua');
    setSortBy('default');
    setPage(1);
  };

  return (
    <div className="bg-[#FAFAF9] pb-16">
      {/* HALF-SCREEN HERO (identik dengan WorkshopPage) */}
      <section className="relative h-[50vh] min-h-[420px] pt-28 pb-12 px-4 sm:px-6 flex items-end bg-[#141210] text-white overflow-hidden">
        <img
          src="/images/showroom/honda-hrv.jpg"
          alt="Katalog AutoMobil"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#141210] via-[#141210]/65 to-[#141210]/35"
        />

        <div className="relative z-10 mx-auto max-w-6xl w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-flush-orange-400">
              Koleksi Showroom
            </p>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-[-0.04em] leading-[1.02] text-white">
              Katalog Unit <span className="text-flush-orange-500">Pilihan.</span>
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              Temukan unit pilihan yang telah lulus inspeksi 150+ titik, lengkap dengan
              riwayat servis dan simulasi cicilan transparan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-200">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-flush-orange-400" />
              Inspeksi 150+ Titik
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5">
              <FileCheck2 className="h-3.5 w-3.5 text-flush-orange-400" />
              BPKB &amp; STNK Terverifikasi
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-flush-orange-600 text-white px-3.5 py-1.5 tabular-nums font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              {filtered.length} Unit Tersedia
            </span>
          </div>
        </div>
      </section>

      <div className="relative pt-12 px-4 sm:px-6 overflow-hidden">
        {/* Geometric Background Decorations */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
              backgroundSize: '22px 22px',
            }}
          />
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full border-[18px] border-flush-orange-500/15" />
          <div className="absolute top-[42%] -left-16 h-56 w-56 rounded-full bg-flush-orange-400/12" />
          <div className="absolute bottom-20 right-[12%] h-28 w-28 rounded-3xl border-2 border-dashed border-stone-400/45 rotate-12" />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl space-y-10">

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-stone-200">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#141210] text-white'
                      : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900 hover:border-stone-300'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari merek atau model..."
                className="pl-10 h-10 rounded-full bg-white border-stone-200 text-xs"
              />
            </div>

            <Select value={fuelFilter} onValueChange={(v) => setFuelFilter(v as typeof fuelFilter)}>
              <SelectTrigger className="h-10 sm:w-36 rounded-full bg-white border-stone-200 text-xs">
                <SelectValue placeholder="Bahan Bakar" />
              </SelectTrigger>
              <SelectContent>
                {fuels.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f === 'Semua' ? 'Semua BBM' : f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="h-10 sm:w-44 rounded-full bg-white border-stone-200 text-xs">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Urutan Default</SelectItem>
                <SelectItem value="price-asc">Harga Terendah</SelectItem>
                <SelectItem value="price-desc">Harga Tertinggi</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 2026 Editorial Bento Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-stone-200 p-12 text-center space-y-4">
            <p className="text-base font-semibold text-stone-900">
              Unit tidak ditemukan
            </p>
            <p className="text-xs text-stone-500">
              Coba ubah kata kunci pencarian atau pilih kategori lain.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              className="rounded-full"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Reset Filter
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Featured Spotlight Card (Unit Pertama di Halaman) */}
            {paginated[0] && (
              <Link
                to={`/catalog/${paginated[0].id}`}
                className="group grid grid-cols-1 lg:grid-cols-12 rounded-[32px] bg-[#141210] text-white overflow-hidden transition-colors hover:bg-[#1c1917]"
              >
                <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[380px] bg-stone-900 overflow-hidden">
                  <img
                    src={paginated[0].image}
                    alt={paginated[0].name}
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="h-full w-full object-cover object-center"
                  />
                  <span className="absolute top-5 left-5 inline-flex items-center rounded-full bg-flush-orange-600 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                    Spotlight · {paginated[0].badge}
                  </span>
                </div>

                <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-8">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-400">
                      {paginated[0].category} · {paginated[0].brand} · {paginated[0].year}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white leading-tight">
                      {paginated[0].name}
                    </h2>
                    <p className="text-2xl font-semibold text-flush-orange-400 tabular-nums">
                      {paginated[0].priceFormatted}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {paginated[0].features.slice(0, 3).map((f) => (
                        <span
                          key={f}
                          className="rounded-full bg-white/10 px-3 py-1 text-[11px] text-stone-200"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-white/10 flex items-center justify-between text-xs text-stone-300 tabular-nums">
                    <span>
                      {paginated[0].mileage} · {paginated[0].transmission} · {paginated[0].fuel}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white text-stone-900 px-4 py-2 font-semibold group-hover:bg-flush-orange-600 group-hover:text-white transition-colors">
                      Lihat Unit
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {/* 2-Column Editorial Magazine Grid */}
            {paginated.length > 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {paginated.slice(1).map((car) => (
                  <Link
                    key={car.id}
                    to={`/catalog/${car.id}`}
                    className="group block rounded-[28px] bg-white border border-stone-200/80 overflow-hidden transition-colors duration-200 hover:border-stone-900"
                  >
                    <div className="relative aspect-[16/9] bg-stone-100 overflow-hidden">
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
                      <span className="absolute top-4 left-4 inline-flex items-center rounded-full bg-[#141210]/85 px-3 py-1 text-[11px] font-medium text-white">
                        {car.badge}
                      </span>
                      <span className="absolute top-4 right-4 inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-stone-900 tabular-nums">
                        {car.year}
                      </span>
                    </div>

                    <div className="p-6 flex items-end justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                          {car.category} · {car.brand}
                        </p>
                        <h2 className="text-xl font-semibold tracking-tight text-stone-900 group-hover:text-flush-orange-600 transition-colors">
                          {car.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <span className="text-base font-semibold text-flush-orange-600 tabular-nums">
                            {car.priceFormatted}
                          </span>
                          <span className="text-xs text-stone-400 tabular-nums">
                            {car.mileage} · {car.fuel}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-stone-500 tabular-nums">
                          {formatMonthly(car.price)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/compare?unit=${car.id}`}
                          onClick={(e) => e.stopPropagation()}
                          title="Bandingkan unit"
                          className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 text-stone-600 hover:border-flush-orange-400 hover:text-flush-orange-600 transition-colors"
                        >
                          <Scale className="h-4 w-4" />
                        </Link>
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-stone-100 text-stone-900 group-hover:bg-flush-orange-600 group-hover:text-white transition-colors">
                          <ArrowUpRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pt-6 flex items-center justify-between border-t border-stone-200">
                <p className="text-xs text-stone-500 tabular-nums">
                  Halaman <span className="font-semibold text-stone-900">{page}</span> dari {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-white border border-stone-200 text-xs font-medium text-stone-700 disabled:opacity-40 hover:border-stone-400 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`h-9 w-9 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                        page === p
                          ? 'bg-[#141210] text-white'
                          : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-white border border-stone-200 text-xs font-medium text-stone-700 disabled:opacity-40 hover:border-stone-400 transition-colors"
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
