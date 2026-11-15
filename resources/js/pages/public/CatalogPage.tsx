import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicShowroomApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { TestDriveDialog } from '../../components/public/TestDriveDialog';
import {
  Car,
  Search,
  Fuel,
  Gauge,
  RotateCcw,
  LayoutGrid,
  List,
  ChevronRight,
  ShieldCheck,
  Calendar,
  Filter,
  X,
  CreditCard,
  Scale,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { useCompare } from '../../context/CompareContext';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();

  // Search & filter states
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedBrand, setSelectedBrand] = useState(searchParams.get('brand') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedCondition, setSelectedCondition] = useState(searchParams.get('condition_type') || '');
  const [selectedPlate, setSelectedPlate] = useState(searchParams.get('plate_policy') || '');
  const [selectedSort, setSelectedSort] = useState('latest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Test Drive Modal Dialog state
  const [testDriveOpen, setTestDriveOpen] = useState(false);
  const [selectedVehicleForDrive, setSelectedVehicleForDrive] = useState<any>(null);

  // Fetch filter metadata
  const { data: filterMetaData } = useQuery({
    queryKey: ['public-filter-metadata'],
    queryFn: () => publicShowroomApi.getFilterMetadata(),
  });

  // Fetch public vehicles
  const { data: catalogData, isLoading } = useQuery({
    queryKey: [
      'public-catalog',
      search,
      selectedBrand,
      selectedCategory,
      selectedCondition,
      selectedPlate,
      selectedSort,
    ],
    queryFn: () =>
      publicShowroomApi.getCatalog({
        q: search || undefined,
        brand: selectedBrand || undefined,
        category: selectedCategory || undefined,
        condition_type: selectedCondition || undefined,
        plate_policy: selectedPlate || undefined,
        sort: selectedSort,
        limit: 24,
      }),
  });

  const filterMeta = filterMetaData?.data || {};
  const brands = filterMeta.brands || [];
  const categories = filterMeta.categories || ['SUV', 'MPV', 'Sedan', 'Hatchback', 'EV / Hybrid'];
  const vehicles = catalogData?.data?.items || [];
  const meta = catalogData?.data?.meta || { total: 0 };

  const handleResetFilters = () => {
    setSearch('');
    setSelectedBrand('');
    setSelectedCategory('');
    setSelectedCondition('');
    setSelectedPlate('');
    setSelectedSort('latest');
    setSearchParams({});
  };

  const handleOpenTestDrive = (car: any) => {
    setSelectedVehicleForDrive(car);
    setTestDriveOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
      {/* Header Section */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800 mb-2">
            <ShieldCheck className="h-3.5 w-3.5 text-orange-600" />
            <span>Katalog Resmi Showroom AutoMobil</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading">
            Daftar Inventaris Kendaraan
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Seluruh unit telah melalui uji inspeksi kelayakan 160-titik, siap uji kendara, dan dilengkapi simulasi cicilan pembiayaan transparan.
          </p>
        </div>

        {/* Total Count, Mobile Filter Trigger & View Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="lg:hidden px-3.5 py-2 rounded-[12px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 shadow-xs"
          >
            <Filter className="h-4 w-4 text-orange-600" />
            <span>Filter ({mobileFilterOpen ? 'Tutup' : 'Buka'})</span>
          </button>

          <div className="text-xs font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-[12px]">
            Total: <span className="font-bold text-slate-900 dark:text-white">{meta.total} Unit Tersedia</span>
          </div>

          <div className="flex items-center border border-slate-200 dark:border-slate-800 rounded-[12px] p-1 bg-white dark:bg-slate-900">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-[8px] transition-colors ${
                viewMode === 'grid'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Tampilan Grid"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-[8px] transition-colors ${
                viewMode === 'list'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Tampilan List"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Catalog Layout (Sidebar + Vehicle Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Filter Sidebar - Responsive: Collapsible on < 1024px, Always Visible on Desktop */}
        <div
          className={`lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-5 shadow-xs space-y-6 lg:sticky lg:top-28 ${
            mobileFilterOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <SlidersHorizontal className="h-4 w-4 text-orange-600" />
              <span>Filter Showroom</span>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {/* Keyword Search */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Cari Cepat</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Model, varian, warna..."
                className="pl-9 h-10 text-xs rounded-[10px] border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 focus-visible:ring-orange-500"
              />
            </div>
          </div>

          {/* Merek Kendaraan */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Pabrikan / Merek</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 dark:text-slate-300"
            >
              <option value="">Semua Pabrikan</option>
              {brands.map((b: any) => (
                <option key={b.id} value={b.name}>
                  {b.name} ({b.available_vehicles_count})
                </option>
              ))}
            </select>
          </div>

          {/* Kategori Bodi */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tipe Bodi Kendaraan</label>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['', ...categories].map((cat, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border transition-all ${
                    selectedCategory === cat
                      ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-orange-300'
                  }`}
                >
                  {cat || 'Semua'}
                </button>
              ))}
            </div>
          </div>

          {/* Kondisi Mobil */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Kondisi Unit</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setSelectedCondition(selectedCondition === 'BRAND_NEW' ? '' : 'BRAND_NEW')}
                className={`py-1.5 px-2 rounded-[8px] text-[11px] font-semibold border text-center transition-all ${
                  selectedCondition === 'BRAND_NEW'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Baru (ATPM)
              </button>
              <button
                onClick={() => setSelectedCondition(selectedCondition === 'CERTIFIED_PRE_OWNED' ? '' : 'CERTIFIED_PRE_OWNED')}
                className={`py-1.5 px-2 rounded-[8px] text-[11px] font-semibold border text-center transition-all ${
                  selectedCondition === 'CERTIFIED_PRE_OWNED'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Bekas 160-Titik
              </button>
            </div>
          </div>

          {/* Kebijakan Plat DKI Ganjil / Genap */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Plat Ganjil / Genap (Jabodetabek)</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setSelectedPlate(selectedPlate === 'ODD' ? '' : 'ODD')}
                className={`py-1.5 px-2 rounded-[8px] text-[11px] font-semibold border text-center transition-all ${
                  selectedPlate === 'ODD'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Plat Ganjil
              </button>
              <button
                onClick={() => setSelectedPlate(selectedPlate === 'EVEN' ? '' : 'EVEN')}
                className={`py-1.5 px-2 rounded-[8px] text-[11px] font-semibold border text-center transition-all ${
                  selectedPlate === 'EVEN'
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Plat Genap
              </button>
            </div>
          </div>

          {/* Sorting Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Urutkan Berdasarkan</label>
            <select
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
              className="w-full h-10 px-3 rounded-[10px] border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-700 dark:text-slate-300"
            >
              <option value="latest">Terbaru Ditambahkan</option>
              <option value="price_asc">Harga Terendah &rarr; Tertinggi</option>
              <option value="price_desc">Harga Tertinggi &rarr; Terendah</option>
              <option value="year_desc">Tahun Pembuatan Terbaru</option>
              <option value="odometer_asc">Kilometer Terendah</option>
            </select>
          </div>
        </div>

        {/* Vehicles List / Grid Area */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-96 rounded-[20px] bg-slate-200 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : vehicles.length === 0 ? (
            <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 p-8">
              <Car className="h-14 w-14 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Tidak Ada Kendaraan Ditemukan</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Silakan sesuaikan kata kunci pencarian atau ubah kriteria filter untuk menemukan unit yang Anda cari.
              </p>
              <Button onClick={handleResetFilters} className="mt-5 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white text-xs">
                Reset Semua Filter
              </Button>
            </div>
          ) : viewMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((car: any) => {
                const estimatedMonthly = Math.round((Number(car.price) * 0.7 * 1.4) / 60);
                const inCompare = isInCompare(car.id);

                return (
                  <div
                    key={car.id}
                    className="group bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-orange-300 dark:hover:border-orange-800 transition-all duration-200 flex flex-col overflow-hidden"
                  >
                    {/* Clean 16:10 Photo Aspect without gradient overlays */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img
                        src={car.primaryPhoto}
                        alt={car.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="bg-emerald-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                          Tersedia
                        </span>
                        {car.conditionType === 'BRAND_NEW' ? (
                          <span className="bg-orange-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                            Baru (ATPM)
                          </span>
                        ) : (
                          <span className="bg-slate-800 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                            160-Titik
                          </span>
                        )}
                      </div>

                      <div className="absolute top-3 right-3">
                        <span className="bg-slate-900/90 text-white text-[11px] font-mono font-bold px-2.5 py-1 rounded-full">
                          {car.manufactureYear}
                        </span>
                      </div>

                      {/* Bottom Image Solid Badges */}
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

                    {/* Content */}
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

                      {/* Price & Actions */}
                      <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Harga Tunai OTR</p>
                          <p className="text-base font-black font-mono text-slate-900 dark:text-white">
                            Rp {Number(car.price).toLocaleString('id-ID')}
                          </p>
                          <p className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold mt-0.5">
                            Cicilan mulai Rp {estimatedMonthly.toLocaleString('id-ID')}/bln
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <Link
                            to={`/showroom/${car.id}`}
                            className="h-9 px-2 rounded-[10px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1 col-span-1"
                          >
                            <span>Detail</span>
                            <ChevronRight className="h-3 w-3" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              if (inCompare) {
                                removeFromCompare(car.id);
                              } else {
                                addToCompare({ ...car, brand: typeof car.brand === 'object' ? car.brand?.name || 'AutoMobil' : car.brand });
                              }
                            }}
                            className={`h-9 px-2 rounded-[10px] border text-xs font-bold transition-all flex items-center justify-center gap-1 col-span-1 ${
                              inCompare
                                ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-600 dark:text-orange-400'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500 hover:text-orange-600'
                            }`}
                          >
                            {inCompare ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
                            <span>{inCompare ? 'Banding' : 'Banding'}</span>
                          </button>

                          <button
                            onClick={() => handleOpenTestDrive(car)}
                            className="h-9 px-2 rounded-[10px] border border-slate-200 dark:border-slate-700 hover:border-orange-500 text-slate-700 dark:text-slate-300 hover:text-orange-600 text-xs font-bold transition-all flex items-center justify-center col-span-1"
                          >
                            Drive
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="space-y-4">
              {vehicles.map((car: any) => {
                const estimatedMonthly = Math.round((Number(car.price) * 0.7 * 1.4) / 60);
                const inCompare = isInCompare(car.id);

                return (
                  <div
                    key={car.id}
                    className="group bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-md hover:border-orange-300 dark:hover:border-orange-800 transition-all flex flex-col md:flex-row items-center gap-6"
                  >
                    <div className="w-full md:w-64 aspect-[16/10] rounded-[14px] overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 relative">
                      <img
                        src={car.primaryPhoto}
                        alt={car.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                        Ready
                      </span>
                    </div>

                    <div className="flex-1 space-y-2 w-full">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold tracking-wider text-orange-600 dark:text-orange-400 uppercase font-mono">
                          {car.brand?.name} &bull; {car.category}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">&bull;</span>
                        <span className="text-xs text-slate-500 font-mono">{car.manufactureYear}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-orange-600 transition-colors">
                        {car.title}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">{car.description}</p>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 pt-1">
                        <span className="flex items-center gap-1 font-mono">
                          <Gauge className="h-3.5 w-3.5 text-orange-600" />
                          {car.odometer ? `${car.odometer.toLocaleString('id-ID')} km` : 'Unit Baru'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Fuel className="h-3.5 w-3.5 text-orange-600" />
                          {car.fuelType}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <Car className="h-3.5 w-3.5 text-orange-600" />
                          {car.transmission}
                        </span>
                      </div>
                    </div>

                    <div className="w-full md:w-56 flex flex-col items-start md:items-end justify-between border-t md:border-t-0 md:border-l border-slate-100 dark:border-slate-800 pt-4 md:pt-0 md:pl-6 shrink-0">
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-semibold">Harga OTR</p>
                        <p className="text-lg font-black font-mono text-slate-900 dark:text-white">
                          Rp {Number(car.price).toLocaleString('id-ID')}
                        </p>
                        <p className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold mt-0.5">
                          Cicilan Rp {estimatedMonthly.toLocaleString('id-ID')}/bln
                        </p>
                      </div>

                      <div className="flex items-center gap-2 w-full mt-4">
                        <Link
                          to={`/showroom/${car.id}`}
                          className="flex-1 h-9 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1"
                        >
                          Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            if (inCompare) {
                              removeFromCompare(car.id);
                            } else {
                              addToCompare({ ...car, brand: typeof car.brand === 'object' ? car.brand?.name || 'AutoMobil' : car.brand });
                            }
                          }}
                          className={`h-9 px-2.5 rounded-[10px] border text-xs font-bold flex items-center justify-center ${
                            inCompare
                              ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-600'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-orange-500'
                          }`}
                          title="Bandingkan"
                        >
                          {inCompare ? <Check className="h-3.5 w-3.5" /> : <Scale className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          onClick={() => handleOpenTestDrive(car)}
                          className="h-9 px-3 rounded-[10px] border border-slate-200 dark:border-slate-700 hover:border-orange-500 text-xs font-bold"
                        >
                          Test Drive
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Test Drive Modal Dialog */}
      {selectedVehicleForDrive && (
        <TestDriveDialog
          open={testDriveOpen}
          onOpenChange={setTestDriveOpen}
          vehicle={selectedVehicleForDrive}
        />
      )}
    </div>
  );
};
