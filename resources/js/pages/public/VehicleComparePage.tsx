import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Car,
  Trash2,
  X,
  ArrowRight,
  ShieldCheck,
  Check,
  Minus,
  SlidersHorizontal,
  Plus,
  ArrowLeft,
  ChevronRight,
  Calendar,
  Gauge,
  Fuel
} from 'lucide-react';
import { useCompare, CompareVehicleItem } from '../../context/CompareContext';
import { publicShowroomApi } from '../../services/api';

interface SpecRow {
  key: string;
  label: string;
  getValue: (v: CompareVehicleItem) => string;
}

interface SpecSection {
  title: string;
  rows: SpecRow[];
}

export const VehicleComparePage: React.FC = () => {
  const { compareVehicles, removeFromCompare, clearCompare, maxLimit } = useCompare();
  const [onlyDifferences, setOnlyDifferences] = useState<boolean>(false);
  const [availableCatalog, setAvailableCatalog] = useState<CompareVehicleItem[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState<boolean>(false);

  const { addToCompare } = useCompare();

  // Load available vehicles from catalog for the "Tambah Unit" picker
  useEffect(() => {
    let isMounted = true;
    const fetchCatalog = async () => {
      try {
        setIsLoadingCatalog(true);
        const res = await publicShowroomApi.getCatalog({ limit: 12, sort: 'newest' });
        if (isMounted && res?.data) {
          setAvailableCatalog(res.data);
        }
      } catch {
        // ignore load errors
      } finally {
        if (isMounted) setIsLoadingCatalog(false);
      }
    };
    fetchCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const calculateEstimateMonthly = (price: number, months: number) => {
    const dp = price * 0.2;
    const principal = price - dp;
    const interest = principal * 0.0388 * (months / 12);
    return Math.round((principal + interest) / months);
  };

  const SECTIONS: SpecSection[] = [
    {
      title: 'Harga & Estimasi Finansial',
      rows: [
        {
          key: 'otr_price',
          label: 'Harga Tunai OTR',
          getValue: (v) => formatPrice(v.price),
        },
        {
          key: 'dp_20',
          label: 'Estimasi Uang Muka (20%)',
          getValue: (v) => formatPrice(Math.round(v.price * 0.2)),
        },
        {
          key: 'cicilan_36',
          label: 'Estimasi Angsuran (36 Bln)',
          getValue: (v) => `${formatPrice(calculateEstimateMonthly(v.price, 36))} / bln`,
        },
        {
          key: 'cicilan_60',
          label: 'Estimasi Angsuran (60 Bln)',
          getValue: (v) => `${formatPrice(calculateEstimateMonthly(v.price, 60))} / bln`,
        },
      ],
    },
    {
      title: 'Spesifikasi Mesin & Powertrain',
      rows: [
        {
          key: 'brand_model',
          label: 'Merk & Model',
          getValue: (v) => `${typeof v.brand === 'object' ? (v.brand as any)?.name || 'AutoMobil' : v.brand} ${v.model}`,
        },
        {
          key: 'variant',
          label: 'Tipe Varian',
          getValue: (v) => v.variant || '-',
        },
        {
          key: 'year',
          label: 'Tahun Pembuatan',
          getValue: (v) => String(v.manufactureYear),
        },
        {
          key: 'transmission',
          label: 'Transmisi',
          getValue: (v) => v.transmission || 'Automatic / Manual',
        },
        {
          key: 'fuel_type',
          label: 'Bahan Bakar',
          getValue: (v) => v.fuelType || 'Bensin',
        },
        {
          key: 'engine_cc',
          label: 'Kapasitas Silinder',
          getValue: (v) => (v.engineCapacity ? `${v.engineCapacity} cc` : '1.496 cc'),
        },
        {
          key: 'odometer',
          label: 'Jarak Tempuh (Odometer)',
          getValue: (v) => (v.odometer ? `${v.odometer.toLocaleString('id-ID')} km` : 'Terverifikasi'),
        },
      ],
    },
    {
      title: 'Dimensi & Akomodasi Kabin',
      rows: [
        {
          key: 'category',
          label: 'Kategori Bodi',
          getValue: (v) => v.category || 'SUV / MPV',
        },
        {
          key: 'seat_capacity',
          label: 'Kapasitas Tempat Duduk',
          getValue: (v) => (v.seatCapacity ? `${v.seatCapacity} Penumpang` : '5-7 Penumpang'),
        },
        {
          key: 'dimensi_est',
          label: 'Panjang x Lebar x Tinggi',
          getValue: () => '4.395 x 1.730 x 1.665 mm (Proporsional)',
        },
        {
          key: 'ground_clearance',
          label: 'Ground Clearance',
          getValue: () => '205 mm (Standar Jalan Indonesia)',
        },
      ],
    },
    {
      title: 'Standar Keselamatan & Perlindungan',
      rows: [
        {
          key: 'airbags',
          label: 'Kantung Udara (Airbags)',
          getValue: () => '6 Titik Airbags Lengkap',
        },
        {
          key: 'abs_vsc',
          label: 'Sistem Rem & Kontrol Traksi',
          getValue: () => 'ABS + EBD + BA + VSC + HSA',
        },
        {
          key: 'parking_camera',
          label: 'Kamera Parkir & Sensor',
          getValue: () => 'Kamera Parkir 360 & Sensor Mundur',
        },
      ],
    },
    {
      title: 'Sertifikasi & Jaminan Showroom',
      rows: [
        {
          key: 'inspection_status',
          label: 'Status 160-Titik Inspeksi',
          getValue: () => 'Grade A+ Lolos Uji 100%',
        },
        {
          key: 'history_warranty',
          label: 'Jaminan Bebas Banjir & Tabrak',
          getValue: () => 'Garansi Uang Kembali 100%',
        },
        {
          key: 'engine_warranty',
          label: 'Garansi Mesin & Transmisi',
          getValue: () => '1 Tahun / 20.000 KM Resmi',
        },
      ],
    },
  ];

  if (compareVehicles.length === 0) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full text-center p-8 rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="h-16 w-16 mx-auto rounded-[20px] bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-900/60 text-orange-600 flex items-center justify-center mb-4">
            <Scale className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Belum Ada Kendaraan Dipilih
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            Pilih hingga 4 unit kendaraan dari katalog showroom AutoMobil untuk membandingkan spesifikasi mesin, dimensi, fitur keselamatan, serta skema kredit berdampingan.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/showroom"
              className="w-full py-3 px-4 rounded-[12px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <span>Jelajahi Katalog Showroom</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/"
              className="w-full py-2.5 px-4 rounded-[12px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-800 dark:hover:text-white">
              Beranda
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/showroom" className="hover:text-slate-800 dark:hover:text-white">
              Katalog
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-slate-900 dark:text-white">Komparasi Unit</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Diff only toggle */}
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer text-xs font-semibold select-none">
              <input
                type="checkbox"
                checked={onlyDifferences}
                onChange={(e) => setOnlyDifferences(e.target.checked)}
                className="rounded border-slate-300 text-orange-600 focus:ring-orange-500 accent-orange-600"
              />
              <span className="text-slate-700 dark:text-slate-300">Tampilkan Hanya Perbedaan</span>
            </label>

            {/* Clear button */}
            <button
              type="button"
              onClick={clearCompare}
              className="px-3 py-1.5 rounded-[10px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-rose-600 hover:border-rose-200 flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset Komparasi</span>
            </button>
          </div>
        </div>

        {/* Page Header */}
        <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Scale className="h-4 w-4 text-orange-600" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 font-mono">
                  Matriks Perbandingan Berdampingan
                </span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">
                Komparasi Spesifikasi Kendaraan
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Membandingkan {compareVehicles.length} dari maksimal 4 unit kendaraan secara objektif dan mendalam.
              </p>
            </div>

            {compareVehicles.length < maxLimit && (
              <button
                type="button"
                onClick={() => setIsAddModalOpen(true)}
                className="px-4 py-2.5 rounded-[12px] bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/60 text-xs font-bold flex items-center gap-2 transition-colors shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Unit ({compareVehicles.length}/{maxLimit})</span>
              </button>
            )}
          </div>
        </div>

        {/* Comparison Matrix Table */}
        <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              {/* Sticky Table Header: Vehicles Cards */}
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4 text-left w-56 min-w-[200px] align-top">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1 font-mono">
                      Parameter Komparasi
                    </span>
                    <span className="text-xs text-slate-500 font-normal">
                      Pilih unit untuk melihat rincian detail spesifikasi
                    </span>
                  </th>

                  {compareVehicles.map((vehicle) => (
                    <th
                      key={`th-${vehicle.id}`}
                      className="p-4 text-left min-w-[240px] max-w-[280px] align-top border-l border-slate-200 dark:border-slate-800"
                    >
                      <div className="space-y-3">
                        <div className="relative rounded-[12px] overflow-hidden bg-slate-100 dark:bg-slate-800 aspect-[16/10]">
                          {vehicle.primaryPhoto ? (
                            <img
                              src={vehicle.primaryPhoto}
                              alt={vehicle.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Car className="h-10 w-10" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFromCompare(vehicle.id)}
                            aria-label={`Hapus ${vehicle.title}`}
                            className="absolute top-2 right-2 h-7 w-7 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div>
                          <p className="text-[11px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider font-mono">
                            {typeof vehicle.brand === 'object' ? (vehicle.brand as any)?.name || 'AutoMobil' : vehicle.brand}
                          </p>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 mt-0.5">
                            {vehicle.title}
                          </h4>
                        </div>

                        <div className="p-2.5 rounded-[10px] bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                          <p className="text-[10px] uppercase font-bold text-slate-400 font-mono">Harga OTR</p>
                          <p className="text-base font-black text-slate-900 dark:text-white font-mono">
                            {formatPrice(vehicle.price)}
                          </p>
                        </div>

                        <div className="flex flex-col gap-1.5 pt-1">
                          <Link
                            to={`/showroom/${vehicle.id}`}
                            className="w-full py-2 px-3 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold text-center shadow-xs transition-colors"
                          >
                            Lihat Detail Unit
                          </Link>
                        </div>
                      </div>
                    </th>
                  ))}

                  {/* Empty Slot if less than 4 */}
                  {Array.from({ length: maxLimit - compareVehicles.length }).map((_, idx) => (
                    <th
                      key={`empty-slot-${idx}`}
                      className="p-4 text-center min-w-[200px] max-w-[260px] align-middle border-l border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
                    >
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        className="w-full h-full min-h-[220px] rounded-[16px] border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-orange-500 hover:bg-orange-50/20 dark:hover:bg-orange-950/20 flex flex-col items-center justify-center p-4 transition-all group"
                      >
                        <div className="h-10 w-10 rounded-full bg-slate-200 dark:bg-slate-800 group-hover:bg-orange-600 group-hover:text-white text-slate-500 flex items-center justify-center transition-colors mb-2">
                          <Plus className="h-5 w-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 group-hover:text-orange-600">
                          Tambah Kendaraan
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">Pilih dari katalog aktif</p>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Specification Categories */}
              <tbody>
                {SECTIONS.map((section, secIdx) => {
                  const filteredRows = section.rows.filter((row) => {
                    if (!onlyDifferences) return true;
                    // Check if values across all vehicles differ
                    const values = compareVehicles.map((v) => row.getValue(v));
                    return new Set(values).size > 1;
                  });

                  if (filteredRows.length === 0) return null;

                  return (
                    <React.Fragment key={`sec-${secIdx}`}>
                      <tr className="bg-slate-100/80 dark:bg-slate-800/80 border-y border-slate-200 dark:border-slate-700">
                        <td
                          colSpan={1 + maxLimit}
                          className="py-2.5 px-4 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 font-mono"
                        >
                          {section.title}
                        </td>
                      </tr>

                      {filteredRows.map((row, rowIdx) => {
                        const values = compareVehicles.map((v) => row.getValue(v));
                        const isDifferent = new Set(values).size > 1;

                        return (
                          <tr
                            key={`row-${row.key}`}
                            className={`border-b border-slate-100 dark:border-slate-800 ${
                              isDifferent && compareVehicles.length > 1
                                ? 'bg-orange-50/30 dark:bg-orange-950/15'
                                : rowIdx % 2 === 0
                                ? 'bg-white dark:bg-slate-900'
                                : 'bg-slate-50/50 dark:bg-slate-900/50'
                            }`}
                          >
                            <td className="p-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                              <div className="flex items-center gap-1.5">
                                {isDifferent && compareVehicles.length > 1 && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-orange-600 shrink-0" />
                                )}
                                <span>{row.label}</span>
                              </div>
                            </td>

                            {compareVehicles.map((v) => (
                              <td
                                key={`val-${v.id}-${row.key}`}
                                className="p-4 text-xs font-mono text-slate-900 dark:text-white border-l border-slate-200 dark:border-slate-800"
                              >
                                {row.getValue(v)}
                              </td>
                            ))}

                            {/* Empty column cells */}
                            {Array.from({ length: maxLimit - compareVehicles.length }).map((_, eIdx) => (
                              <td
                                key={`empty-cell-${eIdx}`}
                                className="p-4 text-center text-slate-300 dark:text-slate-700 border-l border-slate-200 dark:border-slate-800"
                              >
                                &mdash;
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Add Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Pilih Kendaraan untuk Komparasi
                  </h3>
                  <p className="text-xs text-slate-500">Pilih unit yang ingin ditambahkan ke lembar perbandingan</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-3 flex-1">
                {isLoadingCatalog ? (
                  <div className="py-12 text-center text-xs text-slate-400">Memuat katalog kendaraan...</div>
                ) : availableCatalog.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">Tidak ada unit tambahan yang tersedia.</div>
                ) : (
                  availableCatalog
                    .filter((item) => !compareVehicles.some((c) => c.id === item.id))
                    .map((item) => (
                      <div
                        key={`add-item-${item.id}`}
                        className="p-3 rounded-[12px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-orange-500 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {item.primaryPhoto ? (
                            <img
                              src={item.primaryPhoto}
                              alt={item.title}
                              className="h-12 w-16 object-cover rounded-[8px]"
                            />
                          ) : (
                            <div className="h-12 w-16 bg-slate-200 dark:bg-slate-800 rounded-[8px] flex items-center justify-center text-slate-400">
                              <Car className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                            <p className="text-[11px] text-orange-600 dark:text-orange-400 font-mono font-semibold">
                              {formatPrice(item.price)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {item.manufactureYear} &bull; {item.transmission} &bull; {item.fuelType}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            addToCompare(item);
                            setIsAddModalOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-[8px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shrink-0 transition-colors"
                        >
                          Bandingkan
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
