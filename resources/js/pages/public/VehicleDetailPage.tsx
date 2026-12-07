import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  FileCheck2,
  Calculator,
  Calendar,
  Gauge,
  Fuel,
  Cog,
  Users,
  Palette,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { NumericInput } from '../../components/ui/numeric-input';
import { catalogVehicles } from './CatalogPage';
import { usePublicVehicles } from '../../hooks/usePublicVehicles';
import { useAuth } from '../../context/AuthContext';

const inspectionCategories = [
  { code: 'CHASSIS_VIN_STAMP', label: 'Rangka & Nomor Mesin (VIN)', status: 'Lulus' },
  { code: 'BODY_EXTERIOR', label: 'Bodi & Eksterior', status: 'Lulus' },
  { code: 'INTERIOR_CABIN', label: 'Interior & Kabin', status: 'Lulus' },
  { code: 'ENGINE_BAY', label: 'Ruang Mesin & Transmisi', status: 'Lulus' },
  { code: 'SUSPENSION_BRAKE', label: 'Suspensi & Pengereman', status: 'Lulus' },
  { code: 'ELECTRICAL_KEYS', label: 'Kelistrikan & Kunci', status: 'Lulus' },
];

const tenors = [12, 24, 36, 48, 60] as const;

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data: vehicles = catalogVehicles } = usePublicVehicles();
  const vehicle = useMemo(
    () => vehicles.find((v) => v.id === id) ?? vehicles[0],
    [id, vehicles]
  );

  const defaultDp = Math.round(vehicle.price * 0.2);
  const [dpInput, setDpInput] = useState(String(defaultDp));
  const [tenor, setTenor] = useState<number>(36);

  const monthlyInstallment = useMemo(() => {
    const dp = Math.min(Math.max(Number(dpInput) || 0, 0), vehicle.price);
    const principal = Math.max(vehicle.price - dp, 0);
    const annualRate = 0.065; // 6.5% flat/tahun estimasi
    const totalInterest = principal * annualRate * (tenor / 12);
    return Math.round((principal + totalInterest) / tenor);
  }, [dpInput, tenor, vehicle.price]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="relative bg-[#FAFAF9] pt-28 pb-20 px-4 sm:px-6 overflow-hidden">
      {/* Geometric Background Decorations (posisi unik untuk halaman detail) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-70"
          style={{
            backgroundImage: 'radial-gradient(#d6d3d1 1.25px, transparent 1.25px)',
            backgroundSize: '20px 20px',
          }}
        />
        {/* Bunderan bolong & full */}
        <div className="absolute top-20 -left-24 h-72 w-72 rounded-full border-[18px] border-stone-900/10" />
        <div className="absolute top-[44%] -right-20 h-60 w-60 rounded-full border-[16px] border-flush-orange-500/20" />
        <div className="absolute bottom-16 left-[20%] h-48 w-48 rounded-full bg-flush-orange-400/15" />
        <div className="absolute top-32 right-[16%] h-16 w-16 rounded-full bg-flush-orange-500/20" />
        {/* Kotak putus-putus */}
        <div className="absolute top-[26%] left-[10%] h-24 w-24 rounded-3xl border-2 border-dashed border-flush-orange-500/35 -rotate-12" />
        <div className="absolute bottom-[24%] right-[12%] h-28 w-28 rounded-3xl border-2 border-dashed border-stone-400/50 rotate-12" />
        {/* Garis panjang & putus-putus */}
        <div className="absolute top-0 left-1/3 h-full w-px bg-stone-300/60" />
        <div className="absolute top-0 right-1/4 h-full border-l border-dashed border-stone-300/70" />
        <div className="absolute top-64 inset-x-0 border-t border-dashed border-stone-300/75" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <Link to="/catalog" className="inline-flex items-center gap-1.5 hover:text-stone-900 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Katalog
          </Link>
          <span>/</span>
          <span className="text-stone-900 font-medium">{vehicle.name}</span>
        </div>

        {/* 2026 Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 pb-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flush-orange-600">
              {vehicle.category} · {vehicle.brand} · {vehicle.year}
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-stone-900">
              {vehicle.name}
            </h1>
          </div>
          <div className="lg:text-right">
            <p className="text-xs text-stone-500">Harga Cash</p>
            <p className="text-2xl sm:text-3xl font-semibold text-flush-orange-600 tabular-nums">
              {vehicle.priceFormatted}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Photo, Features, Inspection & Legal */}
          <div className="lg:col-span-7 space-y-6">
            <div className="relative aspect-[16/9] rounded-[32px] bg-stone-100 overflow-hidden border border-stone-200">
              <img
                src={vehicle.image}
                alt={vehicle.name}
                className="h-full w-full object-cover object-center"
              />
              <span className="absolute top-4 left-4 inline-flex items-center rounded-full bg-[#141210]/85 px-3.5 py-1.5 text-xs font-medium text-white">
                {vehicle.badge}
              </span>
              <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-1.5 text-xs font-medium text-stone-900 tabular-nums">
                <span>{vehicle.mileage}</span>
                <span>·</span>
                <span>{vehicle.transmission}</span>
                <span>·</span>
                <span>{vehicle.fuel}</span>
              </div>
            </div>

            {/* Fitur Unggulan */}
            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
              <h2 className="text-base font-semibold text-stone-900">Fitur Unggulan Unit</h2>
              <div className="flex flex-wrap gap-2">
                {vehicle.features.map((feat) => (
                  <span
                    key={feat}
                    className="inline-flex items-center gap-1.5 rounded-full bg-stone-50 border border-stone-200 px-3.5 py-1.5 text-xs font-medium text-stone-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-flush-orange-600" />
                    {feat}
                  </span>
                ))}
              </div>
            </div>

            {/* Laporan Inspeksi Admin (6 Kategori) */}
            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-flush-orange-600" />
                  <h2 className="text-base font-semibold text-stone-900">
                    Hasil Inspeksi 150+ Titik
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                  Certified Pass
                </span>
              </div>

              <div className="divide-y divide-stone-100 border-t border-stone-100">
                {inspectionCategories.map((item) => (
                  <div key={item.code} className="py-3 flex items-center justify-between text-xs">
                    <span className="text-stone-700 font-medium">{item.label}</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Legalitas Dokumen */}
            <div className="rounded-3xl bg-white border border-stone-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-flush-orange-50 text-flush-orange-600">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-stone-900">Status Dokumen &amp; Legalitas</p>
                  <p className="text-xs text-stone-500">Terverifikasi oleh tim administrasi showroom</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-stone-100 px-3 py-1.5 font-medium text-stone-800">
                  {vehicle.bpkbStatus}
                </span>
                <span className="rounded-full bg-stone-100 px-3 py-1.5 font-medium text-stone-800">
                  {vehicle.stnkStatus}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Summary, Specs, Credit Simulator, CTA */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="rounded-3xl bg-white border border-stone-200 p-6 space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-flush-orange-600">
                  {vehicle.category} · {vehicle.brand}
                </p>
                <h1 className="text-2xl font-semibold tracking-tight text-stone-900 mt-1">
                  {vehicle.name}
                </h1>
                <p className="text-2xl font-semibold text-flush-orange-600 tabular-nums mt-2">
                  {vehicle.priceFormatted}
                </p>
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-stone-100 text-xs">
                <div className="flex items-center gap-2 text-stone-600">
                  <Calendar className="h-4 w-4 text-stone-400" />
                  <span>Tahun: <strong className="text-stone-900 tabular-nums">{vehicle.year}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Gauge className="h-4 w-4 text-stone-400" />
                  <span>Odometer: <strong className="text-stone-900 tabular-nums">{vehicle.mileage}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Cog className="h-4 w-4 text-stone-400" />
                  <span>Transmisi: <strong className="text-stone-900">{vehicle.transmission}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Fuel className="h-4 w-4 text-stone-400" />
                  <span>Bahan Bakar: <strong className="text-stone-900">{vehicle.fuel}</strong></span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Users className="h-4 w-4 text-stone-400" />
                  <span>Kapasitas: <strong className="text-stone-900 tabular-nums">{vehicle.seatCapacity} Kursi</strong></span>
                </div>
                <div className="flex items-center gap-2 text-stone-600">
                  <Palette className="h-4 w-4 text-stone-400" />
                  <span>Warna: <strong className="text-stone-900">{vehicle.color}</strong></span>
                </div>
              </div>

              {/* Simulasi Kredit */}
              <div className="rounded-2xl bg-stone-50 border border-stone-200/80 p-4 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-900">
                  <Calculator className="h-4 w-4 text-flush-orange-600" />
                  Simulasi Kredit Cepat
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-stone-600">Uang Muka / DP (Rp)</label>
                    <div className="flex items-center gap-1">
                      {[15, 20, 30, 40].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setDpInput(String(Math.round((vehicle.price * pct) / 100)))}
                          className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-medium text-stone-700 hover:border-flush-orange-400 hover:text-flush-orange-600 transition-colors tabular-nums"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <NumericInput
                    value={dpInput}
                    onValueChange={setDpInput}
                    placeholder="Masukkan nominal DP"
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-stone-600">Tenor (Bulan)</label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {tenors.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTenor(t)}
                        className={`py-2 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                          tenor === t
                            ? 'bg-[#141210] text-white'
                            : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-300'
                        }`}
                      >
                        {t}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
                  <span className="text-xs text-stone-500">Estimasi Cicilan</span>
                  <span className="text-base font-semibold text-flush-orange-600 tabular-nums">
                    {formatRupiah(monthlyInstallment)} / bln
                  </span>
                </div>
              </div>

              {/* CTAs */}
              <div className="space-y-2.5">
                <Button
                  asChild
                  size="lg"
                  className="group w-full rounded-full bg-flush-orange-600 hover:bg-flush-orange-700 text-white h-11"
                >
                  <Link
                    to={
                      useAuth().isAuthenticated
                        ? '/dashboard/my-test-drives'
                        : '/login?redirect=/dashboard/my-test-drives'
                    }
                    className="flex items-center justify-center gap-2"
                  >
                    Ajukan Test Drive
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full border-stone-200 text-stone-800 h-11"
                >
                  <a
                    href={`https://wa.me/6281234567890?text=${encodeURIComponent(
                      `Halo AutoMobil, saya tertarik dengan ${vehicle.name} (${vehicle.priceFormatted}).`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2"
                  >
                    Tanya Sales via WhatsApp
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full border-stone-200 text-stone-800 h-11"
                >
                  <Link to={`/compare?unit=${vehicle.id}`}>Bandingkan dengan Unit Lain</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="w-full rounded-full border-stone-200 text-stone-800 h-11"
                >
                  <Link to="/login">Masuk untuk Ajukan Pembelian</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
