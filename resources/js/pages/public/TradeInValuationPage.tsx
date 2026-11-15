import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicShowroomApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import {
  Car,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Gauge,
  Sparkles,
  ArrowRight,
  ChevronRight,
  TrendingUp,
  Percent,
  Check,
  Building2,
  FileText,
  Clock,
  Loader2,
  HelpCircle,
  AlertCircle,
  Copy,
  MessageCircle,
} from 'lucide-react';

// Brand cepat populer di Indonesia
const POPULAR_BRANDS = [
  'Toyota',
  'Honda',
  'Mitsubishi',
  'Suzuki',
  'Daihatsu',
  'Hyundai',
  'Nissan',
  'Mazda',
  'Wuling',
  'BMW',
  'Mercedes-Benz',
];

// Odometer bracket factors
const ODOMETER_BRACKETS = [
  { id: 'under_20k', label: '< 20.000 km', factor: 1.05, desc: 'Pemakaian Rendah (+5%)' },
  { id: '20k_50k', label: '20.000 - 50.000 km', factor: 1.02, desc: 'Pemakaian Ideal (+2%)' },
  { id: '50k_100k', label: '50.000 - 100.000 km', factor: 1.00, desc: 'Pemakaian Normal (0%)' },
  { id: 'over_100k', label: '> 100.000 km', factor: 0.92, desc: 'Pemakaian Tinggi (-8%)' },
];

// Condition grade factors
const CONDITION_GRADES = [
  {
    grade: 'A',
    title: 'Grade A — Istimewa (+8%)',
    factor: 1.08,
    desc: 'Bebas tabrakan & banjir, cat 100% orisinil, service record bengkel resmi lengkap teratur.',
  },
  {
    grade: 'B',
    title: 'Grade B — Sangat Baik (100% Acuan)',
    factor: 1.00,
    desc: 'Pemakaian normal, baret halus minor wajar, mesin & interior bersih terawat.',
  },
  {
    grade: 'C',
    title: 'Grade C — Cukup Baik (-10%)',
    factor: 0.90,
    desc: 'Baret bodi pemakaian kota, interior butuh detailing, riwayat servis bengkel umum.',
  },
  {
    grade: 'D',
    title: 'Grade D — Perlu Perbaikan (-20%)',
    factor: 0.80,
    desc: 'Bodi/cat atau kaki-kaki butuh rekondisi, indikator butuh servis segera.',
  },
];

// Helper estimasi harga acuan awal berdasarkan merek & model mobil lama
const estimateBaseNewPrice = (brand: string, model: string): number => {
  const brandLower = (brand || '').toLowerCase();
  const modelLower = (model || '').toLowerCase();

  // Model-specific overrides
  if (modelLower.includes('innova')) return 430000000;
  if (modelLower.includes('fortuner') || modelLower.includes('pajero')) return 580000000;
  if (modelLower.includes('brio') || modelLower.includes('agya') || modelLower.includes('ayla')) return 180000000;
  if (modelLower.includes('avanza') || modelLower.includes('xenia')) return 245000000;
  if (modelLower.includes('hr-v') || modelLower.includes('creta') || modelLower.includes('yaris cross')) return 385000000;
  if (modelLower.includes('xpander') || modelLower.includes('stargazer') || modelLower.includes('ertiga')) return 290000000;
  if (modelLower.includes('civic') || modelLower.includes('corolla')) return 600000000;
  if (modelLower.includes('cr-v')) return 740000000;
  if (modelLower.includes('alphard')) return 1450000000;
  if (modelLower.includes('ioniq')) return 750000000;
  if (modelLower.includes('320') || modelLower.includes('c200')) return 920000000;

  // Brand default baselines
  switch (brandLower) {
    case 'toyota': return 320000000;
    case 'honda': return 330000000;
    case 'mitsubishi': return 340000000;
    case 'suzuki': return 250000000;
    case 'daihatsu': return 220000000;
    case 'hyundai': return 380000000;
    case 'nissan': return 310000000;
    case 'mazda': return 430000000;
    case 'wuling': return 260000000;
    case 'bmw': return 980000000;
    case 'mercedes-benz': return 1100000000;
    default: return 300000000;
  }
};

export const TradeInValuationPage: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  // Fetch target showroom vehicles
  const { data: catalogResponse, isLoading: isLoadingCatalog } = useQuery({
    queryKey: ['public-tradein-vehicles'],
    queryFn: () => publicShowroomApi.getCatalog({ limit: 48, status: 'AVAILABLE' }),
  });

  const showroomVehicles = catalogResponse?.data?.items || [];

  // Form states untuk mobil lama konsumen
  const [vehicleBrand, setVehicleBrand] = useState<string>('Toyota');
  const [vehicleModel, setVehicleModel] = useState<string>('Avanza 1.3 G');
  const [manufactureYear, setManufactureYear] = useState<number>(2019);
  const [odometerBracket, setOdometerBracket] = useState<string>('20k_50k');
  const [transmission, setTransmission] = useState<'AUTOMATIC' | 'MANUAL'>('AUTOMATIC');
  const [conditionGrade, setConditionGrade] = useState<string>('B');
  const [licensePlate, setLicensePlate] = useState<string>('B 1234 ABC');

  // Target showroom car
  const [targetVehicleId, setTargetVehicleId] = useState<number | null>(null);

  // Inquiry CTA modal states
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [preferredDate, setPreferredDate] = useState<string>('');
  const [inquiryNotes, setInquiryNotes] = useState<string>('');
  const [honeypot, setHoneypot] = useState<string>('');
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState<boolean>(false);
  const [inquirySuccessRef, setInquirySuccessRef] = useState<string | null>(null);

  // Auto-select first showroom vehicle
  React.useEffect(() => {
    if (showroomVehicles.length > 0 && targetVehicleId === null) {
      setTargetVehicleId(showroomVehicles[0].id);
    }
  }, [showroomVehicles, targetVehicleId]);

  const targetVehicle = showroomVehicles.find((v: any) => v.id === targetVehicleId);

  // Format IDR currency helper
  const formatRupiah = (num: number): string => {
    return `Rp ${Math.round(num).toLocaleString('id-ID')}`;
  };

  // Kalkulasi Valuasi Pasar Mobil Lama (Fair Market Valuation)
  const valuation = useMemo(() => {
    const baseNewPrice = estimateBaseNewPrice(vehicleBrand, vehicleModel);
    const currentYear = 2026;
    const age = Math.max(1, currentYear - manufactureYear);

    // Depreciation calculation
    // Year 1: -15%
    // Year 2-5: -8% per year
    // >5 years: -5% per year
    let deprFactor = 0.85; // Year 1
    if (age > 1) {
      const years2To5 = Math.min(age - 1, 4);
      deprFactor *= Math.pow(1 - 0.08, years2To5);
    }
    if (age > 5) {
      const yearsBeyond5 = age - 5;
      deprFactor *= Math.pow(1 - 0.05, yearsBeyond5);
    }
    // Floor salvage value (min 25%)
    deprFactor = Math.max(deprFactor, 0.25);

    // Odometer adjustment
    const odoObj = ODOMETER_BRACKETS.find((o) => o.id === odometerBracket) || ODOMETER_BRACKETS[1];
    const odoFactor = odoObj.factor;

    // Condition adjustment
    const condObj = CONDITION_GRADES.find((c) => c.grade === conditionGrade) || CONDITION_GRADES[1];
    const condFactor = condObj.factor;

    // Transmission adjustment (Automatic +2% or Manual standard)
    const transFactor = transmission === 'AUTOMATIC' ? 1.02 : 0.98;

    // Calculate core fair market estimate
    const rawEstimate = baseNewPrice * deprFactor * odoFactor * condFactor * transFactor;

    // Conservative (Lower Bound) & Max Appraisal (Upper Bound)
    const conservativeEstimate = Math.round((rawEstimate * 0.92) / 1000000) * 1000000;
    const maxEstimate = Math.round((rawEstimate * 1.06) / 1000000) * 1000000;
    const midEstimate = Math.round((rawEstimate) / 1000000) * 1000000;

    return {
      baseNewPrice,
      age,
      deprFactor,
      odoFactor,
      condFactor,
      conservativeEstimate,
      maxEstimate,
      midEstimate,
    };
  }, [vehicleBrand, vehicleModel, manufactureYear, odometerBracket, conditionGrade, transmission]);

  // Kalkulasi Pemotongan DP (Down Payment Reduction)
  const dpCalculation = useMemo(() => {
    const targetPrice = targetVehicle?.price || 500000000;
    const standardDpRate = 0.20; // 20% Standar DP Leasing OJK
    const standardDpAmount = targetPrice * standardDpRate;
    const appliedValuation = valuation.midEstimate;

    const netDpPayable = Math.max(0, standardDpAmount - appliedValuation);
    const surplusAmount = Math.max(0, appliedValuation - standardDpAmount);
    const isFullyCovered = appliedValuation >= standardDpAmount;

    return {
      targetPrice,
      standardDpRate,
      standardDpAmount,
      appliedValuation,
      netDpPayable,
      surplusAmount,
      isFullyCovered,
    };
  }, [targetVehicle, valuation]);

  const handleOpenInquiryModal = () => {
    setIsModalOpen(true);
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (honeypot) {
      toast.error('Pengajuan dibatalkan sistem keamanan.', 'Deteksi Bot');
      return;
    }

    if (!contactName.trim() || contactName.trim().length < 3) {
      toast.error('Nama lengkap wajib diisi minimal 3 karakter.', 'Form Belum Lengkap');
      return;
    }

    if (!contactPhone.trim() || contactPhone.trim().length < 9) {
      toast.error('Nomor WhatsApp aktif wajib diisi.', 'Form Belum Lengkap');
      return;
    }

    setIsSubmittingInquiry(true);
    try {
      const summaryMessage = `Pengajuan Taksiran Tukar Tambah (Trade-In Showroom UNPAM Viktor):\n` +
        `- Unit Lama: ${vehicleBrand} ${vehicleModel} (${manufactureYear})\n` +
        `- Transmisi: ${transmission}, Odometer: ${odometerBracket}, Kondisi: Grade ${conditionGrade}\n` +
        `- Estimasi Nilai Taksiran: ${formatRupiah(valuation.conservativeEstimate)} s/d ${formatRupiah(valuation.maxEstimate)}\n` +
        `- Unit Target Showroom: ${targetVehicle?.title || 'Belum Dipilih'} (${formatRupiah(dpCalculation.targetPrice)})\n` +
        `- Rencana Sisa DP: ${dpCalculation.isFullyCovered ? 'DP Rp 0 (Lunas Tercover)' : formatRupiah(dpCalculation.netDpPayable)}\n` +
        (licensePlate ? `- Plat Nomor: ${licensePlate.toUpperCase()}\n` : '') +
        (preferredDate ? `- Preferensi Jadwal Inspeksi: ${preferredDate}\n` : '') +
        (inquiryNotes ? `- Catatan: ${inquiryNotes}` : '');

      const response = await publicShowroomApi.submitInquiry({
        fullName: contactName.trim(),
        phone: contactPhone.trim(),
        email: contactEmail.trim() || undefined,
        vehicleId: targetVehicle?.id,
        message: summaryMessage,
        preferredContact: 'WHATSAPP',
        _hp_verification: honeypot || '',
      });

      if (response?.success) {
        const refCode = response?.data?.inquiryCode || `TRD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-8812`;
        setInquirySuccessRef(refCode);
        toast.success(
          `Pengajuan taksiran Anda dengan nomor referensi ${refCode} berhasil dikirim.`,
          'Jadwal Taksiran Diterima'
        );
      }
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal mengirim pengajuan jadwal inspeksi. Mohon coba sesaat lagi.',
        'Terjadi Kendala'
      );
    } finally {
      setIsSubmittingInquiry(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-orange-600 transition-colors">Beranda</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/showroom" className="hover:text-orange-600 transition-colors">Katalog Showroom</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-slate-800 dark:text-slate-200 font-semibold">Valuasi &amp; Tukar Tambah</span>
      </div>

      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <RotateCcw className="h-3.5 w-3.5 text-orange-600" />
          <span>Kalkulator Transparan Valuasi Trade-In &bull; Resmi Showroom</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f172a] dark:text-[#f1f5f9] font-heading">
          Taksiran Mobil Lama &amp; Potongan DP Unit Impian
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Ketahui estimasi harga jual mobil lama Anda secara transparan dan hitung langsung nilai pengurangan Uang Muka (DP) untuk unit baru atau bekas bersertifikasi di Showroom AutoMobil.
        </p>
      </div>

      {/* 2-Column Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (Cols 1-7): Specification Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-7 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                  Spesifikasi Mobil Lama Anda
                </h2>
              </div>
              <span className="text-xs text-slate-500 font-mono">Tahun 2010 &ndash; 2025</span>
            </div>

            {/* Quick Brand Selector Chips */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pilih Merek Kendaraan:
              </Label>
              <div className="flex flex-wrap gap-2">
                {POPULAR_BRANDS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setVehicleBrand(b)}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-all ${
                      vehicleBrand === b
                        ? 'bg-orange-600 text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Model & Year */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="vehicleModel" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Model &amp; Varian Mobil
                </Label>
                <Input
                  id="vehicleModel"
                  type="text"
                  placeholder="Contoh: Avanza 1.3 G / Brio RS"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="h-11 rounded-[10px] text-xs sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manufactureYear" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Tahun Pembuatan</span>
                  <span className="font-mono text-orange-600 dark:text-orange-400 font-bold">{manufactureYear}</span>
                </Label>
                <select
                  id="manufactureYear"
                  value={manufactureYear}
                  onChange={(e) => setManufactureYear(parseInt(e.target.value, 10))}
                  className="w-full h-11 px-3.5 rounded-[10px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-[#0f172a] dark:text-[#f1f5f9] focus:outline-hidden focus:ring-2 focus:ring-orange-500 font-mono"
                >
                  {Array.from({ length: 16 }, (_, i) => 2025 - i).map((yr) => (
                    <option key={yr} value={yr}>
                      Tahun {yr} (Usia ~{2026 - yr} tahun)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Transmission & License Plate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Jenis Transmisi
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTransmission('AUTOMATIC')}
                    className={`h-11 rounded-[10px] text-xs font-semibold border flex items-center justify-center transition-all ${
                      transmission === 'AUTOMATIC'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                    }`}
                  >
                    Automatic (AT / CVT)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransmission('MANUAL')}
                    className={`h-11 rounded-[10px] text-xs font-semibold border flex items-center justify-center transition-all ${
                      transmission === 'MANUAL'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                    }`}
                  >
                    Manual (MT)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="licensePlate" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Plat Nomor Kendaraan</span>
                  <span className="text-[10px] text-slate-400 font-normal">Opsional</span>
                </Label>
                <Input
                  id="licensePlate"
                  type="text"
                  placeholder="Contoh: B 1234 ABC"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="h-11 rounded-[10px] text-xs sm:text-sm font-mono uppercase"
                />
              </div>
            </div>

            {/* Odometer Bracket Selector */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Gauge className="h-3.5 w-3.5 text-orange-600" />
                <span>Rentang Jarak Tempuh (Odometer):</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ODOMETER_BRACKETS.map((bracket) => (
                  <button
                    key={bracket.id}
                    type="button"
                    onClick={() => setOdometerBracket(bracket.id)}
                    className={`p-2.5 rounded-[10px] border text-left transition-all ${
                      odometerBracket === bracket.id
                        ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-950 dark:text-orange-200 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                    }`}
                  >
                    <p className="font-mono text-xs font-bold">{bracket.label}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{bracket.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Condition Grade Selection */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-orange-600" />
                <span>Kondisi Fisik &amp; Riwayat Servis (Grade Inspeksi):</span>
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CONDITION_GRADES.map((grade) => (
                  <button
                    key={grade.grade}
                    type="button"
                    onClick={() => setConditionGrade(grade.grade)}
                    className={`p-3 rounded-[12px] border text-left transition-all ${
                      conditionGrade === grade.grade
                        ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-950 dark:text-orange-200 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{grade.title}</span>
                      {conditionGrade === grade.grade && (
                        <Check className="h-4 w-4 text-orange-600" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {grade.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Target Showroom Vehicle Picker */}
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="h-7 w-7 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                  Pilih Mobil Showroom Pengganti
                </h2>
              </div>
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Unit Ready</span>
              </span>
            </div>

            {isLoadingCatalog ? (
              <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
                <span>Memuat katalog showroom...</span>
              </div>
            ) : showroomVehicles.length === 0 ? (
              <div className="py-4 text-xs text-slate-500">Tidak ada unit katalog aktif.</div>
            ) : (
              <div className="space-y-3">
                <Label htmlFor="targetVehicleSelector" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Unit Showroom Idaman:
                </Label>
                <select
                  id="targetVehicleSelector"
                  value={targetVehicleId || ''}
                  onChange={(e) => setTargetVehicleId(parseInt(e.target.value, 10))}
                  className="w-full h-11 px-3.5 rounded-[10px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-[#0f172a] dark:text-[#f1f5f9] focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                >
                  {showroomVehicles.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.title || `${v.brand} ${v.model}`} — {formatRupiah(v.price)} ({v.manufactureYear || v.year})
                    </option>
                  ))}
                </select>

                {targetVehicle && (
                  <div className="bg-slate-50 dark:bg-slate-900/50 rounded-[14px] border border-slate-200 dark:border-slate-800 p-3.5 flex items-center gap-4">
                    <div className="h-16 w-24 rounded-[8px] bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
                      <img
                        src={
                          targetVehicle.primaryPhotoUrl ||
                          targetVehicle.photos?.[0]?.photoUrl ||
                          targetVehicle.photos?.[0] ||
                          'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80'
                        }
                        alt={targetVehicle.title}
                        className="h-full w-full object-cover"
                        onError={(e: any) => {
                          e.target.src = 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80';
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-[#0f172a] dark:text-[#f1f5f9] truncate">
                        {targetVehicle.title || `${targetVehicle.brand} ${targetVehicle.model}`}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        Harga OTR Showroom: <span className="font-bold text-orange-600 dark:text-orange-400">{formatRupiah(targetVehicle.price)}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Cols 8-12): Realtime Appraisal & DP Reduction Calculator */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          {/* Card A: Fair Market Valuation Result */}
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4" />
                <span>Estimasi Nilai Pasar Wajar</span>
              </span>
              <Badge variant="outline" className="text-[10px] font-mono">
                {vehicleBrand} ({manufactureYear})
              </Badge>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-slate-500">Rentang Taksiran Mobil Lama Anda:</p>
              <div className="text-2xl sm:text-3xl font-black font-mono text-[#0f172a] dark:text-[#f1f5f9] tracking-tight">
                {formatRupiah(valuation.conservativeEstimate)} &ndash; {formatRupiah(valuation.maxEstimate)}
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Taksiran berbasis depresiasi tahunan, kilometer bracket, dan penyesuaian kondisi Grade {conditionGrade}.
              </p>
            </div>

            {/* Appraisal Factors Summary */}
            <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-[12px] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Nilai Dasar Acuan:</span>
                <span className="font-mono">{formatRupiah(valuation.baseNewPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Faktor Depresiasi Usia ({valuation.age} Thn):</span>
                <span className="font-mono font-semibold">{Math.round(valuation.deprFactor * 100)}%</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Penyesuaian Odometer:</span>
                <span className="font-mono font-semibold">{Math.round((valuation.odoFactor - 1) * 100) >= 0 ? `+${Math.round((valuation.odoFactor - 1) * 100)}%` : `${Math.round((valuation.odoFactor - 1) * 100)}%`}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Penyesuaian Grade Fisik:</span>
                <span className="font-mono font-semibold">{Math.round((valuation.condFactor - 1) * 100) >= 0 ? `+${Math.round((valuation.condFactor - 1) * 100)}%` : `${Math.round((valuation.condFactor - 1) * 100)}%`}</span>
              </div>
            </div>
          </div>

          {/* Card B: Down Payment Reduction Engine */}
          <div className="bg-orange-50/60 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900/60 rounded-[20px] p-6 space-y-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-orange-200 dark:border-orange-900/60 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                <Percent className="h-4 w-4" />
                <span>Kalkulator Potongan Uang Muka (DP)</span>
              </span>
              <span className="text-[10px] font-mono font-bold text-orange-600">DP 20% Standar</span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Harga Unit Showroom:</span>
                <span className="font-mono font-bold">{formatRupiah(dpCalculation.targetPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Standar DP Normal (20% OTR):</span>
                <span className="font-mono font-bold">{formatRupiah(dpCalculation.standardDpAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                <span>Potongan Taksiran Mobil Lama:</span>
                <span className="font-mono">- {formatRupiah(dpCalculation.appliedValuation)}</span>
              </div>
            </div>

            {/* Net DP Result Highlight */}
            <div className="bg-white dark:bg-[#111827] rounded-[16px] border border-orange-200 dark:border-orange-900/60 p-4 text-center space-y-1.5 shadow-sm">
              <span className="text-[11px] uppercase font-bold text-slate-500">
                Uang Muka (DP) Bersih yang Perlu Dibayar:
              </span>
              {dpCalculation.isFullyCovered ? (
                <div className="space-y-1">
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    DP Rp 0 (Lunas Tercover Penuh)
                  </div>
                  <Badge className="bg-emerald-600 text-white text-[10px] font-mono">
                    Surplus Taksiran: + {formatRupiah(dpCalculation.surplusAmount)}
                  </Badge>
                  <p className="text-[11px] text-slate-500 pt-1 leading-snug">
                    Nilai mobil lama Anda melebihi syarat DP 20%. Surplus dialokasikan otomatis memotong pokok pinjaman atau dikembalikan tunai (cashback)!
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl sm:text-3xl font-black font-mono text-orange-600 dark:text-orange-400">
                    {formatRupiah(dpCalculation.netDpPayable)}
                  </div>
                  <Badge className="bg-orange-600 text-white text-[10px] font-mono">
                    Hemat DP Sebesar {formatRupiah(dpCalculation.appliedValuation)}
                  </Badge>
                  <p className="text-[11px] text-slate-500 pt-1 leading-snug">
                    Uang muka Anda berkurang drastis sehingga cicilan bulanan menjadi jauh lebih ringan.
                  </p>
                </div>
              )}
            </div>

            {/* CTA Button to Submit Inquiry */}
            <Button
              type="button"
              onClick={handleOpenInquiryModal}
              className="w-full h-12 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Ajukan Taksiran &amp; Jadwal Inspeksi</span>
            </Button>
            <p className="text-center text-[10px] text-slate-500">
              Gratis inspeksi fisik 160-titik di Kampus UNPAM Viktor oleh appraisal bersertifikasi.
            </p>
          </div>
        </div>
      </div>

      {/* Inquiry & Inspection Schedule Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[24px] border border-slate-200 dark:border-slate-800 w-full max-w-lg p-6 sm:p-8 space-y-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <Badge className="bg-orange-600 text-white text-[10px] font-mono uppercase">
                  Inspeksi Showroom UNPAM Viktor
                </Badge>
                <h3 className="text-xl font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                  Jadwalkan Inspeksi &amp; Appraisal Fisik
                </h3>
                <p className="text-xs text-slate-500">
                  Konsultan dealer akan menghubungi Anda untuk finalisasi harga taksiran resmi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                &times;
              </button>
            </div>

            {inquirySuccessRef ? (
              <div className="space-y-5 text-center py-4">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                    Pengajuan Berhasil Diterima!
                  </h4>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-[10px] font-mono text-sm font-bold text-orange-600">
                    Tiket: {inquirySuccessRef}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Tim Appraisal Showroom AutoMobil akan segera menghubungi nomor WhatsApp <strong>{contactPhone}</strong> untuk konfirmasi kedatangan di Kampus UNPAM Viktor.
                  </p>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-[14px] text-left text-xs space-y-1.5 border border-slate-200 dark:border-slate-800">
                  <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-orange-600" />
                    <span>Dokumen yang Perlu Dibawa Saat Inspeksi:</span>
                  </p>
                  <ul className="text-slate-500 space-y-1 list-disc list-inside">
                    <li>STNK asli dan bukti pembayaran pajak aktif</li>
                    <li>BPKB asli dan Faktur Pembelian (jika tunai)</li>
                    <li>Buku servis berkala &amp; manual pemilik</li>
                    <li>Kunci cadangan kendaraan</li>
                  </ul>
                </div>

                <Button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setInquirySuccessRef(null);
                  }}
                  className="w-full h-11 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs"
                >
                  Selesai
                </Button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                {/* Honeypot */}
                <div aria-hidden="true" className="opacity-0 absolute -z-10 h-0 w-0 pointer-events-none">
                  <input
                    type="text"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                {/* Summary Box */}
                <div className="bg-orange-50/60 dark:bg-orange-950/40 p-3 rounded-[12px] border border-orange-200 dark:border-orange-900/60 text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-orange-950 dark:text-orange-200">
                    <span>Mobil Lama:</span>
                    <span className="font-mono">{vehicleBrand} {vehicleModel} ({manufactureYear})</span>
                  </div>
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>Estimasi Nilai:</span>
                    <span className="font-mono font-bold text-orange-600">{formatRupiah(valuation.midEstimate)}</span>
                  </div>
                </div>

                {/* Contact inputs */}
                <div className="space-y-1.5">
                  <Label htmlFor="contactName" className="text-xs font-semibold">Nama Lengkap *</Label>
                  <Input
                    id="contactName"
                    type="text"
                    placeholder="Contoh: Budi Santoso"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    required
                    className="h-10 rounded-[10px] text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="contactPhone" className="text-xs font-semibold">WhatsApp Aktif *</Label>
                    <Input
                      id="contactPhone"
                      type="tel"
                      placeholder="081234567890"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      required
                      className="h-10 rounded-[10px] text-xs font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="contactEmail" className="text-xs font-semibold">Email (Opsional)</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      placeholder="nama@email.com"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="h-10 rounded-[10px] text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preferredDate" className="text-xs font-semibold">Preferensi Tanggal Inspeksi Fisik</Label>
                  <Input
                    id="preferredDate"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="h-10 rounded-[10px] text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inquiryNotes" className="text-xs font-semibold">Catatan Tambahan (Opsional)</Label>
                  <Textarea
                    id="inquiryNotes"
                    rows={2}
                    placeholder="Contoh: Ada modifikasi velg orisinil atau ban baru diganti bulan lalu."
                    value={inquiryNotes}
                    onChange={(e) => setInquiryNotes(e.target.value)}
                    className="rounded-[10px] text-xs resize-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsModalOpen(false)}
                    className="w-1/3 h-11 rounded-[12px] text-xs"
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmittingInquiry}
                    className="w-2/3 h-11 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs"
                  >
                    {isSubmittingInquiry ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span>Mengirim Permohonan...</span>
                      </>
                    ) : (
                      <span>Kirim Jadwal Inspeksi</span>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
