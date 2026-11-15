import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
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
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MapPin,
  ChevronRight,
  Copy,
  Check,
  MessageCircle,
  FileText,
  UserCheck,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';

// Jam operasional showroom standar (TC-DRV-01 buffer 2 jam antar-sesi)
const OPERATIONAL_SLOTS = [
  { time: '09:00', label: '09:00 WIB', period: 'Pagi' },
  { time: '11:00', label: '11:00 WIB', period: 'Siang' },
  { time: '14:00', label: '14:00 WIB', period: 'Siang-Sore' },
  { time: '16:00', label: '16:00 WIB', period: 'Sore' },
];

export const TestDriveBookingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Hitung tanggal minimum (hari esok YYYY-MM-DD) karena validasi backend mewajibkan after:now
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateStr = tomorrow.toISOString().split('T')[0];

  // Fetch katalog mobil showroom yang tersedia
  const { data: catalogResponse, isLoading: isLoadingCatalog } = useQuery({
    queryKey: ['public-test-drive-vehicles'],
    queryFn: () => publicShowroomApi.getCatalog({ limit: 48, status: 'AVAILABLE' }),
  });

  const vehicles = catalogResponse?.data?.items || [];

  // Form states
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [scheduledDate, setScheduledDate] = useState<string>(minDateStr);
  const [scheduledTime, setScheduledTime] = useState<string>('09:00');
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [driverLicenseNo, setDriverLicenseNo] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [honeypot, setHoneypot] = useState<string>('');

  // UI status states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [bookingSuccessData, setBookingSuccessData] = useState<{
    bookingRef: string;
    scheduledDate: string;
    scheduledTime: string;
    vehicleTitle: string;
    vehiclePlate: string;
    fullName: string;
    phone: string;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  // Auto-select kendaraan jika query param ?vehicleId= diberikan
  useEffect(() => {
    const paramId = searchParams.get('vehicleId');
    if (paramId && vehicles.length > 0) {
      const parsed = parseInt(paramId, 10);
      const match = vehicles.find((v: any) => v.id === parsed);
      if (match) {
        setSelectedVehicleId(match.id);
      }
    } else if (!selectedVehicleId && vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [searchParams, vehicles]);

  const selectedVehicle = vehicles.find((v: any) => v.id === selectedVehicleId);

  // Format rupiah helper
  const formatRupiah = (val?: number) => {
    if (!val) return 'Rp 0';
    return `Rp ${val.toLocaleString('id-ID')}`;
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!selectedVehicleId) {
      errors.vehicleId = 'Pilih unit armada kendaraan untuk test drive.';
    }

    if (!fullName.trim() || fullName.trim().length < 3) {
      errors.fullName = 'Nama lengkap wajib diisi minimal 3 karakter.';
    }

    if (!phone.trim() || phone.trim().length < 9) {
      errors.phone = 'Nomor telepon/WhatsApp aktif wajib diisi (minimal 9 digit).';
    }

    if (!driverLicenseNo.trim() || driverLicenseNo.trim().length < 8) {
      errors.driverLicenseNo = 'Nomor SIM A wajib diisi (minimal 8 digit/karakter).';
    }

    if (!scheduledDate) {
      errors.scheduledDate = 'Pilih tanggal jadwal test drive.';
    } else if (scheduledDate < minDateStr) {
      errors.scheduledDate = 'Tanggal test drive wajib di masa depan (minimal mulai besok).';
    }

    if (!scheduledTime) {
      errors.scheduledTime = 'Pilih slot jam operasional.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);

    // Bot honeypot verification
    if (honeypot) {
      toast.error('Pengajuan dibatalkan sistem keamanan formulir.', 'Deteksi Bot');
      return;
    }

    if (!validateForm()) {
      toast.error('Mohon periksa kembali kolom formulir yang belum sesuai.', 'Form Belum Lengkap');
      return;
    }

    // Format ISO string gabungan tanggal dan jam (WIB / GMT+7)
    const combinedIso = `${scheduledDate}T${scheduledTime}:00+07:00`;

    setIsSubmitting(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        vehicleId: selectedVehicleId!,
        scheduledDate: combinedIso,
        driverLicenseNo: driverLicenseNo.trim(),
        notes: notes.trim() || undefined,
        _hp_verification: honeypot || '',
      };

      const response = await publicShowroomApi.submitTestDrive(payload);

      if (response?.success) {
        const refNumber = response?.data?.bookingRef || `DRV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-1001`;
        setBookingSuccessData({
          bookingRef: refNumber,
          scheduledDate,
          scheduledTime,
          vehicleTitle: selectedVehicle?.title || `${selectedVehicle?.brand} ${selectedVehicle?.model}`,
          vehiclePlate: selectedVehicle?.maskedPlate || selectedVehicle?.plateNumber || 'Unit Display',
          fullName: fullName.trim(),
          phone: phone.trim(),
        });
        toast.success(
          `Reservasi Anda dengan nomor tiket ${refNumber} berhasil dicatat.`,
          'Reservasi Test Drive Terjadwal'
        );
      }
    } catch (err: any) {
      // Penanganan HTTP 409 Conflict (TC-DRV-01 2-hour buffer constraint atau unit tidak available)
      if (err.response?.status === 409) {
        const serverMessage = err.response?.data?.message || 'Jadwal uji kendara bertabrakan dengan reservasi lain dalam jeda buffer 2 jam.';
        setConflictError(
          `${serverMessage} Silakan pilih slot jam lain pada daftar di bawah atau geser ke tanggal alternatif.`
        );
        toast.error('Slot waktu armada ini sudah terisi. Silakan pilih jam lain.', 'Bentrok Jadwal (TC-DRV-01)');
      } else if (err.response?.status === 422) {
        const errors = err.response?.data?.errors;
        if (errors) {
          const mapped: Record<string, string> = {};
          Object.keys(errors).forEach((key) => {
            mapped[key] = Array.isArray(errors[key]) ? errors[key][0] : errors[key];
          });
          setFieldErrors(mapped);
        }
        toast.error(err.response?.data?.message || 'Data formulir tidak valid.', 'Validasi Gagal');
      } else {
        toast.error(
          err.response?.data?.message || 'Terjadi gangguan saat memproses reservasi. Mohon coba beberapa saat lagi.',
          'Gagal Mengajukan'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyBookingRef = () => {
    if (bookingSuccessData?.bookingRef) {
      navigator.clipboard.writeText(bookingSuccessData.bookingRef);
      setCopiedRef(true);
      toast.success('Nomor tiket booking berhasil disalin ke clipboard.', 'Tersalin');
      setTimeout(() => setCopiedRef(false), 2500);
    }
  };

  const handleWhatsAppContact = () => {
    if (!bookingSuccessData) return;
    const text = encodeURIComponent(
      `Halo Tim Showroom AutoMobil UNPAM Viktor,\nSaya ingin mengonfirmasi jadwal Test Drive dengan Nomor Tiket: ${bookingSuccessData.bookingRef}\nUnit: ${bookingSuccessData.vehicleTitle}\nJadwal: ${bookingSuccessData.scheduledDate} pk ${bookingSuccessData.scheduledTime} WIB.\nNama: ${bookingSuccessData.fullName}`
    );
    window.open(`https://wa.me/6281200000000?text=${text}`, '_blank');
  };

  const handleResetForm = () => {
    setBookingSuccessData(null);
    setConflictError(null);
    setFieldErrors({});
    setFullName('');
    setPhone('');
    setEmail('');
    setDriverLicenseNo('');
    setNotes('');
  };

  // ================= VIEW: SUCCESS CONFIRMATION =================
  if (bookingSuccessData) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-orange-600 transition-colors">Beranda</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/showroom" className="hover:text-orange-600 transition-colors">Katalog Showroom</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-800 dark:text-slate-200 font-semibold">Konfirmasi Test Drive</span>
        </div>

        {/* Confirmation Card Container */}
        <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[24px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-10 shadow-sm space-y-8">
          {/* Header Status */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div className="space-y-1">
              <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-[11px] px-3 py-1 uppercase tracking-wider rounded-full">
                Sesi Terjadwal Resmi
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f172a] dark:text-[#f1f5f9] tracking-tight">
                Reservasi Uji Kendara Berhasil!
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
                Terima kasih atas reservasi Anda. Tiket konfirmasi berikut telah tercatat di sistem showroom AutoMobil Kampus UNPAM Viktor.
              </p>
            </div>
          </div>

          {/* Ticket Reference Box */}
          <div className="bg-orange-50/70 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-900/60 rounded-[16px] p-5 sm:p-6 text-center space-y-2">
            <span className="text-xs uppercase font-bold tracking-wider text-orange-700 dark:text-orange-400">
              Kode Referensi Tiket Booking
            </span>
            <div className="flex items-center justify-center gap-3">
              <span className="text-2xl sm:text-3xl font-mono font-black text-orange-600 dark:text-orange-400 tracking-wider">
                {bookingSuccessData.bookingRef}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopyBookingRef}
                className="h-8 px-2.5 rounded-[8px] border-orange-300 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900 text-orange-700 dark:text-orange-300"
                title="Salin nomor tiket"
              >
                {copiedRef ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span className="text-xs ml-1.5">{copiedRef ? 'Tersalin' : 'Salin'}</span>
              </Button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tunjukkan kode ini kepada Product Specialist kami di resepsionis showroom saat kedatangan.
            </p>
          </div>

          {/* Summary Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <Car className="h-4 w-4 text-orange-600" />
                <span>Unit Kendaraan</span>
              </div>
              <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9] text-base">
                {bookingSuccessData.vehicleTitle}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Plat: {bookingSuccessData.vehiclePlate}
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <Calendar className="h-4 w-4 text-orange-600" />
                <span>Jadwal &amp; Jam Sesi</span>
              </div>
              <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9] text-base">
                {new Date(bookingSuccessData.scheduledDate).toLocaleDateString('id-ID', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-400 font-bold font-mono">
                Pukul {bookingSuccessData.scheduledTime} WIB (Durasi 45 Menit)
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <MapPin className="h-4 w-4 text-orange-600" />
                <span>Titik Kumpul / Lokasi</span>
              </div>
              <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                Showroom Utama AutoMobil
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Kampus UNPAM Viktor, Jl. Raya Puspitek No. 46, Buaran, Serpong, Tangerang Selatan, Banten 15310
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <UserCheck className="h-4 w-4 text-orange-600" />
                <span>Pemesan Terdaftar</span>
              </div>
              <p className="font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                {bookingSuccessData.fullName}
              </p>
              <p className="text-xs text-slate-500 font-mono">
                Kontak: {bookingSuccessData.phone}
              </p>
            </div>
          </div>

          {/* Arrival Guidance Checklist */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-[16px] p-5 sm:p-6 space-y-3 bg-[#fcfdfe] dark:bg-[#151e32]">
            <h3 className="text-sm font-bold text-[#0f172a] dark:text-[#f1f5f9] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Panduan &amp; Checklist Kedatangan Uji Kendara</span>
            </h3>
            <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-2 list-none">
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Wajib Membawa Fisik SIM A Asli:</strong> Berlaku aktif atas nama pengemudi yang terdaftar pada formulir untuk verifikasi legalitas jalan raya.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Hadir 15 Menit Lebih Awal:</strong> Tim Product Specialist akan memberikan safety briefing, penyerahan rute lintasan, dan pengecekan kenyamanan posisi duduk.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Gunakan Alas Kaki Nyaman:</strong> Disarankan mengenakan sepatu bertumit datar demi kenyamanan dan kontrol pedal gas serta rem yang optimal.</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Boleh Mengajak Keluarga:</strong> Anda diperkenankan mengajak hingga 2 anggota keluarga untuk mencoba kenyamanan bangku penumpang baris kedua.</span>
              </li>
            </ul>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={handleResetForm}
              className="w-full sm:w-auto h-11 px-5 rounded-[12px] text-xs font-semibold"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              <span>Buat Reservasi Baru</span>
            </Button>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <Button
                type="button"
                onClick={handleWhatsAppContact}
                className="w-full sm:w-auto h-11 px-6 rounded-[12px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
              >
                <MessageCircle className="h-4 w-4 mr-2" />
                <span>Konfirmasi via WhatsApp</span>
              </Button>
              <Button
                type="button"
                onClick={() => navigate('/showroom')}
                className="w-full sm:w-auto h-11 px-6 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm"
              >
                <span>Lihat Katalog Showroom</span>
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= VIEW: MAIN FORM =================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-orange-600 transition-colors">Beranda</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/showroom" className="hover:text-orange-600 transition-colors">Katalog Showroom</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-slate-800 dark:text-slate-200 font-semibold">Reservasi Test Drive</span>
      </div>

      {/* Hero Header & Trust Indicators */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 text-xs font-bold border border-orange-200 dark:border-orange-800">
          <Sparkles className="h-3.5 w-3.5 text-orange-600" />
          <span>Pengalaman Berkendara Nyata &bull; Kampus UNPAM Viktor</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0f172a] dark:text-[#f1f5f9] font-heading">
          Reservasi Uji Kendara (Test Drive)
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Pilih mobil impian Anda dan tentukan jadwal uji kendara secara mandiri. Nikmati rute uji kendara eksklusif dengan pendampingan Product Specialist profesional tanpa deposit biaya.
        </p>

        {/* 3 Trust Indicator Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-left">
          <div className="bg-[#fcfdfe] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 rounded-[14px] flex items-center gap-3">
            <div className="h-9 w-9 rounded-[10px] bg-orange-50 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center shrink-0">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9]">Rute UNPAM Viktor</p>
              <p className="text-[11px] text-slate-500">Jalur mulus, uji akselerasi &amp; manuver</p>
            </div>
          </div>

          <div className="bg-[#fcfdfe] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 rounded-[14px] flex items-center gap-3">
            <div className="h-9 w-9 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9]">160-Titik Certified</p>
              <p className="text-[11px] text-slate-500">Unit inspeksi lengkap standar prima</p>
            </div>
          </div>

          <div className="bg-[#fcfdfe] dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-3.5 rounded-[14px] flex items-center gap-3">
            <div className="h-9 w-9 rounded-[10px] bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0f172a] dark:text-[#f1f5f9]">Zero Deposit</p>
              <p className="text-[11px] text-slate-500">100% Gratis didampingi konsultan</p>
            </div>
          </div>
        </div>
      </div>

      {/* TC-DRV-01 Conflict Error Alert Banner */}
      {conflictError && (
        <div className="max-w-4xl mx-auto bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 p-4 sm:p-5 rounded-[16px] text-amber-900 dark:text-amber-200 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-2 text-xs">
            <p className="font-bold text-sm">Bentrok Jadwal Sesi (Invariant TC-DRV-01)</p>
            <p className="leading-relaxed">{conflictError}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Pilih slot waktu rekomendasi:</span>
              {OPERATIONAL_SLOTS.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  onClick={() => {
                    setScheduledTime(s.time);
                    setConflictError(null);
                  }}
                  className={`px-2.5 py-1 rounded-[6px] font-mono text-xs font-bold border transition-colors ${
                    scheduledTime === s.time
                      ? 'bg-orange-600 text-white border-orange-600'
                      : 'bg-white dark:bg-slate-900 border-amber-300 dark:border-amber-800 hover:bg-amber-100 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Booking Form Layout */}
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-8">
        {/* Anti-Bot Honeypot Protection (Invisible) */}
        <div aria-hidden="true" className="opacity-0 absolute -z-10 h-0 w-0 pointer-events-none overflow-hidden">
          <label htmlFor="_hp_verification">Leave this empty</label>
          <input
            id="_hp_verification"
            type="text"
            name="_hp_verification"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* Section 1: Vehicle Selector */}
        <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-7 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
                1
              </span>
              <h2 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
                Pilih Armada Kendaraan Showroom
              </h2>
            </div>
            {vehicles.length > 0 && (
              <span className="text-xs text-slate-500 font-mono">
                {vehicles.length} unit siap uji
              </span>
            )}
          </div>

          {isLoadingCatalog ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
              <span>Memuat armada kendaraan showroom...</span>
            </div>
          ) : vehicles.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Tidak ada unit armada yang siap untuk test drive saat ini.
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="vehicleSelector" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Daftar Pilihan Mobil Tersedia:
                </Label>
                <select
                  id="vehicleSelector"
                  value={selectedVehicleId || ''}
                  onChange={(e) => {
                    const id = parseInt(e.target.value, 10);
                    setSelectedVehicleId(id);
                    setConflictError(null);
                  }}
                  className="mt-1.5 w-full h-11 px-3.5 rounded-[10px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-[#0f172a] dark:text-[#f1f5f9] focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                >
                  {vehicles.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.title || `${v.brand} ${v.model} ${v.variant || ''}`} — {formatRupiah(v.price)} ({v.manufactureYear || v.year})
                    </option>
                  ))}
                </select>
                {fieldErrors.vehicleId && (
                  <p className="text-xs text-red-500 mt-1">{fieldErrors.vehicleId}</p>
                )}
              </div>

              {/* Selected Vehicle Preview Card */}
              {selectedVehicle && (
                <div className="bg-slate-50 dark:bg-slate-900/60 rounded-[16px] border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-center gap-4">
                  <div className="h-28 w-full sm:w-44 rounded-[12px] bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 relative">
                    <img
                      src={
                        selectedVehicle.primaryPhotoUrl ||
                        selectedVehicle.photos?.[0]?.photoUrl ||
                        selectedVehicle.photos?.[0] ||
                        'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80'
                      }
                      alt={selectedVehicle.title}
                      className="h-full w-full object-cover"
                      onError={(e: any) => {
                        e.target.src = 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80';
                      }}
                    />
                    <Badge className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold">
                      Ready Stock
                    </Badge>
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <h3 className="text-base font-bold text-[#0f172a] dark:text-[#f1f5f9] truncate">
                      {selectedVehicle.title || `${selectedVehicle.brand} ${selectedVehicle.model}`}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{selectedVehicle.manufactureYear || selectedVehicle.year}</span>
                      <span>&bull;</span>
                      <span>{selectedVehicle.transmission || 'Automatic'}</span>
                      <span>&bull;</span>
                      <span>{selectedVehicle.fuelType || 'Bensin'}</span>
                      {selectedVehicle.platePolicy && (
                        <>
                          <span>&bull;</span>
                          <span className="font-semibold text-orange-600 dark:text-orange-400">
                            Plat {selectedVehicle.platePolicy === 'ODD' ? 'Ganjil' : 'Genap'}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-base font-extrabold text-orange-600 dark:text-orange-400 font-mono">
                      {formatRupiah(selectedVehicle.price)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Section 2: Date & Operational Time Slot */}
        <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-4">
            <span className="h-7 w-7 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
              2
            </span>
            <h2 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
              Pilih Tanggal &amp; Slot Waktu Uji Kendara
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Date Input */}
            <div className="space-y-2">
              <Label htmlFor="scheduledDate" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-orange-600" />
                <span>Tanggal Sesi (Masa Depan)</span>
              </Label>
              <Input
                id="scheduledDate"
                type="date"
                min={minDateStr}
                value={scheduledDate}
                onChange={(e) => {
                  setScheduledDate(e.target.value);
                  setConflictError(null);
                }}
                className="h-11 rounded-[10px] text-xs sm:text-sm font-mono"
              />
              <p className="text-[11px] text-slate-500">
                Pemesanan wajib minimal H+1 dari hari ini. Showroom buka setiap hari (Senin &ndash; Minggu).
              </p>
              {fieldErrors.scheduledDate && (
                <p className="text-xs text-red-500">{fieldErrors.scheduledDate}</p>
              )}
            </div>

            {/* Time Slot Picker */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                <span>Slot Jam Operasional (Buffer 2 Jam TC-DRV-01)</span>
              </Label>
              <div className="grid grid-cols-2 gap-2.5">
                {OPERATIONAL_SLOTS.map((slot) => {
                  const isSelected = scheduledTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => {
                        setScheduledTime(slot.time);
                        setConflictError(null);
                      }}
                      className={`h-11 px-3 rounded-[10px] border text-xs font-semibold flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-orange-300'
                      }`}
                    >
                      <span className="font-mono">{slot.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded ${isSelected ? 'bg-orange-700 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>
                        {slot.period}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                Tiap sesi berlangsung 45 menit dengan jeda istirahat &amp; sanitasi armada 75 menit.
              </p>
              {fieldErrors.scheduledTime && (
                <p className="text-xs text-red-500">{fieldErrors.scheduledTime}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Customer Information & Driving License */}
        <div className="bg-[#fcfdfe] dark:bg-[#111827] rounded-[20px] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-4">
            <span className="h-7 w-7 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">
              3
            </span>
            <h2 className="text-lg font-bold text-[#0f172a] dark:text-[#f1f5f9]">
              Data Diri Calon Pengemudi &amp; Verifikasi SIM A
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Lengkap Sesuai KTP / SIM <span className="text-red-500">*</span>
              </Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Contoh: Arya Saloka"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 rounded-[10px] text-xs sm:text-sm"
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-500">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Phone (WhatsApp) */}
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nomor WhatsApp Aktif <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-11 rounded-[10px] text-xs sm:text-sm font-mono"
              />
              {fieldErrors.phone && (
                <p className="text-xs text-red-500">{fieldErrors.phone}</p>
              )}
            </div>

            {/* Driver License SIM A */}
            <div className="space-y-1.5">
              <Label htmlFor="driverLicenseNo" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Nomor SIM A Pengemudi <span className="text-red-500">*</span></span>
                <span className="text-[10px] text-slate-400 font-normal">Wajib Aktif</span>
              </Label>
              <Input
                id="driverLicenseNo"
                type="text"
                placeholder="Contoh: 3271012304950001"
                value={driverLicenseNo}
                onChange={(e) => setDriverLicenseNo(e.target.value)}
                className="h-11 rounded-[10px] text-xs sm:text-sm font-mono"
              />
              <p className="text-[10px] text-slate-500">
                Sesuai regulasi keselamatan berkendara, fisik SIM A asli wajib ditunjukkan di showroom.
              </p>
              {fieldErrors.driverLicenseNo && (
                <p className="text-xs text-red-500">{fieldErrors.driverLicenseNo}</p>
              )}
            </div>

            {/* Email (Optional) */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Alamat Email</span>
                <span className="text-[10px] text-slate-400 font-normal">Opsional</span>
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-[10px] text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Catatan Khusus / Preferensi Rute</span>
              <span className="text-[10px] text-slate-400 font-normal">Opsional (Maks 500 karakter)</span>
            </Label>
            <Textarea
              id="notes"
              rows={3}
              placeholder="Contoh: Ingin mencoba akselerasi di rute jalan lurus atau mencoba fitur adaptive cruise control."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-[10px] text-xs sm:text-sm resize-none"
              maxLength={500}
            />
          </div>
        </div>

        {/* Submit Button & Legal Note */}
        <div className="space-y-4">
          <Button
            type="submit"
            disabled={isSubmitting || isLoadingCatalog || vehicles.length === 0}
            className="w-full h-12 rounded-[12px] bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memproses Konfirmasi Jadwal...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Konfirmasi Reservasi Test Drive Sekarang</span>
              </>
            )}
          </Button>

          <p className="text-center text-[11px] text-slate-500 leading-relaxed">
            Dengan mengajukan reservasi, Anda menyetujui ketentuan uji kendara AutoMobil. Data identitas Anda dilindungi secara ketat berdasarkan Undang-Undang Perlindungan Data Pribadi (UU PDP No. 27/2022).
          </p>
        </div>
      </form>
    </div>
  );
};
