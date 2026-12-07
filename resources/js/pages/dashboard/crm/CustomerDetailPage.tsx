import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  CrmCustomer,
  CustomerClassification,
  CustomerVehicleSummary,
} from '../../../types/crm';
import { EditCustomerDialog } from '../../../components/crm/EditCustomerDialog';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { NumericInput } from '../../../components/ui/numeric-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { Textarea } from '../../../components/ui/textarea';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Car,
  Clock,
  FileText,
  Heart,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  User,
  Users,
  Wrench,
} from 'lucide-react';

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

const getClassificationBadgeVariant = (
  cls?: CustomerClassification | string | null
): 'secondary' | 'warning' | 'info' => {
  switch (cls) {
    case 'INDIVIDUAL_VIP':
      return 'warning';
    case 'CORPORATE':
      return 'info';
    default:
      return 'secondary';
  }
};

const formatVehicleLabel = (v?: CustomerVehicleSummary | null, fallback = 'Unit Showroom'): string => {
  if (!v?.variant) return fallback;
  const brand = v.variant.model?.brand?.name;
  const model = v.variant.model?.name;
  const variant = v.variant.name;
  return [brand, model, variant].filter(Boolean).join(' ') || fallback;
};

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 30 }, (_, i) => CURRENT_YEAR + 1 - i);

interface WishlistMatchCardItem {
  id: string;
  title: string;
  year: number | string;
  color: string;
  price: number;
}

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const customerId = Number(id);

  const [activeTab, setActiveTab] = useState<'profile' | 'wishlist' | 'history'>('profile');
  const [isAddingWishlist, setIsAddingWishlist] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Wishlist Form states
  const [wishBrandId, setWishBrandId] = useState<string>('ALL');
  const [wishModelId, setWishModelId] = useState<string>('ALL');
  const [wishYearMin, setWishYearMin] = useState<string>('2021');
  const [wishYearMax, setWishYearMax] = useState<string>('2025');
  const [wishTransmission, setWishTransmission] = useState<string>('AUTOMATIC');
  const [wishColor, setWishColor] = useState<string>('');
  const [wishBudget, setWishBudget] = useState<string>('');
  const [wishNotes, setWishNotes] = useState<string>('');
  const [wishErrors, setWishErrors] = useState<Record<string, string>>({});

  // 1. Fetch Customer Detail
  const {
    data: customerRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['crm-customer-detail', customerId],
    queryFn: () => crmApi.getCustomerById(customerId),
    enabled: !!customerId,
  });

  const customer: CrmCustomer | undefined = customerRes?.data;

  // 2. Fetch Master Brands & Models for Wishlist Form
  const brandsQuery = useQuery({
    queryKey: ['brands-list-wishlist'],
    queryFn: () => vehicleApi.getBrands(),
    enabled: isAddingWishlist,
  });
  const brands = brandsQuery.data?.data || [];

  const modelsQuery = useQuery({
    queryKey: ['models-list-wishlist', wishBrandId],
    queryFn: () => vehicleApi.getModels(wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined),
    enabled: isAddingWishlist && wishBrandId !== 'ALL',
  });
  const models = modelsQuery.data?.data || [];

  // 3. Fetch Wishlist Matches
  const { data: matchesData } = useQuery({
    queryKey: ['wishlist-matches'],
    queryFn: () => crmApi.getWishlistMatches(),
  });
  const matchesList = (matchesData?.data?.items || []) as Array<{
    wishlist?: { customerId?: number; customer_id?: number };
    matchedVehicle?: {
      id?: number;
      manufactureYear?: number;
      year?: number;
      color?: string;
      price?: number | string;
      sellingPrice?: number | string;
      variant?: CustomerVehicleSummary['variant'];
    };
  }>;

  const matchedVehicleCards = useMemo<WishlistMatchCardItem[]>(() => {
    const map = new Map<string, WishlistMatchCardItem>();

    // From customer's existing matched wishlists
    (customer?.wishlists || []).forEach((w) => {
      if (w.isMatched && w.matchedVehicle) {
        const v = w.matchedVehicle;
        const key = `v-${v.id}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            title: formatVehicleLabel(v),
            year: v.year,
            color: v.color || '-',
            price: Number(v.sellingPrice ?? 0),
          });
        }
      }
    });

    // From live wishlist matching endpoint
    matchesList.forEach((m, idx) => {
      const targetCustomerId = m.wishlist?.customerId ?? m.wishlist?.customer_id;
      if (targetCustomerId === customerId && m.matchedVehicle) {
        const v = m.matchedVehicle;
        const key = v.id ? `v-${v.id}` : `m-${idx}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            title: formatVehicleLabel({
              id: v.id ?? 0,
              year: v.manufactureYear ?? v.year ?? CURRENT_YEAR,
              variant: v.variant,
            }),
            year: v.manufactureYear ?? v.year ?? '-',
            color: v.color || '-',
            price: Number(v.price ?? v.sellingPrice ?? 0),
          });
        }
      }
    });

    return Array.from(map.values());
  }, [customer?.wishlists, matchesList, customerId]);

  const hasAnyMatchedWishlist =
    matchedVehicleCards.length > 0 ||
    Boolean(customer?.wishlists?.some((w) => w.isMatched));

  // Mutation Add Wishlist
  const addWishlistMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createWishlist(Number(customerId), {
        customerId: Number(customerId),
        desiredBrandId: wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined,
        desiredModelId: wishModelId !== 'ALL' ? Number(wishModelId) : undefined,
        desiredYearMin: wishYearMin ? Number(wishYearMin) : undefined,
        desiredYearMax: wishYearMax ? Number(wishYearMax) : undefined,
        desiredTransmission: wishTransmission !== 'ALL' ? wishTransmission : undefined,
        desiredColor: wishColor.trim() || undefined,
        maxBudget: wishBudget ? Number(wishBudget) : undefined,
        notes: wishNotes.trim() || undefined,
      });
    },
    onSuccess: (res: { message?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customer-detail', customerId] });
      queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-matches'] });
      toast.success(res?.message || 'Mobil idaman berhasil disimpan.');
      setIsAddingWishlist(false);
      setWishColor('');
      setWishBudget('');
      setWishNotes('');
      setWishErrors({});
    },
    onError: (err: unknown) => {
      const errorObj = err as {
        response?: {
          status?: number;
          data?: { message?: string; errors?: Record<string, string[]> };
        };
      };
      const status = errorObj?.response?.status;
      const backendErrors = errorObj?.response?.data?.errors;

      if (status === 422 && backendErrors) {
        const mapped: Record<string, string> = {};
        Object.entries(backendErrors).forEach(([key, msgs]) => {
          if (msgs?.[0]) mapped[key] = msgs[0];
        });
        setWishErrors(mapped);
        toast.error(errorObj.response?.data?.message || 'Periksa kembali kriteria mobil idaman.');
        return;
      }

      toast.error(errorObj?.response?.data?.message || 'Gagal menyimpan mobil idaman.');
    },
  });

  const handleSaveWishlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (wishYearMin && wishYearMax && Number(wishYearMax) < Number(wishYearMin)) {
      setWishErrors({
        desiredYearMax: 'Tahun maksimal tidak boleh lebih kecil dari tahun minimal.',
      });
      toast.error('Rentang tahun tidak valid.');
      return;
    }
    setWishErrors({});
    addWishlistMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-12">
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
          <span>Memuat profil pelanggan...</span>
        </div>
        <div className="space-y-3">
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
          <div className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-12 text-center space-y-3 max-w-md mx-auto">
        <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Gagal memuat profil pelanggan</p>
          <p className="text-xs text-rose-600">Terjadi kesalahan saat mengambil detail pelanggan.</p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            Coba Lagi
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/dashboard/crm/customers')}
          >
            Kembali ke Data Pelanggan
          </Button>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="py-12 text-center space-y-3 max-w-md mx-auto">
        <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
          <Users className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">Data pelanggan tidak ditemukan</p>
          <p className="text-xs text-muted-foreground">
            Pelanggan yang Anda cari tidak tersedia atau telah dihapus.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate('/dashboard/crm/customers')}
        >
          Kembali ke Data Pelanggan
        </Button>
      </div>
    );
  }

  const leads = customer.leads ?? [];
  const bookings = customer.bookings ?? [];
  const salesOrders = customer.salesOrders ?? [];
  const testDrives = customer.testDrives ?? [];
  const workOrders = customer.workOrders ?? [];
  const totalInteractions =
    leads.length + bookings.length + salesOrders.length + testDrives.length + workOrders.length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => navigate('/dashboard/crm/customers')}
            aria-label="Kembali ke Data Pelanggan"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </Button>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {customer.fullName || 'Pelanggan Showroom'}
              </h1>
              <Badge variant={getClassificationBadgeVariant(customer.classification)}>
                {formatClassification(customer.classification)}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                <Phone className="h-3.5 w-3.5" strokeWidth={1.75} /> {customer.phone}
              </span>
              {customer.email && (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                  <Mail className="h-3.5 w-3.5" strokeWidth={1.75} /> {customer.email}
                </span>
              )}
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" onClick={() => setIsEditOpen(true)}>
          <Pencil className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Edit Profil
        </Button>
      </div>

      {/* Tabs Navigation */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'profile' | 'wishlist' | 'history')}
        className="space-y-6"
      >
        <TabsList>
          <TabsTrigger value="profile">Profil Lengkap</TabsTrigger>
          <TabsTrigger value="wishlist" className="gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-500" strokeWidth={1.75} />
            <span className="tabular-nums">
              Mobil Idaman ({customer.wishlists?.length || 0})
            </span>
            {hasAnyMatchedWishlist && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
          </TabsTrigger>
          <TabsTrigger value="history">Riwayat Interaksi</TabsTrigger>
        </TabsList>

        {/* TAB 1: Profil Lengkap */}
        <TabsContent value="profile" className="mt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="border-b border-stone-200">
                <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                  <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                  <span>Identitas Personal</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-200">
                  <span className="text-xs text-muted-foreground">Nama Lengkap</span>
                  <span className="font-medium text-foreground text-right">
                    {customer.fullName || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-200">
                  <span className="text-xs text-muted-foreground">Nomor Telepon</span>
                  <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                    {customer.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-200">
                  <span className="text-xs text-muted-foreground">Alamat Email</span>
                  <span className="font-mono text-xs text-foreground">
                    {customer.email || '-'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-4 py-1.5">
                  <span className="text-xs text-muted-foreground">Klasifikasi</span>
                  <Badge variant={getClassificationBadgeVariant(customer.classification)}>
                    {formatClassification(customer.classification)}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b border-stone-200">
                <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                  <span>Domisili &amp; Pekerjaan</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-200">
                  <span className="text-xs text-muted-foreground">Kota / Domisili</span>
                  <span className="font-medium text-foreground">{customer.city || '-'}</span>
                </div>
                <div className="flex justify-between gap-4 py-1.5 border-b border-stone-200">
                  <span className="text-xs text-muted-foreground">Profesi / Pekerjaan</span>
                  <span className="font-medium text-foreground">{customer.occupation || '-'}</span>
                </div>
                <div className="py-1.5 space-y-1.5">
                  <span className="text-xs text-muted-foreground block">Alamat Lengkap</span>
                  <p className="bg-stone-50 border border-stone-200 p-3 rounded-lg text-xs text-foreground leading-relaxed">
                    {customer.address || 'Alamat belum dilengkapi.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: Mobil Idaman (Wishlist) & Pencocokan Stok */}
        <TabsContent value="wishlist" className="mt-0 space-y-6">
          {hasAnyMatchedWishlist && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                <span>Pencocokan Otomatis: Unit Showroom Tersedia</span>
              </div>
              <p className="text-xs text-emerald-700">
                Terdapat unit kendaraan di showroom yang sesuai dengan kriteria mobil idaman pelanggan ini:
              </p>
              {matchedVehicleCards.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {matchedVehicleCards.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg bg-white p-3 border border-stone-200 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center shrink-0">
                          <Car className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono tabular-nums truncate">
                            {item.year} • {item.color} • Rp{' '}
                            {(item.price / 1_000_000).toLocaleString('id-ID')} Jt
                          </p>
                        </div>
                      </div>
                      <Badge variant="success">Siap Jual</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {isAddingWishlist ? (
            <Card>
              <CardHeader className="border-b border-stone-200 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-500" strokeWidth={1.75} />
                  <span>Kriteria Mobil Idaman Baru</span>
                </CardTitle>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsAddingWishlist(false)}
                >
                  Batal
                </Button>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSaveWishlist} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Merek Kendaraan</Label>
                      <Select
                        value={wishBrandId}
                        disabled={brandsQuery.isLoading}
                        onValueChange={(val) => {
                          setWishBrandId(val);
                          setWishModelId('ALL');
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              brandsQuery.isLoading ? 'Memuat daftar merek...' : 'Semua Merek'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Semua Merek</SelectItem>
                          {brands.map((b) => (
                            <SelectItem key={b.id} value={String(b.id)}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {brandsQuery.isError && (
                        <div className="flex items-center justify-between gap-2 text-xs text-destructive">
                          <span>Gagal memuat master merek</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => brandsQuery.refetch()}
                          >
                            Coba Lagi
                          </Button>
                        </div>
                      )}
                      {wishErrors.desiredBrandId && (
                        <p className="text-xs text-destructive">{wishErrors.desiredBrandId}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Model Kendaraan</Label>
                      <Select
                        value={wishModelId}
                        onValueChange={setWishModelId}
                        disabled={wishBrandId === 'ALL' || modelsQuery.isLoading}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              modelsQuery.isLoading ? 'Memuat model...' : 'Semua Model'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Semua Model</SelectItem>
                          {models.map((m) => (
                            <SelectItem key={m.id} value={String(m.id)}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {wishErrors.desiredModelId && (
                        <p className="text-xs text-destructive">{wishErrors.desiredModelId}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Tipe Transmisi</Label>
                      <Select value={wishTransmission} onValueChange={setWishTransmission}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">Bebas Transmisi</SelectItem>
                          <SelectItem value="AUTOMATIC">Automatic (A/T)</SelectItem>
                          <SelectItem value="MANUAL">Manual (M/T)</SelectItem>
                          <SelectItem value="CVT">CVT</SelectItem>
                          <SelectItem value="DUAL_CLUTCH">Dual Clutch</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Tahun Minimal - Maksimal</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Select
                          value={wishYearMin}
                          onValueChange={(val) => {
                            setWishYearMin(val);
                            setWishErrors((prev) => {
                              const next = { ...prev };
                              delete next.desiredYearMin;
                              delete next.desiredYearMax;
                              return next;
                            });
                          }}
                        >
                          <SelectTrigger className="font-mono tabular-nums">
                            <SelectValue placeholder="Tahun Min" />
                          </SelectTrigger>
                          <SelectContent>
                            {YEAR_OPTIONS.map((y) => (
                              <SelectItem key={y} value={String(y)} className="font-mono tabular-nums">
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        <Select
                          value={wishYearMax}
                          onValueChange={(val) => {
                            setWishYearMax(val);
                            setWishErrors((prev) => {
                              const next = { ...prev };
                              delete next.desiredYearMax;
                              return next;
                            });
                          }}
                        >
                          <SelectTrigger className="font-mono tabular-nums">
                            <SelectValue placeholder="Tahun Max" />
                          </SelectTrigger>
                          <SelectContent>
                            {YEAR_OPTIONS.map((y) => (
                              <SelectItem key={y} value={String(y)} className="font-mono tabular-nums">
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {wishErrors.desiredYearMax && (
                        <p className="text-xs text-destructive">{wishErrors.desiredYearMax}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Preferensi Warna</Label>
                      <Input
                        placeholder="Contoh: Hitam / Putih Mutiara"
                        value={wishColor}
                        onChange={(e) => setWishColor(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Batas Anggaran / Budget (IDR)</Label>
                      <NumericInput
                        placeholder="500000000"
                        value={wishBudget}
                        onValueChange={setWishBudget}
                      />
                    </div>

                    <div className="space-y-2 md:col-span-3">
                      <Label>Catatan Kriteria Khusus</Label>
                      <Textarea
                        rows={2}
                        placeholder="Contoh: Harus plat ganjil Jakarta, siap pakai mudik..."
                        value={wishNotes}
                        onChange={(e) => setWishNotes(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddingWishlist(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" disabled={addWishlistMutation.isPending}>
                      {addWishlistMutation.isPending && (
                        <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                      )}
                      {addWishlistMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            <div className="flex justify-end">
              <Button type="button" onClick={() => setIsAddingWishlist(true)}>
                <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Tambah Mobil Idaman
              </Button>
            </div>
          )}

          {/* List of Wishlists */}
          {customer.wishlists && customer.wishlists.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customer.wishlists.map((w) => {
                const brandName = w.desiredBrand?.name || w.brand?.name || 'Semua Merek';
                const modelName = w.desiredModel?.name || w.model?.name || '';
                return (
                  <Card key={w.id}>
                    <CardContent className="pt-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <h4 className="text-base font-semibold tracking-tight text-foreground">
                            {brandName} {modelName}
                          </h4>
                          <p className="text-xs text-muted-foreground font-mono tabular-nums">
                            {w.desiredYearMin && w.desiredYearMax
                              ? `Tahun ${w.desiredYearMin} - ${w.desiredYearMax}`
                              : 'Tahun Bebas'}{' '}
                            • {w.desiredTransmission || 'Semua Transmisi'}
                          </p>
                        </div>
                        {w.maxBudget && (
                          <Badge variant="outline" className="font-mono tabular-nums shrink-0">
                            Maks Rp {(Number(w.maxBudget) / 1_000_000).toLocaleString('id-ID')} Jt
                          </Badge>
                        )}
                      </div>

                      {w.desiredColor && (
                        <p className="text-xs text-muted-foreground">
                          Warna yang dicari:{' '}
                          <span className="font-medium text-foreground">{w.desiredColor}</span>
                        </p>
                      )}

                      {w.notes && (
                        <p className="text-xs bg-stone-50 border border-stone-200 p-2.5 rounded-lg text-muted-foreground italic">
                          &ldquo;{w.notes}&rdquo;
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            !isAddingWishlist && (
              <Card>
                <CardContent className="py-12 text-center space-y-3">
                  <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                    <Heart className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      Belum ada mobil idaman tercatat.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Daftarkan mobil yang diincar pelanggan untuk pencocokan otomatis dengan stok showroom.
                    </p>
                  </div>
                  <Button type="button" size="sm" onClick={() => setIsAddingWishlist(true)}>
                    <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                    Tambah Mobil Idaman
                  </Button>
                </CardContent>
              </Card>
            )
          )}
        </TabsContent>

        {/* TAB 3: Riwayat Interaksi */}
        <TabsContent value="history" className="mt-0 space-y-6">
          {totalInteractions === 0 ? (
            <Card>
              <CardContent className="py-12 text-center space-y-3">
                <div className="mx-auto h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 flex items-center justify-center text-flush-orange-600">
                  <Clock className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    Belum ada riwayat interaksi untuk pelanggan ini.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Aktivitas prospek, test drive, booking, SPK, dan servis bengkel akan muncul di sini.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              {leads.length > 0 && (
                <Card>
                  <CardHeader className="border-b border-stone-200">
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <Clock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                      <span>Prospek (Leads) ({leads.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {leads.map((l) => (
                      <div
                        key={l.id}
                        onClick={() => navigate(`/dashboard/crm/pipeline/${l.id}`)}
                        className="p-3.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 cursor-pointer transition-colors flex items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            {l.leadCode || `#LEAD-${l.id}`}
                          </span>
                          <p className="text-sm font-medium text-foreground truncate">
                            {formatVehicleLabel(l.interestedVehicle, 'Prospek Umum')}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <Badge variant="outline" className="font-mono">
                            {l.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground block font-mono tabular-nums">
                            {new Date(l.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {(bookings.length > 0 || salesOrders.length > 0) && (
                <Card>
                  <CardHeader className="border-b border-stone-200">
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <FileText className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                      <span>Booking &amp; SPK ({bookings.length + salesOrders.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {bookings.map((b) => (
                      <div
                        key={`bkg-${b.id}`}
                        className="p-3.5 rounded-lg border border-stone-200 bg-white flex items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            {b.bookingNumber}
                          </span>
                          <p className="text-sm font-medium text-foreground truncate">
                            {formatVehicleLabel(b.vehicle)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <Badge variant="outline" className="font-mono">
                            {b.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground block font-mono tabular-nums">
                            {new Date(b.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>
                    ))}
                    {salesOrders.map((so) => (
                      <div
                        key={`so-${so.id}`}
                        className="p-3.5 rounded-lg border border-stone-200 bg-white flex items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            {so.spkNumber}
                          </span>
                          <p className="text-sm font-medium text-foreground truncate">
                            {formatVehicleLabel(so.vehicle)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <Badge variant="outline" className="font-mono">
                            {so.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground block font-mono tabular-nums">
                            Rp {(so.finalPrice / 1_000_000).toLocaleString('id-ID')} Jt
                          </span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {testDrives.length > 0 && (
                <Card>
                  <CardHeader className="border-b border-stone-200">
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                      <span>Test Drive ({testDrives.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {testDrives.map((td) => (
                      <div
                        key={td.id}
                        className="p-3.5 rounded-lg border border-stone-200 bg-white flex items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {formatVehicleLabel(td.vehicle)}
                          </p>
                          <span className="text-xs text-muted-foreground font-mono tabular-nums">
                            Jadwal: {new Date(td.scheduledDate).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                        <Badge variant="outline" className="font-mono shrink-0">
                          {td.status}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {workOrders.length > 0 && (
                <Card>
                  <CardHeader className="border-b border-stone-200">
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                      <span>Servis Bengkel ({workOrders.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {workOrders.map((wo) => (
                      <div
                        key={wo.id}
                        className="p-3.5 rounded-lg border border-stone-200 bg-white flex items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            {wo.workOrderNumber} • {wo.serviceType}
                          </span>
                          <p className="text-sm font-medium text-foreground truncate">
                            {formatVehicleLabel(wo.vehicle)}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <Badge variant="outline" className="font-mono">
                            {wo.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground block font-mono tabular-nums">
                            {new Date(wo.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      <EditCustomerDialog
        customer={customer}
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
      />
    </div>
  );
};
