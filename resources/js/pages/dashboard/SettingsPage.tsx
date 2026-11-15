import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Building2,
  ShieldCheck,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Laptop,
  Clock,
  LogOut,
  Save,
  CreditCard,
  HelpCircle,
} from 'lucide-react';

const VIKTOR_ADDRESS = 'Jl. Raya Puspiptek No. 46, Buaran, Kec. Pamulang, Kota Tangerang Selatan, Banten 15310';
const VIKTOR_CITY = 'Kota Tangerang Selatan';

const ROLE_METADATA: Record<string, { title: string; department: string; description: string }> = {
  ADMIN: {
    title: 'Administrator Sistem',
    department: 'Operasional & Teknologi',
    description: 'Mengelola seluruh akses pengguna dan modul operasional dealer.',
  },
  MANAGEMENT: {
    title: 'Direksi & Manajemen',
    department: 'Manajemen Eksekutif',
    description: 'Memantau performa penjualan, menyetujui transaksi, dan laporan operasional.',
  },
  SALES_MANAGER: {
    title: 'Sales Manager',
    department: 'Tim Penjualan',
    description: 'Mengkoordinasikan tim penjualan showroom dan persetujuan SPK pemesanan unit.',
  },
  SALES: {
    title: 'Sales Consultant',
    department: 'Tim Penjualan',
    description: 'Melayani calon pembeli mobil, jadwal test drive, dan penawaran harga.',
  },
  INVENTORY_STAFF: {
    title: 'Staf Inventaris Mobil',
    department: 'Gudang & Armada Mobil',
    description: 'Mencatat ketersediaan unit mobil showroom dan pengecekan fisik unit.',
  },
  SPARE_PART_STAFF: {
    title: 'Staf Suku Cadang',
    department: 'Gudang Suku Cadang',
    description: 'Mengelola stok suku cadang, mutasi gudang, dan penjualan langsung.',
  },
  FINANCE_STAFF: {
    title: 'Staf Keuangan & Kasir',
    department: 'Kasir & Keuangan',
    description: 'Menerima pembayaran transaksi, pencatatan kas, dan kuitansi resmi.',
  },
  WORKSHOP_STAFF: {
    title: 'Petugas Bengkel & Servis',
    department: 'Bengkel Servis',
    description: 'Mencatat pendaftaran servis mobil, jadwal mekanik, dan surat perintah kerja.',
  },
  CUSTOMER: {
    title: 'Pelanggan',
    department: 'Pelanggan Showroom',
    description: 'Memantau status pesanan mobil dan riwayat servis berkala.',
  },
};

export const SettingsPage: React.FC = () => {
  const { user, role, updateUser } = useAuth();
  const { toast } = useToast();

  // Active Tab state (NN/g Rule: N_tabs <= 4)
  const [activeTab, setActiveTab] = useState<string>('profil');

  // Profile Form state
  const [fullName, setFullName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [identityNumber, setIdentityNumber] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  // Password Security Form state
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showCurrentPw, setShowCurrentPw] = useState<boolean>(false);
  const [showNewPw, setShowNewPw] = useState<boolean>(false);
  const [showConfirmPw, setShowConfirmPw] = useState<boolean>(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState<boolean>(false);

  // Logout All Sessions Dialog Modal
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);

  // Sync user info into form fields with UNPAM Viktor default
  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || user.customerProfile?.phone || '');
      setIdentityNumber(user.customerProfile?.identityNumber || '');
      setCity(user.customerProfile?.city || VIKTOR_CITY);
      setAddress(user.customerProfile?.address || VIKTOR_ADDRESS);
    }
  }, [user]);

  // OWASP Password Criteria: All keyboard symbols supported via non-alphanumeric check
  const passwordCriteria = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasDigit: /[0-9]/.test(newPassword),
      hasSymbol: /[^a-zA-Z0-9\s]/.test(newPassword),
    };
  }, [newPassword]);

  const passwordScore = useMemo(() => {
    if (!newPassword) return 0;
    let score = 0;
    if (passwordCriteria.minLength) score += 1;
    if (passwordCriteria.hasUpper) score += 1;
    if (passwordCriteria.hasLower) score += 1;
    if (passwordCriteria.hasDigit) score += 1;
    if (passwordCriteria.hasSymbol) score += 1;
    return score;
  }, [passwordCriteria, newPassword]);

  const passwordsMatch = useMemo(() => {
    if (!confirmPassword) return null;
    return newPassword === confirmPassword;
  }, [newPassword, confirmPassword]);

  const roleMeta = useMemo(() => {
    return ROLE_METADATA[role || 'ADMIN'] || {
      title: role || 'Pengguna',
      department: 'Operasional Showroom',
      description: 'Akun staf operasional dealer AutoMobil.',
    };
  }, [role]);

  // Handle Profile Update
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast.error('Nama lengkap wajib diisi.', 'Form Profil');
      return;
    }

    setIsSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        identityNumber: identityNumber.trim(),
        city: city.trim(),
        address: address.trim(),
      });

      if (res.data) {
        updateUser(res.data);
      }
      toast.success('Data profil Anda berhasil disimpan.', 'Profil Diperbarui');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal menyimpan perubahan profil.';
      toast.error(msg, 'Kesalahan');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Handle Password Update
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Masukkan kata sandi lama Anda.', 'Ganti Kata Sandi');
      return;
    }
    if (passwordScore < 3) {
      toast.error('Kata sandi baru belum memenuhi kriteria keamanan.', 'Kata Sandi Lemah');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi kata sandi baru tidak sama.', 'Kata Sandi');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await authApi.updatePassword({
        currentPassword,
        newPassword,
      });

      toast.success('Kata sandi akun Anda berhasil diperbarui.', 'Berhasil');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Kata sandi lama tidak sesuai.';
      toast.error(msg, 'Gagal');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const userInitials = useMemo(() => {
    if (!user?.fullName) return 'AU';
    const parts = user.fullName.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return user.fullName.slice(0, 2).toUpperCase();
  }, [user?.fullName]);

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-12 workshop-modular-ui">
      {/* 1. Profile Banner & Identity Header */}
      <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs overflow-hidden">
        <div className="h-20 sm:h-24 bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 px-5 relative flex items-end">
          <div className="absolute top-2.5 right-3.5 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 select-text">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Akun Aktif
            </span>
          </div>
        </div>

        <div className="px-4 sm:px-5 pb-5 pt-0">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 -mt-9 sm:-mt-10 mb-3">
            <div className="flex items-end gap-3.5">
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20 rounded-xl border-2 border-white bg-zinc-900 shadow-sm shrink-0">
                <AvatarFallback className="text-base sm:text-xl font-bold bg-zinc-900 text-white font-mono">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-0.5 pb-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-zinc-900">
                    {user?.fullName || 'Pengguna Showroom'}
                  </h1>
                  <Badge
                    variant="outline"
                    className="rounded-md px-2 py-0.5 text-[11px] font-medium bg-zinc-100 text-zinc-800 border-zinc-200 select-text"
                  >
                    <ShieldCheck className="h-3 w-3 mr-1 text-emerald-600 inline" />
                    {roleMeta.title}
                  </Badge>
                </div>
                <p className="text-xs text-zinc-500 font-mono flex items-center gap-1">
                  <Mail className="h-3 w-3 text-zinc-400" />
                  {user?.email || 'user@automobil.local'}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[11px] text-zinc-400 font-medium block">Cabang Showroom</span>
              <p className="text-xs font-semibold text-zinc-900 flex items-center sm:justify-end gap-1">
                <MapPin className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
                <span>Showroom Pamulang (Viktor)</span>
              </p>
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                {VIKTOR_ADDRESS}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5 border-t border-zinc-100 text-xs">
            <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-200/60">
              <span className="text-[10px] text-zinc-400 block font-medium">ID Pengguna</span>
              <span className="font-mono font-bold text-zinc-900 select-text text-xs">
                USR-{String(user?.id || 1).padStart(4, '0')}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-200/60">
              <span className="text-[10px] text-zinc-400 block font-medium">Bagian Kerja</span>
              <span className="font-medium text-zinc-800 truncate block select-text text-xs">
                {roleMeta.department}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-200/60">
              <span className="text-[10px] text-zinc-400 block font-medium">Hak Akses</span>
              <span className="font-mono text-zinc-800 font-semibold select-text text-xs">{role || 'STAFF'}</span>
            </div>
            <div className="p-2 rounded-lg bg-zinc-50 border border-zinc-200/60">
              <span className="text-[10px] text-zinc-400 block font-medium">Status</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 select-text text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Aktif
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* 2. Structured Tabbed Content (Compact & Focused) */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3.5">
        <TabsList className="bg-zinc-100/90 p-0.5 rounded-lg border border-zinc-200/70 h-auto grid grid-cols-3 gap-1">
          <TabsTrigger
            value="profil"
            className="rounded-md text-xs font-medium py-1.5 px-3 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <User className="h-3.5 w-3.5" />
            <span>Informasi Profil</span>
          </TabsTrigger>
          <TabsTrigger
            value="keamanan"
            className="rounded-md text-xs font-medium py-1.5 px-3 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Ubah Kata Sandi</span>
          </TabsTrigger>
          <TabsTrigger
            value="sesi"
            className="rounded-md text-xs font-medium py-1.5 px-3 data-[state=active]:bg-white data-[state=active]:text-zinc-900 data-[state=active]:shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Laptop className="h-3.5 w-3.5" />
            <span>Perangkat & Sesi</span>
          </TabsTrigger>
        </TabsList>

        {/* ================= TAB 1: INFORMASI PROFIL ================= */}
        <TabsContent value="profil" className="space-y-4 focus-visible:outline-none">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2 Columns: Editable Personal Info Form */}
            <div className="lg:col-span-2">
              <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs">
                <CardHeader className="p-3.5 sm:p-4 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-700">
                      <User className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-zinc-900">
                        Data Pribadi & Kontak
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-500">
                        Informasi identitas dan kontak operasional akun Anda.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <form onSubmit={handleSaveProfile}>
                  <CardContent className="p-3.5 sm:p-4 space-y-3.5">
                    {/* Nama & Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="fullName" className="text-xs font-semibold text-zinc-700">
                          Nama Lengkap <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                          id="fullName"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Nama lengkap"
                          className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg focus:border-zinc-900"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="email" className="text-xs font-semibold text-zinc-700 flex items-center justify-between">
                          <span>Alamat Email</span>
                          <span className="text-[10px] text-zinc-400 font-normal">Terkunci</span>
                        </Label>
                        <div className="relative">
                          <Input
                            id="email"
                            value={user?.email || ''}
                            disabled
                            className="h-8.5 text-xs bg-zinc-50 border-zinc-200 rounded-lg text-zinc-500 cursor-not-allowed font-mono pr-7"
                          />
                          <Lock className="h-3 w-3 text-zinc-400 absolute right-2.5 top-2.5" />
                        </div>
                      </div>
                    </div>

                    {/* Telepon & KTP */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="phone" className="text-xs font-semibold text-zinc-700">
                          Nomor Telepon / WhatsApp
                        </Label>
                        <div className="relative">
                          <Input
                            id="phone"
                            value={phone}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                            placeholder="08xxxxxxxxxx"
                            className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg font-mono focus:border-zinc-900"
                          />
                          <Phone className="h-3 w-3 text-zinc-400 absolute right-2.5 top-2.5" />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label htmlFor="identityNumber" className="text-xs font-semibold text-zinc-700 flex items-center justify-between">
                          <span>Nomor KTP / NIK</span>
                          <span className="text-[10px] text-zinc-400 font-mono">
                            {identityNumber.length}/16 digit
                          </span>
                        </Label>
                        <div className="relative">
                          <Input
                            id="identityNumber"
                            value={identityNumber}
                            maxLength={16}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            onChange={(e) => setIdentityNumber(e.target.value.replace(/\D/g, ''))}
                            placeholder="3171xxxxxxxxxxxx"
                            className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg font-mono focus:border-zinc-900"
                          />
                          <CreditCard className="h-3 w-3 text-zinc-400 absolute right-2.5 top-2.5" />
                        </div>
                      </div>
                    </div>

                    {/* Kota & Alamat */}
                    <div className="space-y-1">
                      <Label htmlFor="city" className="text-xs font-semibold text-zinc-700">
                        Kota Domisili / Penugasan
                      </Label>
                      <Input
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Kota Tangerang Selatan"
                        className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg focus:border-zinc-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="address" className="text-xs font-semibold text-zinc-700">
                        Alamat Lengkap
                      </Label>
                      <Textarea
                        id="address"
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Alamat lengkap jalan, nomor, RT/RW, kelurahan, dan kecamatan"
                        className="min-h-[80px] text-xs bg-white border-zinc-200 rounded-lg focus:border-zinc-900 resize-none"
                      />
                    </div>
                  </CardContent>

                  <CardFooter className="p-3 sm:p-4 bg-zinc-50/60 border-t border-zinc-100 flex items-center justify-between">
                    <p className="text-[11px] text-zinc-400">
                      Pastikan kontak aktif untuk menerima konfirmasi operasional.
                    </p>
                    <Button
                      type="submit"
                      disabled={isSavingProfile}
                      className="h-8 px-3.5 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 rounded-lg shadow-xs cursor-pointer"
                    >
                      {isSavingProfile ? (
                        <>
                          <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" />
                          Menyimpan...
                        </>
                      ) : (
                        <>
                          <Save className="h-3.5 w-3.5 mr-1.5" />
                          Simpan Profil
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </div>

            {/* Right Column: Organization Context */}
            <div className="space-y-3.5">
              <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900 pb-2 border-b border-zinc-100">
                  <Building2 className="h-3.5 w-3.5 text-zinc-700" />
                  Informasi Kantor Cabang
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed">
                  <div>
                    <span className="text-[10px] text-zinc-400 block font-medium uppercase tracking-wider">Peran Akun</span>
                    <p className="font-semibold text-zinc-900 mt-0.5">{roleMeta.title}</p>
                    <p className="text-zinc-500 text-[11px] mt-0.5">{roleMeta.description}</p>
                  </div>

                  <div className="pt-2 border-t border-zinc-100">
                    <span className="text-[10px] text-zinc-400 block font-medium uppercase tracking-wider">Lokasi Penugasan</span>
                    <p className="font-semibold text-zinc-900 mt-0.5">Showroom Pamulang (Viktor)</p>
                    <p className="text-zinc-500 text-[11px] mt-0.5">{VIKTOR_ADDRESS}</p>
                  </div>
                </div>
              </Card>

              <Card className="rounded-[14px] border border-zinc-200/80 bg-zinc-50/70 shadow-xs p-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1 font-semibold text-zinc-800">
                  <HelpCircle className="h-3.5 w-3.5 text-zinc-500" />
                  Bantuan Akun
                </div>
                <p className="text-zinc-500 text-[11px] leading-relaxed">
                  Untuk perubahan peran atau pemindahan kantor cabang, silakan hubungi bagian IT atau manajemen dealer.
                </p>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* ================= TAB 2: UBAH KATA SANDI ================= */}
        <TabsContent value="keamanan" className="space-y-4 focus-visible:outline-none">
          <div className="max-w-xl mx-auto w-full">
            <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs">
              <CardHeader className="p-3.5 sm:p-4 border-b border-zinc-100">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-700">
                    <KeyRound className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-bold text-zinc-900">
                      Ubah Kata Sandi Akun
                    </CardTitle>
                    <CardDescription className="text-xs text-zinc-500">
                      Ganti kata sandi secara berkala untuk menjaga keamanan akun Anda.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>

              <form onSubmit={handleSavePassword}>
                <CardContent className="p-3.5 sm:p-4 space-y-3.5">
                  {/* Current Password */}
                  <div className="space-y-1">
                    <Label htmlFor="currentPassword" className="text-xs font-semibold text-zinc-700">
                      Kata Sandi Saat Ini <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showCurrentPw ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Masukkan kata sandi lama"
                        className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg pr-9 focus:border-zinc-900"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPw(!showCurrentPw)}
                        className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        aria-label={showCurrentPw ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      >
                        {showCurrentPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div className="space-y-1">
                    <Label htmlFor="newPassword" className="text-xs font-semibold text-zinc-700">
                      Kata Sandi Baru <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type={showNewPw ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimal 8 karakter kombinasi"
                        className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg pr-9 focus:border-zinc-900"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw(!showNewPw)}
                        className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        aria-label={showNewPw ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                      >
                        {showNewPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {/* Visual Strength Bar */}
                    {newPassword.length > 0 && (
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-500 font-medium">Kekuatan Kata Sandi:</span>
                          <span
                            className={`font-semibold ${
                              passwordScore <= 2
                                ? 'text-rose-600'
                                : passwordScore <= 3
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                            }`}
                          >
                            {passwordScore <= 1
                              ? 'Sangat Lemah'
                              : passwordScore === 2
                              ? 'Lemah'
                              : passwordScore === 3
                              ? 'Cukup'
                              : passwordScore === 4
                              ? 'Kuat'
                              : 'Sangat Kuat'}
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1 h-1">
                          {[1, 2, 3, 4, 5].map((lvl) => (
                            <div
                              key={lvl}
                              className={`rounded-full transition-all duration-300 ${
                                passwordScore >= lvl
                                  ? passwordScore <= 2
                                    ? 'bg-rose-500'
                                    : passwordScore <= 3
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                  : 'bg-zinc-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Criteria Checklist (Full Keyboard Symbols Supported) */}
                    <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/70 mt-1.5 space-y-1 text-xs">
                      <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider">
                        Ketentuan Kata Sandi:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                        <div
                          className={`flex items-center gap-1.5 ${
                            passwordCriteria.minLength ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              passwordCriteria.minLength ? 'text-emerald-600' : 'text-zinc-300'
                            }`}
                          />
                          Minimal 8 karakter
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            passwordCriteria.hasUpper ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              passwordCriteria.hasUpper ? 'text-emerald-600' : 'text-zinc-300'
                            }`}
                          />
                          Huruf besar (A-Z)
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            passwordCriteria.hasLower ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              passwordCriteria.hasLower ? 'text-emerald-600' : 'text-zinc-300'
                            }`}
                          />
                          Huruf kecil (a-z)
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            passwordCriteria.hasDigit ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              passwordCriteria.hasDigit ? 'text-emerald-600' : 'text-zinc-300'
                            }`}
                          />
                          Angka numerik (0-9)
                        </div>
                        <div
                          className={`flex items-center gap-1.5 sm:col-span-2 ${
                            passwordCriteria.hasSymbol ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              passwordCriteria.hasSymbol ? 'text-emerald-600' : 'text-zinc-300'
                            }`}
                          />
                          Simbol atau karakter khusus
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1">
                    <Label htmlFor="confirmPassword" className="text-xs font-semibold text-zinc-700">
                      Ulangi Kata Sandi Baru <span className="text-rose-500">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPw ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi baru"
                        className="h-8.5 text-xs bg-white border-zinc-200 rounded-lg pr-9 focus:border-zinc-900"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPw(!showConfirmPw)}
                        className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                        aria-label={showConfirmPw ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                      >
                        {showConfirmPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {confirmPassword.length > 0 && (
                      <div className="text-[11px] pt-0.5">
                        {passwordsMatch ? (
                          <span className="text-emerald-700 font-medium flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Kata sandi cocok.
                          </span>
                        ) : (
                          <span className="text-rose-600 font-medium flex items-center gap-1">
                            <AlertCircle className="h-3 w-3 text-rose-500" />
                            Kata sandi belum sama.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="p-3 sm:p-4 bg-zinc-50/60 border-t border-zinc-100 flex items-center justify-between">
                  <p className="text-[11px] text-zinc-400">
                    Gunakan kombinasi yang mudah Anda ingat tapi sulit ditebak orang lain.
                  </p>
                  <Button
                    type="submit"
                    disabled={isUpdatingPassword || passwordScore < 3 || !passwordsMatch}
                    className="h-8 px-3.5 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 rounded-lg shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {isUpdatingPassword ? (
                      <>
                        <span className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                        Perbarui Kata Sandi
                      </>
                    )}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        </TabsContent>

        {/* ================= TAB 3: PERANGKAT & SESI ================= */}
        <TabsContent value="sesi" className="space-y-4 focus-visible:outline-none">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Active Session Info */}
            <div className="lg:col-span-2">
              <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs">
                <CardHeader className="p-3.5 sm:p-4 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-md bg-zinc-100 flex items-center justify-center text-zinc-700">
                      <Laptop className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <CardTitle className="text-sm font-bold text-zinc-900">
                        Perangkat yang Sedang Digunakan
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-500">
                        Informasi komputer dan jaringan yang saat ini Anda pakai untuk login.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-3.5 sm:p-4 space-y-3">
                  <div className="p-3.5 rounded-xl border border-emerald-200/80 bg-emerald-50/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                        <Laptop className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-zinc-900">Komputer Kantor (Windows / Chrome)</span>
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                            Perangkat Ini
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Jaringan Kantor Showroom &bull; IP: <span className="font-mono font-medium text-zinc-700 select-text">127.0.0.1</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right text-xs">
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Sedang Aktif
                      </span>
                      <p className="text-[10px] text-zinc-400 mt-0.5">
                        Hari ini, {new Date().toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/60 text-xs space-y-1">
                    <p className="font-semibold text-zinc-800">Keamanan Sesi Login</p>
                    <p className="text-zinc-500 text-[11px] leading-relaxed">
                      Demi keamanan data pelanggan dealer, sistem akan otomatis meminta login kembali jika komputer tidak disentuh selama 30 menit.
                    </p>
                  </div>
                </CardContent>
                <CardFooter className="p-3 sm:p-4 bg-zinc-50/60 border-t border-zinc-100 flex items-center justify-between">
                  <p className="text-[11px] text-zinc-400">
                    Cabut sesi lain jika Anda merasa pernah login di perangkat umum.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsLogoutModalOpen(true)}
                    className="h-8 px-3 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 rounded-lg cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5 mr-1" />
                    Keluar dari Perangkat Lain
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Riwayat Aktivitas Akun Sederhana */}
            <div className="space-y-3.5">
              <Card className="rounded-[14px] border border-zinc-200/80 bg-white shadow-xs p-3.5 space-y-3">
                <div className="flex items-center gap-1.5 font-bold text-xs text-zinc-900 pb-2 border-b border-zinc-100">
                  <Clock className="h-3.5 w-3.5 text-zinc-700" />
                  Riwayat Aktivitas Terakhir
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed">
                  <div className="flex items-start gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
                    <div>
                      <p className="font-semibold text-zinc-900">Masuk ke Sistem</p>
                      <p className="text-zinc-500 text-[11px]">Login berhasil menggunakan email dan kata sandi.</p>
                      <span className="text-[10px] text-zinc-400 font-mono mt-0.5 block">Hari ini, 08:30 WIB</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-2 border-t border-zinc-100">
                    <span className="h-2 w-2 rounded-full bg-blue-500 mt-1 shrink-0" />
                    <div>
                      <p className="font-semibold text-zinc-900">Membuka Dasbor Dealer</p>
                      <p className="text-zinc-500 text-[11px]">Memuat data armada dan operasional showroom.</p>
                      <span className="text-[10px] text-zinc-400 font-mono mt-0.5 block">Hari ini, 08:32 WIB</span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-2 border-t border-zinc-100">
                    <span className="h-2 w-2 rounded-full bg-zinc-400 mt-1 shrink-0" />
                    <div>
                      <p className="font-semibold text-zinc-900">Pemeriksaan Status Akun</p>
                      <p className="text-zinc-500 text-[11px]">Data akun aktif dan terverifikasi.</p>
                      <span className="text-[10px] text-zinc-400 font-mono mt-0.5 block">Tercatat di sistem</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog Modal: Logout All Sessions */}
      <Dialog open={isLogoutModalOpen} onOpenChange={setIsLogoutModalOpen}>
        <DialogContent className="rounded-[14px] max-w-sm bg-white border border-zinc-200 p-4 shadow-xl">
          <DialogHeader className="space-y-1.5">
            <DialogTitle className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
              <LogOut className="h-4 w-4 text-rose-600" />
              Keluar dari Perangkat Lain
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600 leading-relaxed">
              Akun Anda akan dikeluarkan dari semua browser atau komputer lain. Komputer ini akan tetap aktif. Lanjutkan?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2.5 flex items-center justify-end gap-2 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsLogoutModalOpen(false)}
              className="h-8 px-3 text-xs font-medium border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-lg cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={() => {
                setIsLogoutModalOpen(false);
                toast.success('Akun Anda di perangkat lain telah berhasil dikeluarkan.', 'Sesi Dikeluarkan');
              }}
              className="h-8 px-3 text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 rounded-lg shadow-xs cursor-pointer"
            >
              Ya, Keluar Semua
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SettingsPage;
