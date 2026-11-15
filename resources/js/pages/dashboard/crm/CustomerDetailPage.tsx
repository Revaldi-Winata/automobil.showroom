import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { CrmCustomer } from '../../../types/crm';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  ShieldCheck,
  Heart,
  Car,
  Clock,
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

// Formatter klasifikasi pelanggan agar tidak membocorkan enum database
export const formatClassification = (cls?: string | null): string => {
  switch (cls) {
    case 'INDIVIDUAL_REGULAR':
      return 'Pelanggan Reguler';
    case 'INDIVIDUAL_VIP':
      return 'Pelanggan VIP';
    case 'CORPORATE':
      return 'Entitas Korporasi';
    default:
      return cls ? cls.replace(/_/g, ' ') : 'Pelanggan Reguler';
  }
};

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR + 1 - i);

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const customerId = Number(id);

  const [activeTab, setActiveTab] = useState<'profile' | 'wishlist' | 'history'>('profile');
  const [isAddingWishlist, setIsAddingWishlist] = useState(false);

  // Wishlist Form states
  const [wishBrandId, setWishBrandId] = useState<string>('ALL');
  const [wishModelId, setWishModelId] = useState<string>('ALL');
  const [wishYearMin, setWishYearMin] = useState<string>('2021');
  const [wishYearMax, setWishYearMax] = useState<string>('2025');
  const [wishTransmission, setWishTransmission] = useState<string>('AUTOMATIC');
  const [wishColor, setWishColor] = useState<string>('');
  const [wishBudget, setWishBudget] = useState<string>('');
  const [wishNotes, setWishNotes] = useState<string>('');

  // 1. Fetch Customer Detail
  const { data: customerRes, isLoading } = useQuery({
    queryKey: ['crm-customer-detail', customerId],
    queryFn: () => crmApi.getCustomerById(customerId),
    enabled: !!customerId,
  });

  const customer: CrmCustomer | undefined = customerRes?.data;

  // 2. Fetch Master Brands & Models for Wishlist Form
  const { data: brandsData } = useQuery({
    queryKey: ['brands-list-wishlist'],
    queryFn: () => vehicleApi.getBrands(),
    enabled: isAddingWishlist,
  });
  const brands = brandsData?.data || [];

  const { data: modelsData } = useQuery({
    queryKey: ['models-list-wishlist', wishBrandId],
    queryFn: () => vehicleApi.getModels(wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined),
    enabled: isAddingWishlist && wishBrandId !== 'ALL',
  });
  const models = modelsData?.data || [];

  // 3. Fetch Wishlist Matches
  const { data: matchesData } = useQuery({
    queryKey: ['wishlist-matches'],
    queryFn: () => crmApi.getWishlistMatches(),
  });
  const matchesList = matchesData?.data?.items || [];

  // Mutation Add Wishlist
  const addWishlistMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createWishlist({
        customerId,
        brandId: wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined,
        modelId: wishModelId !== 'ALL' ? Number(wishModelId) : undefined,
        desiredYearMin: wishYearMin ? Number(wishYearMin) : undefined,
        desiredYearMax: wishYearMax ? Number(wishYearMax) : undefined,
        desiredTransmission: wishTransmission !== 'ALL' ? (wishTransmission as any) : undefined,
        desiredColor: wishColor.trim() || undefined,
        maxBudget: wishBudget ? Number(wishBudget) : undefined,
        notes: wishNotes.trim() || undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customer-detail', customerId] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-matches'] });
      toast.success(res.message || 'Mobil idaman berhasil disimpan.');
      setIsAddingWishlist(false);
      setWishColor('');
      setWishBudget('');
      setWishNotes('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan mobil idaman.');
    },
  });

  const handleSaveWishlist = (e: React.FormEvent) => {
    e.preventDefault();
    addWishlistMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px] text-xs text-muted-foreground font-mono">
        Memuat profil pelanggan...
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-12 space-y-3">
        <p className="text-sm font-semibold text-foreground">Data pelanggan tidak ditemukan</p>
        <Button size="sm" variant="outline" onClick={() => navigate('/dashboard/crm/customers')}>
          Kembali ke Data Pelanggan
        </Button>
      </div>
    );
  }

  // Find matches for this customer
  const customerMatches = matchesList.filter((m: any) => m.wishlist?.customerId === customerId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-[20px] border border-border/80 shadow-sm">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard/crm/customers')}
            className="h-9 w-9 p-0 rounded-[10px] text-muted-foreground hover:text-foreground"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-foreground">
                {customer.fullName || (customer as any).full_name || 'Pelanggan Showroom'}
              </h1>
              <Badge variant="outline" className="text-[10px] rounded-[6px] font-semibold bg-primary/5 text-primary border-primary/20">
                {formatClassification(customer.classification)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-3">
              <span className="flex items-center gap-1 font-mono">
                <Phone className="h-3 w-3" /> {customer.phone}
              </span>
              {customer.email && (
                <span className="flex items-center gap-1 font-mono">
                  <Mail className="h-3 w-3" /> {customer.email}
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Tab Navigation Buttons */}
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-[12px]">
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'profile' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('profile')}
            className="h-7 px-3 rounded-[8px] text-xs font-semibold"
          >
            Profil Lengkap
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'wishlist' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('wishlist')}
            className="h-7 px-3 rounded-[8px] text-xs font-semibold flex items-center gap-1.5"
          >
            <Heart className="h-3 w-3 text-rose-500" />
            <span>Mobil Idaman ({customer.wishlists?.length || 0})</span>
            {customerMatches.length > 0 && (
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'history' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('history')}
            className="h-7 px-3 rounded-[8px] text-xs font-semibold"
          >
            Riwayat Interaksi
          </Button>
        </div>
      </div>

      {/* TAB 1: Profil Lengkap */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="rounded-[20px] border border-border/80 shadow-sm">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <span>Identitas Personal</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Nama Lengkap</span>
                <span className="font-semibold text-foreground">
                  {customer.fullName || (customer as any).full_name || '-'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Nomor Telepon</span>
                <span className="font-mono font-semibold text-foreground">{customer.phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Alamat Email</span>
                <span className="font-mono text-foreground">{customer.email || '-'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">NIK KTP</span>
                <span className="font-mono text-foreground">
                  {customer.identityNumber || (customer as any).identity_number || '-'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Klasifikasi</span>
                <Badge variant="outline" className="text-[10px] font-semibold bg-primary/5 text-primary border-primary/20">
                  {formatClassification(customer.classification)}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[20px] border border-border/80 shadow-sm">
            <CardHeader className="pb-3 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                <span>Domisili & Pekerjaan</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Kota / Domisili</span>
                <span className="font-semibold text-foreground">{customer.city || '-'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/40">
                <span className="text-muted-foreground">Profesi / Pekerjaan</span>
                <span className="font-semibold text-foreground">{customer.occupation || '-'}</span>
              </div>
              <div className="py-1">
                <span className="text-muted-foreground block mb-1">Alamat Lengkap</span>
                <p className="bg-muted/30 p-2.5 rounded-[10px] text-foreground leading-relaxed">
                  {customer.address || 'Alamat belum dilengkapi.'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: Mobil Idaman (Wishlist) & Pencocokan Stok */}
      {activeTab === 'wishlist' && (
        <div className="space-y-6">
          {/* Stock Match Alert Banner if any match */}
          {customerMatches.length > 0 && (
            <div className="rounded-[16px] bg-emerald-500/10 border border-emerald-500/30 p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-bold text-sm">
                <Sparkles className="h-4 w-4" />
                <span>Pencocokan Otomatis: Unit Showroom Tersedia!</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Terdapat {customerMatches.length} unit kendaraan di showroom yang sesuai dengan kriteria mobil impian pelanggan ini:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {customerMatches.map((match: any, idx: number) => {
                  const v = match.matchedVehicle;
                  return (
                    <div key={idx} className="rounded-[12px] bg-card p-3 border border-border/70 flex items-center justify-between gap-3 shadow-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-9 w-9 rounded-[8px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Car className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {v.variant?.model?.brand?.name} {v.variant?.model?.name} {v.variant?.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-mono">
                            {v.manufactureYear} • {v.color} • Rp {(Number(v.price) / 1_000_000).toLocaleString('id-ID')} Jt
                          </p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-600 text-white text-[10px] shrink-0 font-mono">
                        Siap Jual
                      </Badge>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Form Tambah Wishlist (In-Page, Bukan Laci Sempit) */}
          {isAddingWishlist ? (
            <Card className="rounded-[20px] border border-border/80 shadow-sm">
              <CardHeader className="pb-3 border-b border-border/50 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-500" />
                  <span>Kriteria Mobil Idaman Baru</span>
                </CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddingWishlist(false)}
                  className="h-8 text-xs"
                >
                  Batal
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                <form onSubmit={handleSaveWishlist} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Merek Kendaraan</Label>
                      <Select value={wishBrandId} onValueChange={(val) => { setWishBrandId(val); setWishModelId('ALL'); }}>
                        <SelectTrigger className="rounded-[12px] text-xs h-9">
                          <SelectValue placeholder="Semua Merek" />
                        </SelectTrigger>
                        <SelectContent className="rounded-[14px]">
                          <SelectItem value="ALL" className="text-xs">Semua Merek</SelectItem>
                          {brands.map((b: any) => (
                            <SelectItem key={b.id} value={String(b.id)} className="text-xs">{b.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Model Kendaraan</Label>
                      <Select value={wishModelId} onValueChange={setWishModelId} disabled={wishBrandId === 'ALL'}>
                        <SelectTrigger className="rounded-[12px] text-xs h-9">
                          <SelectValue placeholder="Semua Model" />
                        </SelectTrigger>
                        <SelectContent className="rounded-[14px]">
                          <SelectItem value="ALL" className="text-xs">Semua Model</SelectItem>
                          {models.map((m: any) => (
                            <SelectItem key={m.id} value={String(m.id)} className="text-xs">{m.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Tipe Transmisi</Label>
                      <Select value={wishTransmission} onValueChange={setWishTransmission}>
                        <SelectTrigger className="rounded-[12px] text-xs h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-[14px]">
                          <SelectItem value="ALL" className="text-xs">Bebas Transmisi</SelectItem>
                          <SelectItem value="AUTOMATIC" className="text-xs">Automatic (A/T)</SelectItem>
                          <SelectItem value="MANUAL" className="text-xs">Manual (M/T)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Tahun Minimal - Maksimal</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Select value={wishYearMin} onValueChange={setWishYearMin}>
                          <SelectTrigger className="rounded-[12px] text-xs h-9 font-mono">
                            <SelectValue placeholder="Tahun Min" />
                          </SelectTrigger>
                          <SelectContent className="rounded-[14px] max-h-56">
                            {YEAR_OPTIONS.map((y) => (
                              <SelectItem key={y} value={String(y)} className="text-xs font-mono">
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Select value={wishYearMax} onValueChange={setWishYearMax}>
                          <SelectTrigger className="rounded-[12px] text-xs h-9 font-mono">
                            <SelectValue placeholder="Tahun Max" />
                          </SelectTrigger>
                          <SelectContent className="rounded-[14px] max-h-56">
                            {YEAR_OPTIONS.map((y) => (
                              <SelectItem key={y} value={String(y)} className="text-xs font-mono">
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Preferensi Warna</Label>
                      <Input
                        placeholder="Contoh: Hitam / Putih Mutiara"
                        value={wishColor}
                        onChange={(e) => setWishColor(e.target.value)}
                        className="rounded-[12px] text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Batas Anggaran / Budget (IDR)</Label>
                      <Input
                        type="number"
                        placeholder="500000000"
                        value={wishBudget}
                        onChange={(e) => setWishBudget(e.target.value)}
                        className="rounded-[12px] text-xs h-9 font-mono"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-3">
                      <Label className="text-xs font-semibold">Catatan Kriteria Khusus</Label>
                      <Textarea
                        rows={2}
                        placeholder="Contoh: Harus plat ganjil Jakarta, siap pakai mudik..."
                        value={wishNotes}
                        onChange={(e) => setWishNotes(e.target.value)}
                        className="rounded-[12px] text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsAddingWishlist(false)}
                      className="rounded-[10px] text-xs h-9"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={addWishlistMutation.isPending}
                      className="rounded-[10px] text-xs h-9 px-6 font-semibold"
                    >
                      {addWishlistMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={() => setIsAddingWishlist(true)}
                className="rounded-[12px] text-xs h-9 flex items-center gap-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Mobil Idaman</span>
              </Button>
            </div>
          )}

          {/* List of Wishlists */}
          {customer.wishlists && customer.wishlists.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customer.wishlists.map((w) => (
                <Card key={w.id} className="rounded-[18px] border border-border/70 p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-foreground">
                        {w.brand?.name || 'Semua Merek'} {w.model?.name || ''}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                        {w.desiredYearMin && w.desiredYearMax
                          ? `Tahun ${w.desiredYearMin} - ${w.desiredYearMax}`
                          : 'Tahun Bebas'}{' '}
                        • {w.desiredTransmission || 'Semua Transmisi'}
                      </p>
                    </div>
                    {w.maxBudget && (
                      <Badge variant="outline" className="font-mono text-xs">
                        Max Rp {(Number(w.maxBudget) / 1_000_000).toLocaleString('id-ID')} Jt
                      </Badge>
                    )}
                  </div>

                  {w.desiredColor && (
                    <p className="text-xs text-muted-foreground">
                      Warna yang dicari: <span className="font-semibold text-foreground">{w.desiredColor}</span>
                    </p>
                  )}

                  {w.notes && (
                    <p className="text-xs bg-muted/30 p-2.5 rounded-[10px] text-muted-foreground italic">
                      "{w.notes}"
                    </p>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-card rounded-[18px] border border-border/60 p-6 space-y-2">
              <Heart className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-xs font-semibold text-foreground">Belum ada mobil idaman yang dicatat</p>
              <p className="text-[11px] text-muted-foreground">
                Daftarkan mobil yang diincar pelanggan untuk mendapatkan notifikasi otomatis saat unit masuk inventaris.
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Riwayat Interaksi */}
      {activeTab === 'history' && (
        <Card className="rounded-[20px] border border-border/80 p-6 space-y-4">
          <CardHeader className="p-0 pb-3 border-b border-border/50">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>Riwayat Transaksi & Prospek</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 pt-2 space-y-3">
            {customer.leads && customer.leads.length > 0 ? (
              <div className="space-y-3">
                {customer.leads.map((l: any) => (
                  <div
                    key={l.id}
                    onClick={() => navigate(`/dashboard/crm/pipeline/${l.id}`)}
                    className="p-3.5 rounded-[12px] border border-border/70 bg-card hover:bg-muted/40 cursor-pointer transition-colors flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold text-muted-foreground">
                        {l.leadCode || `#LEAD-${l.id}`}
                      </span>
                      <p className="text-xs font-bold text-foreground mt-0.5">
                        {l.interestedVehicle?.variant
                          ? `${l.interestedVehicle.variant.model?.brand?.name} ${l.interestedVehicle.variant.name}`
                          : 'Prospek Umum'}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {l.status}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground block font-mono mt-0.5">
                        {new Date(l.createdAt).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-4 text-center">
                Belum ada riwayat prospek untuk pelanggan ini.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
