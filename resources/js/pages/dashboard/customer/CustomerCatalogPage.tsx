import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi, publicApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Textarea } from '../../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import {
  Search,
  Car,
  Calculator,
  Phone,
  MessageSquare,
  CheckCircle2,
  Send,
  RotateCcw,
  Filter,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CustomerCatalogPage: React.FC = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedTransmission, setSelectedTransmission] = useState('ALL');

  // Modal Simulasi Kredit Cepat
  const [simulationVehicle, setSimulationVehicle] = useState<any>(null);
  const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [annualRate, setAnnualRate] = useState<number>(8);

  // Modal Inquiry Tanya di Web
  const [inquiryVehicle, setInquiryVehicle] = useState<any>(null);
  const [inquiryForm, setInquiryForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    message: '',
    preferredContact: 'WHATSAPP' as 'WHATSAPP' | 'PHONE' | 'EMAIL',
  });
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  // Ambil data mobil showroom yang berstatus AVAILABLE
  const { data: vehiclesRes, isLoading } = useQuery({
    queryKey: ['customer-catalog-vehicles', search, selectedBrand, selectedTransmission],
    queryFn: () =>
      vehicleApi.getVehicles({
        search: search.trim() || undefined,
        status: 'AVAILABLE',
        limit: 100,
      }),
  });

  const vehicles = Array.isArray(vehiclesRes?.data?.items) ? vehiclesRes.data.items : [];

  // Filter Brand unik yang ada di showroom
  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    vehicles.forEach((v: any) => {
      const b = v.brand || v.variant?.model?.brand?.name;
      if (b) set.add(b);
    });
    return Array.from(set).sort();
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v: any) => {
      const brand = v.brand || v.variant?.model?.brand?.name || '';
      const transmission = v.transmission || v.variant?.transmission || '';

      const matchBrand = selectedBrand === 'ALL' || brand.toLowerCase() === selectedBrand.toLowerCase();
      const matchTrans =
        selectedTransmission === 'ALL' ||
        transmission.toLowerCase().includes(selectedTransmission.toLowerCase());

      return matchBrand && matchTrans;
    });
  }, [vehicles, selectedBrand, selectedTransmission]);

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  // Perhitungan simulasi kredit instan
  const simulationResult = useMemo(() => {
    if (!simulationVehicle) return null;
    const price = Number(simulationVehicle.price || simulationVehicle.selling_price || 0);
    const dpAmount = price * (downPaymentPercent / 100);
    const principal = price - dpAmount;
    const monthlyRate = annualRate / 100 / 12;
    const monthlyCost =
      monthlyRate === 0
        ? principal / tenorMonths
        : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -tenorMonths));

    return {
      price,
      dpAmount,
      principal,
      monthlyCost: Math.round(monthlyCost),
    };
  }, [simulationVehicle, downPaymentPercent, tenorMonths, annualRate]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedBrand('ALL');
    setSelectedTransmission('ALL');
  };

  const handleOpenInquiry = (v: any) => {
    const brandName = v.brand || v.variant?.model?.brand?.name || '';
    const modelName = v.model || v.variant?.model?.name || '';
    setInquiryVehicle(v);
    setInquirySuccess(false);
    setInquiryForm({
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      email: user?.email || '',
      message: `Halo AutoMobil, saya tertarik dengan unit ${v.title || `${brandName} ${modelName}`}. Apakah unit ini siap untuk dijadwalkan inspeksi / test drive?`,
      preferredContact: 'WHATSAPP',
    });
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryVehicle) return;

    if (!inquiryForm.fullName.trim() || !inquiryForm.phone.trim() || !inquiryForm.message.trim()) {
      alert('Mohon lengkapi nama, nomor telepon, dan pesan Anda.');
      return;
    }

    setIsSubmittingInquiry(true);
    try {
      await publicApi.submitInquiry({
        fullName: inquiryForm.fullName.trim(),
        phone: inquiryForm.phone.trim(),
        email: inquiryForm.email.trim() || undefined,
        vehicleId: inquiryVehicle.id,
        message: inquiryForm.message.trim(),
        preferredContact: inquiryForm.preferredContact,
      });
      setInquirySuccess(true);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Gagal mengirimkan pesan. Silakan coba kembali.');
    } finally {
      setIsSubmittingInquiry(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ========================================================
          1. HEADER BAR RINGKAS (DESIGN.md Section 8.1)
          ======================================================== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Katalog Armada Showroom
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Eksplorasi seluruh unit siap jalan bersertifikasi 160-titik inspeksi lengkap dengan simulasi angsuran instan.
          </p>
        </div>
      </div>

      {/* ========================================================
          2. SEARCH & FILTER BAR MENGGUNAKAN REUSABLE SELECT
          ======================================================== */}
      <div className="p-3 rounded-xl bg-card border border-border/80 shadow-xs flex flex-col md:flex-row items-center gap-2.5">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari merek, tipe mobil, tahun, atau varian..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Reusable Select: Filter Merek */}
          <div className="w-full md:w-44">
            <Select value={selectedBrand} onValueChange={setSelectedBrand}>
              <SelectTrigger className="w-full h-9">
                <SelectValue placeholder="Semua Merek" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Merek</SelectItem>
                {availableBrands.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reusable Select: Filter Transmisi */}
          <div className="w-full md:w-44">
            <Select value={selectedTransmission} onValueChange={setSelectedTransmission}>
              <SelectTrigger className="w-full h-9">
                <SelectValue placeholder="Semua Transmisi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Transmisi</SelectItem>
                <SelectItem value="Automatic">Otomatis (AT/CVT)</SelectItem>
                <SelectItem value="Manual">Manual (MT)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || selectedBrand !== 'ALL' || selectedTransmission !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              title="Reset Filter"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>

      {/* ========================================================
          3. GRID KARTU UNIT MOBIL (DESIGN.md Card Standard)
          Wadah h-48 terkunci agar gambar tidak distorted
          ======================================================== */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-muted-foreground font-mono">
          Memuat armada mobil showroom...
        </div>
      ) : filteredVehicles.length === 0 ? (
        <Card className="rounded-[14px] border border-dashed border-border bg-card text-center p-12 space-y-2">
          <p className="text-xs font-bold text-foreground">Tidak Ada Unit yang Cocok</p>
          <p className="text-[11px] text-muted-foreground">
            Coba ubah kata kunci pencarian atau reset filter merek dan transmisi Anda.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVehicles.map((v: any) => {
            const photoUrl =
              v.photos?.[0]?.photo_url ||
              v.primaryPhotoUrl ||
              'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=80';

            const brandName = v.brand || v.variant?.model?.brand?.name || '';
            const modelName = v.model || v.variant?.model?.name || '';
            const variantName = v.variant?.name || '';
            const manufactureYear = v.manufacture_year || v.year || '-';
            const transmission = v.transmission || v.variant?.transmission || 'Otomatis';

            return (
              <Card
                key={v.id}
                className="rounded-[14px] border border-border/80 bg-card overflow-hidden shadow-xs hover:border-zinc-300 transition-colors flex flex-col justify-between"
              >
                {/* Gambar Mobil Terkunci h-48 Object-Cover (Zero Distortion) */}
                <div className="relative h-48 w-full bg-slate-100 overflow-hidden shrink-0">
                  <img
                    src={photoUrl}
                    alt={v.title || `${brandName} ${modelName}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-2.5 left-2.5">
                    <Badge variant="outline" className="bg-emerald-50/95 text-emerald-800 border-emerald-200 text-[11px] font-semibold backdrop-blur-xs select-text">
                      Tersedia
                    </Badge>
                  </div>
                </div>

                {/* Konten Rincian Unit */}
                <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span>{brandName} • {manufactureYear}</span>
                      <span>{transmission}</span>
                    </div>
                    <p className="text-sm font-bold text-foreground line-clamp-1">
                      {v.title || `${modelName} ${variantName}`}
                    </p>
                    <p className="text-base font-bold font-mono text-orange-600 pt-1">
                      {formatRupiah(v.price || v.selling_price)}
                    </p>
                  </div>

                  {/* Tombol Aksi Reusable */}
                  <div className="pt-2 border-t border-border/60 space-y-2">
                    {/* Baris 1: Simulasi Kredit & Detail Unit */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        onClick={() => setSimulationVehicle(v)}
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold rounded-lg border-border gap-1 cursor-pointer"
                      >
                        <Calculator className="h-3.5 w-3.5 text-orange-600" />
                        <span>Kredit</span>
                      </Button>
                      <Link to={`/showroom/${v.id}`} className="w-full">
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full h-8 text-xs font-semibold rounded-lg border-border cursor-pointer"
                        >
                          <span>Detail</span>
                        </Button>
                      </Link>
                    </div>

                    {/* Baris 2: 2 Pilihan (Tanya di Web / WhatsApp) */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        onClick={() => handleOpenInquiry(v)}
                        variant="default"
                        size="sm"
                        className="h-8 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Tanya di Web</span>
                      </Button>

                      <a
                        href={`https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20tertarik%20dengan%20unit%20${encodeURIComponent(
                          v.title || `${brandName} ${modelName}`
                        )}%20(ID:%20${v.id})`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors text-center"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-700" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ========================================================
          4. MODAL DIALOG: TANYA DI WEB (Koneksi ke CRM Inquiries)
          ======================================================== */}
      <Dialog open={!!inquiryVehicle} onOpenChange={() => setInquiryVehicle(null)}>
        <DialogContent className="max-w-md rounded-[14px] border border-border bg-card p-5 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-zinc-900" />
              <span>Tanya Unit di Web</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {inquiryVehicle?.title || `${inquiryVehicle?.brand} ${inquiryVehicle?.model}`}
            </DialogDescription>
          </DialogHeader>

          {inquirySuccess ? (
            <div className="p-6 text-center space-y-3">
              <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-foreground">Pertanyaan Berhasil Terkirim</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Tim Advisor AutoMobil telah menerima inquiry Anda dan akan segera menghubungi nomor atau kontak pilihan Anda.
              </p>
              <div className="pt-2 grid grid-cols-2 gap-2">
                <Button
                  onClick={() => setInquiryVehicle(null)}
                  variant="outline"
                  className="w-full h-9 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </Button>
                <Link to="/dashboard/chat" className="w-full">
                  <Button
                    className="w-full h-9 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
                  >
                    Buka Chat Showroom
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitInquiry} className="space-y-3 pt-2 text-xs">
              <div className="space-y-1">
                <Label className="text-xs font-medium">Nama Lengkap</Label>
                <Input
                  value={inquiryForm.fullName}
                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Masukkan nama lengkap Anda"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Nomor WhatsApp / HP</Label>
                  <Input
                    value={inquiryForm.phone}
                    onChange={(e) => setInquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                    placeholder="0812xxxxxxx"
                    className="h-9 text-xs font-mono"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Email (Opsional)</Label>
                  <Input
                    type="email"
                    value={inquiryForm.email}
                    onChange={(e) => setInquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="nama@email.com"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Reusable Select: Preferensi Kontak */}
              <div className="space-y-1">
                <Label className="text-xs font-medium">Preferensi Dihubungi Melalui</Label>
                <Select
                  value={inquiryForm.preferredContact}
                  onValueChange={(val) =>
                    setInquiryForm((prev) => ({
                      ...prev,
                      preferredContact: val as 'WHATSAPP' | 'PHONE' | 'EMAIL',
                    }))
                  }
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="Pilih saluran kontak..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WHATSAPP">WhatsApp Chat</SelectItem>
                    <SelectItem value="PHONE">Telepon Langsung</SelectItem>
                    <SelectItem value="EMAIL">Email</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-medium">Pertanyaan atau Catatan Kebutuhan</Label>
                <Textarea
                  rows={3}
                  value={inquiryForm.message}
                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                  placeholder="Tuliskan pertanyaan Anda mengenai unit ini..."
                  className="text-xs resize-none"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setInquiryVehicle(null)}
                  className="h-8 text-xs rounded-lg cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingInquiry}
                  className="h-8 px-4 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 gap-1.5 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmittingInquiry ? 'Mengirim...' : 'Kirim Pertanyaan'}</span>
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ========================================================
          5. MODAL DIALOG: SIMULASI KREDIT INSTAN (DESIGN.md)
          ======================================================== */}
      <Dialog open={!!simulationVehicle} onOpenChange={() => setSimulationVehicle(null)}>
        <DialogContent className="max-w-md rounded-[14px] border border-border bg-card p-5 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <Calculator className="h-4 w-4 text-orange-600" />
              <span>Simulasi Kredit Instan</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {simulationVehicle?.title || `${simulationVehicle?.brand} ${simulationVehicle?.model}`}
            </DialogDescription>
          </DialogHeader>

          {simulationResult && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="p-3.5 rounded-xl bg-orange-50/60 border border-orange-200 text-center">
                <span className="text-[10px] uppercase font-bold tracking-wider text-orange-800 block">
                  Estimasi Angsuran Bulanan
                </span>
                <span className="text-2xl font-bold font-mono text-orange-950 mt-1 block">
                  {formatRupiah(simulationResult.monthlyCost)}
                  <span className="text-xs font-normal text-muted-foreground"> / bulan</span>
                </span>
                <span className="text-[11px] text-orange-800/80">
                  Tenor {tenorMonths} Bulan • DP {downPaymentPercent}% ({formatRupiah(simulationResult.dpAmount)})
                </span>
              </div>

              {/* Parameter Simulasi */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between font-mono">
                    <Label className="text-xs font-medium">Uang Muka (DP): {downPaymentPercent}%</Label>
                    <span>{formatRupiah(simulationResult.dpAmount)}</span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="60"
                    step="5"
                    value={downPaymentPercent}
                    onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                    className="w-full accent-orange-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-medium">Jangka Waktu (Tenor)</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {[12, 24, 36, 48, 60].slice(0, 4).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTenorMonths(t)}
                        className={`h-8 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          tenorMonths === t
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-muted-foreground border-border hover:bg-slate-50'
                        }`}
                      >
                        {t} Bln
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  onClick={() => setSimulationVehicle(null)}
                  variant="outline"
                  size="sm"
                  className="rounded-lg text-xs cursor-pointer"
                >
                  Tutup
                </Button>
                <a
                  href={`https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20ingin%20konsultasi%20kredit%20${encodeURIComponent(
                    simulationVehicle?.title || ''
                  )}%20dengan%20DP%20${downPaymentPercent}%%20tenor%20${tenorMonths}%20bulan.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Ajukan ke Leasing</span>
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerCatalogPage;
