import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicShowroomApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Separator } from '../../components/ui/separator';
import {
  Car,
  ArrowLeft,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Zap,
  MessageSquare,
  MessageCircle,
  RefreshCw,
  PhoneCall,
  Gauge,
  Fuel,
  Share2,
  ChevronRight,
  Calculator,
  Scale,
  Check,
  Award,
} from 'lucide-react';
import { InquiryDialog } from '../../components/public/InquiryDialog';
import { TestDriveDialog } from '../../components/public/TestDriveDialog';
import { TradeInRequestDialog } from '../../components/public/TradeInRequestDialog';
import { VehicleSpecificationsCard } from '../../components/public/VehicleSpecificationsCard';
import { CreditFinancingCalculator } from '../../components/public/CreditFinancingCalculator';
import { useCompare } from '../../context/CompareContext';

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [is360Mode, setIs360Mode] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);

  // Dialog modals
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);
  const [isTestDriveOpen, setIsTestDriveOpen] = useState(false);
  const [isTradeInOpen, setIsTradeInOpen] = useState(false);

  const { addToCompare, removeFromCompare, isInCompare } = useCompare();

  // Fetch detailed vehicle data via sanitized public API
  const { data: vehicleData, isLoading, error } = useQuery({
    queryKey: ['public-vehicle-detail', id],
    queryFn: () => publicShowroomApi.getVehicleDetail(id!),
    enabled: !!id,
  });

  const car: any = vehicleData?.data;

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
        <div className="h-6 w-32 bg-slate-200 dark:bg-slate-800 rounded-[8px]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-[450px] bg-slate-200 dark:bg-slate-800 rounded-[24px]" />
          <div className="lg:col-span-4 space-y-4">
            <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-[12px]" />
            <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-[8px]" />
            <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-[16px]" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !car) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <Car className="h-14 w-14 mx-auto text-slate-400" />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Unit Kendaraan Tidak Ditemukan</h2>
        <p className="text-sm text-slate-500">
          Unit yang Anda cari mungkin telah terjual atau sedang dalam proses pemeliharaan data.
        </p>
        <Button asChild className="rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white text-xs mt-4">
          <Link to="/showroom">&larr; Kembali ke Katalog Showroom</Link>
        </Button>
      </div>
    );
  }

  const photos = car.photos || [{ url: car.primaryPhoto, caption: 'Tampak Utama' }];
  const currentPhoto = photos[activePhotoIndex] || photos[0];
  const price = Number(car.price);
  const inCompare = isInCompare(car.id);

  const handleWhatsAppConsult = () => {
    const text = encodeURIComponent(
      `Halo AutoMobil, saya tertarik dengan unit *${car.title}* (${car.formattedPrice || 'Rp ' + price.toLocaleString('id-ID')}). Mohon informasi ketersediaan unit dan simulasi kredit resmi.`
    );
    window.open(`https://wa.me/6281200000000?text=${text}`, '_blank');
  };

  return (
    <div className="pb-24">
      {/* Breadcrumb Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Link to="/" className="hover:text-orange-600">Beranda</Link>
            <span>/</span>
            <Link to="/showroom" className="hover:text-orange-600">Katalog Showroom</Link>
            <span>/</span>
            <span className="font-semibold text-slate-900 dark:text-white truncate max-w-xs">{car.title}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Tautan kendaraan disalin ke papan klip!');
              }}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              title="Bagikan Tautan"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
        {/* Top 12-Column Hero Details Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Gallery & 360 Viewer (8 Cols) */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-[16/10] rounded-[24px] overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-sm">
              {!is360Mode ? (
                <img
                  src={currentPhoto.url}
                  alt={currentPhoto.caption || car.title}
                  className="w-full h-full object-cover transition-opacity duration-300"
                />
              ) : (
                /* Interactive 360 Spin Simulation - Solid Slate Canvas without gradients */
                <div className="relative w-full h-full flex flex-col items-center justify-center bg-slate-950 p-6 select-none cursor-grab active:cursor-grabbing">
                  <div
                    className="w-full h-full flex items-center justify-center transition-transform duration-200"
                    style={{ transform: `rotate(${rotationAngle}deg)` }}
                  >
                    <img
                      src={currentPhoto.url}
                      alt="360 View"
                      className="max-h-[85%] max-w-[85%] object-contain"
                    />
                  </div>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/90 px-4 py-2 rounded-full border border-slate-700 text-xs text-slate-200 flex items-center gap-3">
                    <button
                      onClick={() => setRotationAngle((prev) => prev - 45)}
                      className="hover:text-white font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200"
                    >
                      &larr; Putar Kiri
                    </button>
                    <span className="font-mono text-[11px] text-orange-400">{Math.abs(rotationAngle % 360)}° Sudut Putar</span>
                    <button
                      onClick={() => setRotationAngle((prev) => prev + 45)}
                      className="hover:text-white font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200"
                    >
                      Putar Kanan &rarr;
                    </button>
                  </div>
                </div>
              )}

              {/* Badges on Gallery */}
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  Unit Siap Uji Kendara
                </span>
                <span className="bg-orange-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                  {car.manufactureYear}
                </span>
              </div>

              {/* 360 View Mode Toggle Button without decorative spinning */}
              <button
                onClick={() => setIs360Mode(!is360Mode)}
                className={`absolute top-4 right-4 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm transition-all flex items-center gap-1.5 ${
                  is360Mode
                    ? 'bg-orange-600 text-white border border-orange-500'
                    : 'bg-black/70 text-white hover:bg-black/90'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{is360Mode ? 'Kembali ke Foto' : 'Penampil 360°'}</span>
              </button>
            </div>

            {/* Thumbnail Strip */}
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {photos.map((p: any, idx: number) => (
                <button
                  key={idx}
                  onClick={() => {
                    setIs360Mode(false);
                    setActivePhotoIndex(idx);
                  }}
                  className={`relative w-24 h-16 rounded-[12px] overflow-hidden shrink-0 border-2 transition-all ${
                    !is360Mode && activePhotoIndex === idx
                      ? 'border-orange-600 shadow-sm scale-105'
                      : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={p.url} alt={p.caption} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>

            {/* Certified 160-Point Inspection Box - Solid Neutral Styling */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-[14px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center font-bold">
                    <ShieldCheck className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white font-heading">
                        Laporan Inspeksi Unit ({car.inspection?.pointsChecked || 160} Titik)
                      </h4>
                      <Badge className="bg-emerald-600 text-white font-mono text-xs select-text">
                        {car.inspection?.grade || 'GRADE_A'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {car.inspection?.label || 'Diuji secara mekanis dan elektrikal oleh tim inspeksi.'} • Tanggal: {car.inspection?.inspectionDate || '-'}
                    </p>
                  </div>
                </div>
                <div className="text-xs font-semibold text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60 px-3 py-1.5 rounded-[10px] w-fit">
                  {car.ownershipSource || 'Unit Terverifikasi'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className={`flex items-center gap-2 text-xs font-semibold p-2.5 rounded-[12px] border ${car.inspection?.accidentFree !== false ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-700 bg-rose-50 border-rose-200'}`}>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{car.inspection?.accidentFree !== false ? 'Bebas Tabrakan Rangka' : 'Ada Catatan Tabrakan'}</span>
                </div>
                <div className={`flex items-center gap-2 text-xs font-semibold p-2.5 rounded-[12px] border ${car.inspection?.floodFree !== false ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-rose-700 bg-rose-50 border-rose-200'}`}>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{car.inspection?.floodFree !== false ? 'Bebas Terendam Banjir' : 'Ada Catatan Banjir'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 p-2.5 rounded-[12px] border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Odometer: {Number(car.odometer || 0).toLocaleString('id-ID')} KM</span>
                </div>
              </div>

              {/* Ringkasan 6 Kategori Inspeksi Riil */}
              {Array.isArray(car.inspection?.categories) && car.inspection.categories.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {car.inspection.categories.map((cat: any) => (
                    <div key={cat.category} className="p-2.5 rounded-[10px] bg-slate-50 border border-slate-200/80 text-xs">
                      <div className="font-semibold text-slate-800">{cat.label}</div>
                      <div className={`text-[11px] font-mono mt-0.5 ${cat.status === 'BAIK' ? 'text-emerald-700' : cat.status === 'CATATAN RINGAN' ? 'text-amber-700' : 'text-rose-700'}`}>
                        {cat.status} {cat.totalChecked > 0 ? `(${cat.totalChecked} item)` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Daftar Temuan / Kerusakan Riil (Transparansi Unit) */}
              {Array.isArray(car.inspection?.defects) && car.inspection.defects.length > 0 && (
                <div className="p-3.5 rounded-[12px] bg-amber-50 border border-amber-200 space-y-2">
                  <div className="text-xs font-bold text-amber-900">
                    Catatan Kondisi / Temuan Inspeksi ({car.inspection.defects.length} Item):
                  </div>
                  <ul className="space-y-1 text-xs text-amber-800">
                    {car.inspection.defects.map((def: any, idx: number) => (
                      <li key={def.id || idx} className="flex items-start justify-between gap-2">
                        <span>• <strong>{def.category}:</strong> {def.title}{def.defectNotes ? ` — ${def.defectNotes}` : ''}</span>
                        <Badge className="bg-amber-100 text-amber-800 border-amber-300 text-[10px] font-mono shrink-0">
                          {def.result === 'FAIL_CRITICAL' ? 'Perlu Perbaikan' : 'Minor'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Legalitas Dokumen & Kelengkapan Unit */}
              {car.documents && (
                <div className="p-3.5 rounded-[12px] bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="text-xs font-bold text-slate-900">Legalitas Dokumen & Kelengkapan Unit</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Nomor Polisi</span>
                      <strong className="font-mono text-slate-900 select-text">{car.plateNumber || 'Unit Baru (Off-The-Road)'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Status BPKB</span>
                      <strong className="text-slate-900">
                        {car.documents.bpkbStatus === 'IN_HAND' ? 'Ready (On-Hand)' : car.documents.bpkbStatus === 'LEASING_COLLATERAL' ? 'Agunan Leasing' : 'Dalam Proses'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">STNK & Pajak</span>
                      <strong className="text-slate-900">
                        {car.documents.stnkStatus === 'ACTIVE' ? 'Aktif' : 'Mati/Blokir'}
                        {car.documents.taxAnnualExpiryFormatted ? ` (${car.documents.taxAnnualExpiryFormatted})` : ''}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Kelengkapan</span>
                      <strong className="text-slate-900">
                        {[
                          car.documents.hasFakturOriginal ? 'Faktur' : null,
                          car.documents.hasSpareKey ? 'Kunci 2' : null,
                          car.documents.hasServiceBook ? 'Buku Servis' : null,
                        ].filter(Boolean).join(', ') || 'Standar'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Pricing, Specs Brief, & Actions (4 Cols) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-[24px] shadow-sm space-y-5 lg:sticky lg:top-28">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 font-mono">
                  {car.brand?.name} &bull; {car.category}
                </span>
                <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1 font-heading leading-tight">
                  {car.title}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Warna: <span className="font-semibold text-slate-700 dark:text-slate-300">{car.color}</span> &bull; Plat: <span className="font-semibold text-slate-700 dark:text-slate-300">{car.platePolicy}</span>
                </p>
              </div>

              {/* Price Box */}
              <div className="bg-orange-50 dark:bg-orange-950/40 p-4 rounded-[16px] border border-orange-200 dark:border-orange-900/60">
                <p className="text-[10px] uppercase font-bold text-orange-700 dark:text-orange-400 font-mono">Harga Tunai OTR</p>
                <p className="text-3xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                  Rp {price.toLocaleString('id-ID')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Estimasi cicilan mulai: <span className="font-bold text-orange-600 dark:text-orange-400 font-mono">Rp {Math.round(price * 0.7 * 1.4 / 60).toLocaleString('id-ID')}/bln</span>
                </p>
              </div>

              {/* Key Specs Pills */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-[12px] border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <Gauge className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Jarak Tempuh</span>
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200">
                      {car.odometer ? `${car.odometer.toLocaleString('id-ID')} km` : 'Unit Baru'}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-[12px] border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Bahan Bakar</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{car.fuelType}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-[12px] border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <Car className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Transmisi</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{car.transmission}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-[12px] border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Tahun</span>
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200">{car.manufactureYear}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <Button
                  onClick={() => setIsTestDriveOpen(true)}
                  className="w-full h-12 rounded-[14px] bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <Car className="h-4 w-4" />
                  <span>Jadwalkan Test Drive</span>
                </Button>

                <Button
                  onClick={handleWhatsAppConsult}
                  className="w-full h-12 rounded-[14px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-95"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Konsultasi WhatsApp Sales</span>
                </Button>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (inCompare) {
                        removeFromCompare(car.id);
                      } else {
                        addToCompare(car);
                      }
                    }}
                    className={`h-10 rounded-[12px] text-xs font-semibold border ${
                      inCompare
                        ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-600 dark:text-orange-400'
                        : 'border-slate-200 dark:border-slate-700 hover:border-orange-500 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {inCompare ? <Check className="h-3.5 w-3.5 mr-1 text-orange-600" /> : <Scale className="h-3.5 w-3.5 mr-1 text-orange-600" />}
                    <span>{inCompare ? 'Bandingkan (+)' : 'Bandingkan'}</span>
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => setIsTradeInOpen(true)}
                    className="h-10 rounded-[12px] text-xs font-semibold border-slate-200 dark:border-slate-700 hover:border-orange-500 text-slate-700 dark:text-slate-300"
                  >
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5 text-orange-600" />
                    <span>Tukar Tambah</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabular 5-Category Technical Specifications Card */}
        <section>
          <VehicleSpecificationsCard
            specifications={car.specifications}
            conditionType={car.conditionType}
            inspection={car.inspection}
            warranty={car.warranty}
          />
        </section>

        {/* Real OTR Credit Financing Simulation Calculator */}
        <section>
          <CreditFinancingCalculator
            initialPrice={price}
            vehicleTitle={car.title}
            vehicleId={car.id}
          />
        </section>
      </div>

      {/* Floating Mobile Sticky Action Bar (< 768px) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-3 px-4 flex items-center justify-between gap-3 shadow-2xl">
        <div>
          <span className="text-[9px] text-slate-400 uppercase font-bold block">Harga OTR</span>
          <span className="text-base font-black font-mono text-slate-900 dark:text-white">
            Rp {(price / 1000000).toFixed(0)} Jt
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              if (inCompare) {
                removeFromCompare(car.id);
              } else {
                addToCompare(car);
              }
            }}
            variant="outline"
            className={`h-10 px-3 rounded-[10px] text-xs font-bold border ${
              inCompare
                ? 'bg-orange-50 border-orange-500 text-orange-600'
                : 'border-slate-300 text-slate-700'
            }`}
          >
            <Scale className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            onClick={handleWhatsAppConsult}
            className="h-10 px-3 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <MessageCircle className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            onClick={() => setIsTestDriveOpen(true)}
            className="h-10 px-4 rounded-[10px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs"
          >
            Test Drive
          </Button>
        </div>
      </div>

      {/* Modal Dialogs */}
      <InquiryDialog
        open={isInquiryOpen}
        onOpenChange={setIsInquiryOpen}
        vehicle={car}
      />
      <TestDriveDialog
        open={isTestDriveOpen}
        onOpenChange={setIsTestDriveOpen}
        vehicle={car}
      />
      <TradeInRequestDialog
        open={isTradeInOpen}
        onOpenChange={setIsTradeInOpen}
        targetVehicle={car}
      />
    </div>
  );
};
