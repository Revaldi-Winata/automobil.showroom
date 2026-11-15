import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import {
  Search,
  PackageCheck,
  CheckCircle2,
  Clock,
  Car,
  ShieldCheck,
  AlertCircle,
  FileText,
  UserCheck,
  Phone,
  Calendar,
  MapPin,
  ChevronRight,
  Loader2,
  ArrowRight,
  ExternalLink,
  MessageCircle,
  KeyRound,
  FileCheck,
  Truck,
  RotateCcw,
} from 'lucide-react';
import { api } from '../../services/api';

// 5 Tahapan Progres Pesanan Resmi (Progress Stepper)
export interface OrderStep {
  step: number;
  label: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  date?: string | null;
}

export interface TrackedOrder {
  orderNumber: string;
  orderDate: string;
  currentStage: number; // 1 to 5
  statusLabel: string;
  customer: {
    fullName: string;
    phone: string;
  };
  vehicle: {
    title: string;
    brand: string;
    model: string;
    year: number;
    color: string;
    transmission: string;
    vin: string;
    plateNumber: string;
    photoUrl: string;
  };
  finance: {
    totalPrice: number;
    dpPaid: number;
    outstandingBalance: number;
    paymentStatus: string;
    financingMethod: string;
  };
  handover: {
    estimatedDate: string;
    location: string;
    representative: string;
    representativePhone: string;
  };
  steps: OrderStep[];
}

// Zero-Trust Masking Helpers (UU Perlindungan Data Pribadi No. 27/2022)
const maskName = (name: string): string => {
  if (!name) return '***';
  return name
    .split(' ')
    .map((word) => {
      if (word.length <= 1) return word;
      return word[0] + '*'.repeat(Math.max(2, word.length - 1));
    })
    .join(' ');
};

const maskPhone = (phone: string): string => {
  if (!phone) return '0812****0000';
  const clean = phone.replace(/[^0-9]/g, '');
  if (clean.length < 8) return '0812****0000';
  const head = clean.substring(0, 4);
  const tail = clean.substring(clean.length - 4);
  return `${head}****${tail}`;
};

const maskVin = (vin: string): string => {
  if (!vin) return 'MHF11**********01';
  if (vin.length < 7) return vin;
  const head = vin.substring(0, 5);
  const tail = vin.substring(vin.length - 2);
  return `${head}**********${tail}`;
};

const maskPlate = (plate: string): string => {
  if (!plate) return 'B **** TEST';
  const parts = plate.split(' ');
  if (parts.length >= 3) {
    return `${parts[0]} **** ${parts[parts.length - 1]}`;
  }
  return plate.replace(/\d+/g, '****');
};

// Demo order catalog for public verification
const DEMO_ORDERS: Record<string, { phone: string; data: TrackedOrder }> = {
  'SO-20261108-1001': {
    phone: '081234567890',
    data: {
      orderNumber: 'SO-20261108-1001',
      orderDate: '2026-11-08T10:15:00Z',
      currentStage: 3,
      statusLabel: 'Alokasi Unit & PDI 160-Titik',
      customer: {
        fullName: 'Arya Saloka',
        phone: '081234567890',
      },
      vehicle: {
        title: 'Toyota Kijang Innova Zenix 2.0 V CVT',
        brand: 'Toyota',
        model: 'Innova Zenix',
        year: 2024,
        color: 'Platinum White Pearl',
        transmission: 'CVT Automatic',
        vin: 'MHF11TEST9928101',
        plateNumber: 'B 1982 SAZ',
        photoUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80',
      },
      finance: {
        totalPrice: 580000000,
        dpPaid: 150000000,
        outstandingBalance: 430000000,
        paymentStatus: 'Uang Muka Terverifikasi (Leasing Disetujui)',
        financingMethod: 'Kredit Multifinance (BCA Finance 36 Bln)',
      },
      handover: {
        estimatedDate: '15 November 2026',
        location: 'Showroom Utama AutoMobil — Kampus UNPAM Viktor Serpong',
        representative: 'Budi Kurniawan (Senior Sales Consultant)',
        representativePhone: '081200001122',
      },
      steps: [
        {
          step: 1,
          label: 'SPK Diterbitkan',
          description: 'Berkas SPK resmi telah disetujui, tanda jadi (booking fee) tercatat sah di sistem kasir.',
          status: 'COMPLETED',
          date: '08 Nov 2026, 10:15 WIB',
        },
        {
          step: 2,
          label: 'Verifikasi Pembayaran & Leasing',
          description: 'Persetujuan aplikasi pembiayaan (PO Leasing) dari BCA Finance telah terbit resmi.',
          status: 'COMPLETED',
          date: '09 Nov 2026, 14:30 WIB',
        },
        {
          step: 3,
          label: 'Alokasi Unit & PDI 160-Titik',
          description: 'Unit fisik dialokasikan di pelataran Kampus UNPAM Viktor, tahap uji pra-penyerahan 160-titik & detailing.',
          status: 'IN_PROGRESS',
          date: '10 Nov 2026 (Sedang Berjalan)',
        },
        {
          step: 4,
          label: 'Pengiriman & Dokumen Jalan',
          description: 'Penerbitan STNK resmi & Surat Tanda Coba Kendaraan (STCK) jalan raya.',
          status: 'PENDING',
          date: null,
        },
        {
          step: 5,
          label: 'Selesai & BASTK',
          description: 'Penandatanganan Berita Acara Serah Terima Kendaraan 10-titik dan penyerahan kunci fisik.',
          status: 'PENDING',
          date: null,
        },
      ],
    },
  },
  'SO-20261102-1045': {
    phone: '081388776655',
    data: {
      orderNumber: 'SO-20261102-1045',
      orderDate: '2026-11-02T13:40:00Z',
      currentStage: 2,
      statusLabel: 'Verifikasi Pembayaran & Leasing',
      customer: {
        fullName: 'Rina Gunawan',
        phone: '081388776655',
      },
      vehicle: {
        title: 'Honda Civic RS 1.5 Turbo',
        brand: 'Honda',
        model: 'Civic RS',
        year: 2024,
        color: 'Ignite Red Metallic',
        transmission: 'CVT Sport',
        vin: 'MRHFC11993201458',
        plateNumber: 'B 2244 RFS',
        photoUrl: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=600&q=80',
      },
      finance: {
        totalPrice: 615000000,
        dpPaid: 25000000,
        outstandingBalance: 590000000,
        paymentStatus: 'Menunggu Pelunasan / Konfirmasi Leasing',
        financingMethod: 'Kredit Mandiri Utama Finance (MUF)',
      },
      handover: {
        estimatedDate: '20 November 2026',
        location: 'Showroom Utama AutoMobil — Kampus UNPAM Viktor Serpong',
        representative: 'Jessica Anggraeni (VIP Sales Specialist)',
        representativePhone: '081200003344',
      },
      steps: [
        {
          step: 1,
          label: 'SPK Diterbitkan',
          description: 'Berkas SPK resmi telah disetujui, tanda jadi (booking fee) tercatat sah di kasir.',
          status: 'COMPLETED',
          date: '02 Nov 2026, 13:40 WIB',
        },
        {
          step: 2,
          label: 'Verifikasi Pembayaran & Leasing',
          description: 'Verifikasi berkas kredit dan survey analisis leasing sedang berlangsung.',
          status: 'IN_PROGRESS',
          date: '03 Nov 2026 (Sedang Berjalan)',
        },
        {
          step: 3,
          label: 'Alokasi Unit & PDI 160-Titik',
          description: 'Alokasi unit fisik showroom & inspeksi 160-titik.',
          status: 'PENDING',
          date: null,
        },
        {
          step: 4,
          label: 'Pengiriman & Dokumen Jalan',
          description: 'Pengurusan STNK & dokumen jalan raya.',
          status: 'PENDING',
          date: null,
        },
        {
          step: 5,
          label: 'Selesai & BASTK',
          description: 'Serah terima kunci fisik dan penandatanganan BASTK.',
          status: 'PENDING',
          date: null,
        },
      ],
    },
  },
  'SO-20261025-0982': {
    phone: '081198765432',
    data: {
      orderNumber: 'SO-20261025-0982',
      orderDate: '2026-10-25T09:00:00Z',
      currentStage: 5,
      statusLabel: 'Selesai & BASTK (Delivered)',
      customer: {
        fullName: 'Dimas Seto',
        phone: '081198765432',
      },
      vehicle: {
        title: 'BMW 320i Dynamic Sport',
        brand: 'BMW',
        model: '320i',
        year: 2023,
        color: 'Mineral White Metallic',
        transmission: 'Steptronic Sport 8-Speed',
        vin: 'WBA5R11099238120',
        plateNumber: 'B 320 BMW',
        photoUrl: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=600&q=80',
      },
      finance: {
        totalPrice: 940000000,
        dpPaid: 940000000,
        outstandingBalance: 0,
        paymentStatus: 'Lunas 100% (Pelunasan Tunai Terverifikasi Kasir)',
        financingMethod: 'Pembayaran Tunai (Bank Transfer BCA Virtual Account)',
      },
      handover: {
        estimatedDate: '01 November 2026 (Telah Diserahkan)',
        location: 'Showroom Utama AutoMobil — Kampus UNPAM Viktor Serpong',
        representative: 'Budi Kurniawan (Senior Sales Consultant)',
        representativePhone: '081200001122',
      },
      steps: [
        {
          step: 1,
          label: 'SPK Diterbitkan',
          description: 'Surat Pesanan Kendaraan resmi diterbitkan.',
          status: 'COMPLETED',
          date: '25 Okt 2026, 09:00 WIB',
        },
        {
          step: 2,
          label: 'Verifikasi Pembayaran & Leasing',
          description: 'Pelunasan tunai telah divalidasi penuh oleh tim kasir & finance.',
          status: 'COMPLETED',
          date: '26 Okt 2026, 11:20 WIB',
        },
        {
          step: 3,
          label: 'Alokasi Unit & PDI 160-Titik',
          description: 'Unit lolos inspeksi 160-titik tanpa catatan, salon detailing selesai.',
          status: 'COMPLETED',
          date: '28 Okt 2026, 16:00 WIB',
        },
        {
          step: 4,
          label: 'Pengiriman & Dokumen Jalan',
          description: 'STNK asli dan plat nomor jalan telah siap.',
          status: 'COMPLETED',
          date: '31 Okt 2026, 13:00 WIB',
        },
        {
          step: 5,
          label: 'Selesai & BASTK',
          description: 'BASTK 10-titik telah ditandatangani, garansi 3 tahun aktif, unit diserahkan kepada konsumen.',
          status: 'COMPLETED',
          date: '01 Nov 2026, 10:30 WIB',
        },
      ],
    },
  },
};

export const OrderTrackingPage: React.FC = () => {
  const { toast } = useToast();

  const [orderNumber, setOrderNumber] = useState<string>('SO-20261108-1001');
  const [phone, setPhone] = useState<string>('081234567890');
  const [honeypot, setHoneypot] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(DEMO_ORDERS['SO-20261108-1001'].data);

  const cleanPhone = (val: string) => {
    let p = val.replace(/[^0-9]/g, '');
    if (p.startsWith('62')) p = '0' + p.substring(2);
    return p;
  };

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    if (honeypot) {
      toast.error('Pencarian dibatalkan oleh proteksi keamanan.', 'Deteksi Bot');
      return;
    }

    const trimmedOrder = orderNumber.trim().toUpperCase();
    const normalizedPhone = cleanPhone(phone.trim());

    if (!trimmedOrder) {
      setErrorMessage('Nomor SPK wajib diisi.');
      return;
    }

    if (!normalizedPhone || normalizedPhone.length < 9) {
      setErrorMessage('Nomor WhatsApp verifikasi wajib diisi (minimal 9 digit).');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Coba panggil endpoint API backend publik jika tersedia
      let foundData: TrackedOrder | null = null;
      try {
        const res = await api.post('/public/orders/track', {
          orderNumber: trimmedOrder,
          phone: normalizedPhone,
          _hp_verification: honeypot || '',
        });
        if (res.data?.success && res.data?.data) {
          foundData = res.data.data;
        }
      } catch (apiErr: any) {
        // Fallback ke catalog demo jika endpoint belum dipasang di backend
      }

      // 2. Evaluasi terhadap catalog demo terverifikasi
      if (!foundData) {
        const demoMatch = DEMO_ORDERS[trimmedOrder];
        if (demoMatch) {
          const matchPhone = cleanPhone(demoMatch.phone);
          if (matchPhone === normalizedPhone) {
            foundData = demoMatch.data;
          }
        }
      }

      if (foundData) {
        setTrackedOrder(foundData);
        toast.success(`Data pesanan SPK ${trimmedOrder} berhasil diverifikasi.`, 'Pelacakan Ditemukan');
      } else {
        setTrackedOrder(null);
        setErrorMessage(
          'Pesanan dengan kombinasi nomor SPK dan nomor WhatsApp tersebut tidak ditemukan. Demi privasi, data hanya ditampilkan jika nomor WhatsApp cocok dengan berkas SPK resmi.'
        );
        toast.error('Kombinasi nomor SPK & nomor WhatsApp tidak cocok.', 'Pencarian Gagal');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyDemo = (demoKey: string) => {
    const demo = DEMO_ORDERS[demoKey];
    if (demo) {
      setOrderNumber(demo.data.orderNumber);
      setPhone(demo.phone);
      setErrorMessage(null);
      setTrackedOrder(demo.data);
      toast.info(`Memuat data demo SPK ${demo.data.orderNumber}`, 'Demo Shortcut');
    }
  };

  const formatRupiah = (val?: number) => {
    if (!val) return 'Rp 0';
    return `Rp ${val.toLocaleString('id-ID')}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-orange-600 transition-colors">Beranda</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/showroom" className="hover:text-orange-600 transition-colors">Katalog Showroom</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-slate-800 dark:text-slate-200 font-semibold">Lacak Pesanan SPK</span>
      </div>

      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <PackageCheck className="h-3.5 w-3.5 text-orange-600" />
          <span>Transparansi Surat Pesanan Kendaraan (SPK)</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f172a] dark:text-[#f1f5f9] font-heading">
          Pelacak Status Pemesanan Mobil
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Pantau tahapan pesanan unit kendaraan Anda secara langsung dari penerbitan berkas, verifikasi leasing, alokasi armada PDI 160-titik, hingga Berita Acara Serah Terima (BASTK).
        </p>
      </div>

      {/* SPK Lookup Card */}
      <div className="max-w-3xl mx-auto bg-[#fcfdfe] dark:bg-[#111827] rounded-[24px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
        <form onSubmit={handleLookup} className="space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="orderNumber" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Nomor SPK Resmi <span className="text-red-500">*</span></span>
                <span className="text-[10px] text-slate-400 font-mono">Format: SO-YYYYMMDD-XXXX</span>
              </Label>
              <Input
                id="orderNumber"
                type="text"
                placeholder="Contoh: SO-20261108-1001"
                value={orderNumber}
                onChange={(e) => {
                  setOrderNumber(e.target.value.toUpperCase());
                  setErrorMessage(null);
                }}
                className="h-11 rounded-[10px] font-mono text-xs sm:text-sm uppercase"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Nomor WhatsApp Pemesan <span className="text-red-500">*</span></span>
                <span className="text-[10px] text-slate-400">Verifikasi 2-Faktor</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrorMessage(null);
                }}
                className="h-11 rounded-[10px] font-mono text-xs sm:text-sm"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memverifikasi Berkas SPK...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>Lacak Status Pemesanan</span>
              </>
            )}
          </Button>
        </form>

        {/* Demo Shortcuts */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
            <KeyRound className="h-3.5 w-3.5 text-orange-600" />
            <span>Pilihan Cepat Pengujian Demo (Klik untuk Mencoba):</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleApplyDemo('SO-20261108-1001')}
              className={`px-3 py-1.5 rounded-[8px] text-[11px] font-mono font-semibold border transition-all ${
                orderNumber === 'SO-20261108-1001'
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
              }`}
            >
              SO-20261108-1001 (Innova Zenix &bull; PDI 160-Titik)
            </button>
            <button
              type="button"
              onClick={() => handleApplyDemo('SO-20261102-1045')}
              className={`px-3 py-1.5 rounded-[8px] text-[11px] font-mono font-semibold border transition-all ${
                orderNumber === 'SO-20261102-1045'
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
              }`}
            >
              SO-20261102-1045 (Civic RS &bull; Verifikasi Leasing)
            </button>
            <button
              type="button"
              onClick={() => handleApplyDemo('SO-20261025-0982')}
              className={`px-3 py-1.5 rounded-[8px] text-[11px] font-mono font-semibold border transition-all ${
                orderNumber === 'SO-20261025-0982'
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
              }`}
            >
              SO-20261025-0982 (BMW 320i &bull; Selesai BASTK)
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-4 rounded-[14px] text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}
      </div>

      {/* Tracked Order Result View */}
      {trackedOrder && (
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* Top Banner Status */}
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[24px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge className="bg-orange-600 text-white font-mono text-[11px] px-2.5 py-0.5 uppercase tracking-wider">
                  Status Terkini: Tahap {trackedOrder.currentStage} dari 5
                </Badge>
                <span className="text-xs text-slate-500 font-mono">
                  {new Date(trackedOrder.orderDate).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] dark:text-[#f1f5f9] tracking-tight">
                {trackedOrder.statusLabel}
              </h2>
              <p className="text-xs text-slate-500">
                Nomor Berkas SPK: <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{trackedOrder.orderNumber}</span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <a
                href={`https://wa.me/6281200000000?text=Halo%20AutoMobil,%20saya%20ingin%20menanyakan%20status%20SPK%20${trackedOrder.orderNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Konsultasi Progres SPK</span>
              </a>
            </div>
          </div>

          {/* 5-Stage Stepper Timeline */}
          <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[24px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-base font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-600" />
                <span>Timeline Tahapan Pemesanan Kendaraan</span>
              </h3>
              <span className="text-xs text-slate-500 font-mono">5 Tahap Menuju BASTK</span>
            </div>

            <div className="relative">
              {/* Stepper items */}
              <div className="space-y-6 sm:space-y-8">
                {trackedOrder.steps.map((step, idx) => {
                  const isCompleted = step.status === 'COMPLETED';
                  const isInProgress = step.status === 'IN_PROGRESS';
                  const isPending = step.status === 'PENDING';

                  return (
                    <div key={step.step} className="flex items-start gap-4 sm:gap-6 relative group">
                      {/* Vertical line connector */}
                      {idx < trackedOrder.steps.length - 1 && (
                        <div
                          className={`absolute left-4 sm:left-5 top-10 bottom-[-24px] sm:bottom-[-32px] w-0.5 ${
                            isCompleted ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      )}

                      {/* Icon Badge */}
                      <div
                        className={`h-8 sm:h-10 w-8 sm:w-10 rounded-full flex items-center justify-center shrink-0 z-10 transition-colors ${
                          isCompleted
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : isInProgress
                            ? 'bg-orange-600 text-white ring-4 ring-orange-100 dark:ring-orange-950/60 shadow-xs'
                            : 'bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="h-4 sm:h-5 w-4 sm:w-5" />
                        ) : isInProgress ? (
                          <Loader2 className="h-4 sm:h-5 w-4 sm:w-5 animate-spin" />
                        ) : (
                          <span className="text-xs sm:text-sm font-mono font-bold">{step.step}</span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4
                            className={`text-sm sm:text-base font-bold ${
                              isCompleted || isInProgress
                                ? 'text-[#0f172a] dark:text-[#f1f5f9]'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {step.step}. {step.label}
                          </h4>

                          {step.date && (
                            <span className="text-[11px] font-mono text-slate-500">
                              {step.date}
                            </span>
                          )}
                        </div>

                        <p
                          className={`text-xs leading-relaxed ${
                            isInProgress
                              ? 'text-orange-900 dark:text-orange-200 font-medium'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {step.description}
                        </p>

                        {isInProgress && (
                          <Badge className="bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[10px] font-bold mt-1">
                            Sedang Dikerjakan oleh Tim Showroom
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2-Column Detail Cards: Vehicle & Customer Masked PII + Finance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Unit & Customer Information (Zero-Trust PII Masked) */}
            <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Car className="h-4 w-4 text-orange-600" />
                  <span>Rincian Armada &amp; Pemesan Terproteksi</span>
                </span>
                <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-300">
                  PDP UU 27/2022 Masked
                </Badge>
              </div>

              {/* Vehicle Mini Card */}
              <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-[12px] border border-slate-200 dark:border-slate-800">
                <div className="h-14 w-20 rounded-[8px] bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0">
                  <img
                    src={trackedOrder.vehicle.photoUrl}
                    alt={trackedOrder.vehicle.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-[#0f172a] dark:text-[#f1f5f9] truncate">
                    {trackedOrder.vehicle.title}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    Warna: {trackedOrder.vehicle.color} &bull; {trackedOrder.vehicle.transmission}
                  </p>
                </div>
              </div>

              {/* Data Rows */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Nama Pemesan (Masked):</span>
                  <span className="font-mono font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                    {maskName(trackedOrder.customer.fullName)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Nomor WhatsApp (Masked):</span>
                  <span className="font-mono font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                    {maskPhone(trackedOrder.customer.phone)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Nomor Rangka VIN (Masked):</span>
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                    {maskVin(trackedOrder.vehicle.vin)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Plat Nomor Kendaraan (Masked):</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {maskPlate(trackedOrder.vehicle.plateNumber)}
                  </span>
                </div>

                <div className="flex justify-between py-1 text-slate-600 dark:text-slate-400">
                  <span>Konsultan Pendamping:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {trackedOrder.handover.representative}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Financial Transparency Summary (Zero Dealer Margin/Cost Leak) */}
            <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <FileCheck className="h-4 w-4 text-orange-600" />
                  <span>Transparansi Finansial Pemesanan SPK</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">Public Consumer View</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Total Harga SPK (OTR):</span>
                  <span className="font-mono font-black text-sm text-[#0f172a] dark:text-[#f1f5f9]">
                    {formatRupiah(trackedOrder.finance.totalPrice)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Uang Muka / Tanda Jadi Masuk:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {formatRupiah(trackedOrder.finance.dpPaid)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800/60 text-slate-600 dark:text-slate-400">
                  <span>Sisa Tagihan Pelunasan:</span>
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                    {formatRupiah(trackedOrder.finance.outstandingBalance)}
                  </span>
                </div>

                <div className="space-y-1 py-1">
                  <span className="text-slate-500 block">Skema Pembayaran:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                    {trackedOrder.finance.financingMethod}
                  </span>
                </div>

                <div className="space-y-1 py-1">
                  <span className="text-slate-500 block">Status Pembayaran:</span>
                  <Badge className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                    {trackedOrder.finance.paymentStatus}
                  </Badge>
                </div>
              </div>

              {/* Handover estimate box */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-[12px] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-orange-600" />
                  <span>Estimasi Serah Terima BASTK:</span>
                </p>
                <p className="font-mono font-bold text-orange-600 dark:text-orange-400">
                  {trackedOrder.handover.estimatedDate}
                </p>
                <p className="text-[11px] text-slate-500 leading-snug">
                  Lokasi: {trackedOrder.handover.location}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
