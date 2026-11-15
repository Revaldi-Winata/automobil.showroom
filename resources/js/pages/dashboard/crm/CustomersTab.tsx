import React, { useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi, vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { CrmCustomer, CustomerClassification } from '../../../types/crm';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Textarea } from '../../../components/ui/textarea';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Search,
  UserPlus,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  Sparkles,
  Heart,
  Clock,
  Car,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export const CustomersTab: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState<string>('ALL');

  // Dialog states
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [isAddWishlistOpen, setIsAddWishlistOpen] = useState(false);

  // Form states for Add Customer
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custNik, setCustNik] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custCity, setCustCity] = useState('');
  const [custOccupation, setCustOccupation] = useState('');
  const [custClass, setCustClass] = useState<CustomerClassification>('INDIVIDUAL_REGULAR');

  // Form states for Add Wishlist
  const [wishBrandId, setWishBrandId] = useState<string>('ALL');
  const [wishModelId, setWishModelId] = useState<string>('ALL');
  const [wishTransmission, setWishTransmission] = useState<string>('ALL');
  const [wishYearMin, setWishYearMin] = useState<string>('2021');
  const [wishYearMax, setWishYearMax] = useState<string>('2025');
  const [wishColor, setWishColor] = useState<string>('');
  const [wishBudget, setWishBudget] = useState<string>('');
  const [wishNotes, setWishNotes] = useState<string>('');

  const handleBrandChange = (val: string) => {
    setWishBrandId(val);
    setWishModelId('ALL');
  };

  // 1. Fetch Customers
  const { data: customersData, isLoading, refetch } = useQuery({
    queryKey: ['crm-customers', searchTerm, selectedClassification],
    queryFn: () =>
      crmApi.getCustomers({
        search: searchTerm.trim() || undefined,
        classification: selectedClassification !== 'ALL' ? (selectedClassification as any) : undefined,
        limit: 50,
      }),
  });

  const customers: CrmCustomer[] = customersData?.data?.items || [];

  // 2. Fetch Customer 360 Detail
  const { data: detailData, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['crm-customer-detail', selectedCustomerId],
    queryFn: () => crmApi.getCustomerById(selectedCustomerId!),
    enabled: !!selectedCustomerId,
  });

  const customerDetail: CrmCustomer | null = detailData?.data || null;

  // 3. Fetch Master Brands & Models for Wishlist Modal
  const { data: brandsData } = useQuery({
    queryKey: ['brands-list-wishlist'],
    queryFn: () => vehicleApi.getBrands(),
    enabled: isAddWishlistOpen,
  });
  const brands = brandsData?.data || [];

  // 3b. Fetch Models dynamically for selected brand
  const { data: modelsData, isLoading: isLoadingModels } = useQuery({
    queryKey: ['models-for-brand', wishBrandId],
    queryFn: () => vehicleApi.getModels(wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined),
    enabled: isAddWishlistOpen && wishBrandId !== 'ALL',
  });
  const models = modelsData?.data || [];

  // 4. Fetch Wishlist Matches
  const { data: matchesData } = useQuery({
    queryKey: ['wishlist-matches'],
    queryFn: () => crmApi.getWishlistMatches(),
  });
  const matchesList = matchesData?.data?.items || [];

  // Mutation Add Customer
  const addCustomerMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createCustomer({
        fullName: custName.trim(),
        phone: custPhone.trim(),
        email: custEmail.trim() || undefined,
        identityNumber: custNik.trim() || undefined,
        address: custAddress.trim() || undefined,
        city: custCity.trim() || undefined,
        occupation: custOccupation.trim() || undefined,
        classification: custClass,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
      toast.success(res.message || 'Pelanggan baru berhasil didaftarkan.');
      setIsAddCustomerOpen(false);
      setCustName('');
      setCustPhone('');
      setCustEmail('');
      setCustNik('');
      setCustAddress('');
      setCustCity('');
      setCustOccupation('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal mendaftarkan pelanggan.');
    },
  });

  // Mutation Add Wishlist
  const addWishlistMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCustomerId) return;
      return crmApi.createWishlist(selectedCustomerId, {
        customerId: selectedCustomerId,
        desiredBrandId: wishBrandId !== 'ALL' ? Number(wishBrandId) : undefined,
        desiredModelId: wishModelId !== 'ALL' ? Number(wishModelId) : undefined,
        desiredTransmission: wishTransmission !== 'ALL' ? wishTransmission : undefined,
        desiredYearMin: wishYearMin ? Number(wishYearMin) : undefined,
        desiredYearMax: wishYearMax ? Number(wishYearMax) : undefined,
        desiredColor: wishColor.trim() || undefined,
        maxBudget: wishBudget ? Number(wishBudget) : undefined,
        notes: wishNotes.trim() || undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-customer-detail', selectedCustomerId] });
      queryClient.invalidateQueries({ queryKey: ['wishlist-matches'] });
      toast.success(res?.message || t('crm.wishlist.savedSuccess'));
      setIsAddWishlistOpen(false);
      setWishBrandId('ALL');
      setWishModelId('ALL');
      setWishTransmission('ALL');
      setWishYearMin('2021');
      setWishYearMax('2025');
      setWishNotes('');
      setWishColor('');
      setWishBudget('');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || t('crm.wishlist.savedError'));
    },
  });

  const getClassificationBadge = (cls?: CustomerClassification) => {
    switch (cls) {
      case 'INDIVIDUAL_VIP':
        return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20 text-[10px]">VIP Priority</Badge>;
      case 'CORPORATE':
        return <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-[10px]">Corporate Fleet</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">Perorangan Reguler</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card/70 p-4 rounded-[20px] border border-border/70 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-[12px] bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {t('crm.customers.title') || 'Data Pelanggan & Profil 360°'}
            </h3>
            <p className="text-xs text-muted-foreground">
              Direktori profil konsumen, preferensi mobil impian (Wishlist), dan histori interaksi showroom.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {matchesList.length > 0 && (
            <Badge className="bg-emerald-600 text-white font-mono text-xs px-2.5 py-1 flex items-center gap-1 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{matchesList.length} Wishlist Cocok dengan Stok!</span>
            </Badge>
          )}

          <Button
            type="button"
            size="sm"
            onClick={() => setIsAddCustomerOpen(true)}
            className="h-8 rounded-[12px] text-xs bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-1.5 shadow-sm font-semibold"
          >
            <UserPlus className="h-4 w-4" />
            <span>+ Pelanggan Baru</span>
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari nama pelanggan, nomor WhatsApp, atau NIK KTP..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 rounded-[12px] text-xs border-border/70"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={selectedClassification} onValueChange={setSelectedClassification}>
            <SelectTrigger className="h-9 w-44 rounded-[12px] text-xs">
              <SelectValue placeholder="Klasifikasi..." />
            </SelectTrigger>
            <SelectContent className="rounded-[14px]">
              <SelectItem value="ALL" className="text-xs">Semua Klasifikasi</SelectItem>
              <SelectItem value="INDIVIDUAL_REGULAR" className="text-xs">Perorangan Reguler</SelectItem>
              <SelectItem value="INDIVIDUAL_VIP" className="text-xs">VIP Priority</SelectItem>
              <SelectItem value="CORPORATE" className="text-xs">Corporate Fleet</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-9 w-9 p-0 rounded-[12px]">
            <Search className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="rounded-[18px] border border-border/70 bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="text-xs font-bold text-foreground py-3">Nama Konsumen</TableHead>
              <TableHead className="text-xs font-bold text-foreground">Kontak WhatsApp</TableHead>
              <TableHead className="text-xs font-bold text-foreground">Pekerjaan / Bisnis</TableHead>
              <TableHead className="text-xs font-bold text-foreground">Klasifikasi</TableHead>
              <TableHead className="text-xs font-bold text-foreground text-center">Portofolio</TableHead>
              <TableHead className="text-xs font-bold text-foreground text-right pr-4">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                  Memuat data pelanggan...
                </TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                  Tidak ada data pelanggan yang sesuai dengan pencarian.
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow
                  key={c.id}
                  onClick={() => setSelectedCustomerId(c.id)}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <TableCell className="font-semibold text-xs text-foreground py-3">
                    <p>{c.fullName}</p>
                    {c.city && <span className="text-[11px] text-muted-foreground font-normal">{c.city}</span>}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Phone className="h-3 w-3 text-muted-foreground/70" />
                      {c.phone}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs text-foreground/90">
                    {c.occupation ? (
                      <span className="flex items-center gap-1">
                        <Briefcase className="h-3 w-3 text-muted-foreground" />
                        {c.occupation}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/50 italic">-</span>
                    )}
                  </TableCell>
                  <TableCell>{getClassificationBadge(c.classification)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5 font-mono text-[11px]">
                      <Badge variant="outline" className="px-1.5 py-0 rounded-[6px]">
                        {c._count?.leads || 0} Lead
                      </Badge>
                      <Badge variant="outline" className="px-1.5 py-0 rounded-[6px] border-emerald-500/30 text-emerald-600 bg-emerald-500/5">
                        {c._count?.wishlists || 0} Wishlist
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right pr-4">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2.5 rounded-[8px] text-xs text-primary hover:bg-primary/10 flex items-center gap-1 ml-auto"
                    >
                      <span>Profil 360°</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Customer 360° Detail Modal */}
      {selectedCustomerId && (
        <Dialog open={!!selectedCustomerId} onOpenChange={() => setSelectedCustomerId(null)}>
          <DialogContent className="max-w-3xl rounded-[24px] p-6 border-border/80 shadow-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    {customerDetail?.fullName || 'Profil Konsumen 360°'}
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Identitas resmi, riwayat prospek, dan preferensi daftar pencarian mobil (Wishlist)
                  </p>
                </div>
                {getClassificationBadge(customerDetail?.classification)}
              </div>
            </DialogHeader>

            {isLoadingDetail || !customerDetail ? (
              <div className="py-12 text-center text-xs text-muted-foreground">Memuat detail konsumen...</div>
            ) : (
              <div className="space-y-5 pt-2">
                {/* 3-Col Identity Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-[14px] bg-muted/40 p-3 border border-border/60 space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Kontak & NIK</span>
                    <p className="font-semibold text-foreground font-mono flex items-center gap-1">
                      <Phone className="h-3 w-3 text-primary" /> {customerDetail.phone}
                    </p>
                    {customerDetail.email && (
                      <p className="text-muted-foreground truncate flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {customerDetail.email}
                      </p>
                    )}
                    {customerDetail.identityNumber && (
                      <p className="text-muted-foreground font-mono text-[11px]">NIK: {customerDetail.identityNumber}</p>
                    )}
                  </div>

                  <div className="rounded-[14px] bg-muted/40 p-3 border border-border/60 space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Domisili</span>
                    <p className="font-semibold text-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-primary" /> {customerDetail.city || 'Belum diisi'}
                    </p>
                    <p className="text-muted-foreground line-clamp-2 text-[11px]">{customerDetail.address || '-'}</p>
                  </div>

                  <div className="rounded-[14px] bg-muted/40 p-3 border border-border/60 space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-mono block">Pekerjaan & Profil Leasing</span>
                    <p className="font-semibold text-foreground flex items-center gap-1">
                      <Briefcase className="h-3 w-3 text-primary" /> {customerDetail.occupation || 'Belum terdata'}
                    </p>
                    <p className="text-emerald-700 text-[11px] font-medium flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> Siap Asesmen Kredit
                    </p>
                  </div>
                </div>

                {/* Customer Wishlist Section with Auto-Matching Engine */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                      Preferensi Mobil Idaman (Wishlist Matching)
                    </h4>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setIsAddWishlistOpen(true)}
                      className="h-7 px-2.5 rounded-[8px] text-xs bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1"
                    >
                      <Heart className="h-3 w-3" />
                      <span>+ Wishlist Mobil</span>
                    </Button>
                  </div>

                  {customerDetail.wishlists && customerDetail.wishlists.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {customerDetail.wishlists.map((w: any) => (
                        <div
                          key={w.id}
                          className="rounded-[14px] border border-border/80 bg-card p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-start justify-between">
                            <span className="font-bold text-foreground">
                              {w.desiredBrand?.name || 'Semua Merk'} {w.desiredModel?.name || ''}
                            </span>
                            <Badge variant="outline" className="text-[10px] font-mono">
                              Thn {w.desiredYearMin || 'Any'} - {w.desiredYearMax || 'Any'}
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>Warna: {w.desiredColor || 'Bebas'}</span>
                            <span className="font-mono font-semibold text-foreground">
                              Maks: {w.maxBudget ? `Rp ${(Number(w.maxBudget) / 1_000_000).toLocaleString('id-ID')} Jt` : 'Fleksibel'}
                            </span>
                          </div>
                          {w.notes && <p className="text-[11px] text-muted-foreground/80 italic">&ldquo;{w.notes}&rdquo;</p>}

                          {/* Inventory Match Alert */}
                          {matchesList.some((m: any) => m.wishlist?.id === w.id) && (
                            <div className="rounded-[8px] bg-emerald-500/10 border border-emerald-500/20 p-2 text-emerald-700 text-[11px] flex items-center gap-2 font-medium">
                              <Sparkles className="h-3.5 w-3.5 shrink-0" />
                              <span>Unit cocok tersedia di inventaris Modul 01! Hubungi konsumen sekarang.</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                      Belum ada mobil idaman yang dicatat. Klik &quot;+ Wishlist Mobil&quot; untuk mendaftarkan kriteria pembeli.
                    </div>
                  )}
                </div>

                {/* Purchase & Inquiry Timeline History */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    Riwayat Transaksi & Tiket Prospek
                  </h4>

                  {customerDetail.leads && customerDetail.leads.length > 0 ? (
                    <div className="space-y-2">
                      {customerDetail.leads.map((l: any) => (
                        <div
                          key={l.id}
                          className="rounded-[12px] bg-muted/20 border border-border/50 p-3 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-foreground">{l.leadCode || `#LEAD-${l.id}`}</span>
                            <span className="text-muted-foreground ml-2">Status: {l.status}</span>
                            {l.interestedVehicle && (
                              <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                                <Car className="h-3 w-3" />
                                {l.interestedVehicle.variant?.model?.brand?.name} {l.interestedVehicle.variant?.model?.name} ({l.interestedVehicle.manufactureYear})
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {new Date(l.createdAt).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Belum ada riwayat prospek tersimpan.</p>
                  )}
                </div>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button type="button" size="sm" onClick={() => setSelectedCustomerId(null)} className="rounded-[12px] text-xs">
                Tutup
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal Add Customer */}
      <Dialog open={isAddCustomerOpen} onOpenChange={setIsAddCustomerOpen}>
        <DialogContent className="max-w-md rounded-[24px] p-6 border-border/80 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              <DialogTitle className="text-base font-bold text-foreground">Pendaftaran Pelanggan Baru</DialogTitle>
            </div>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCustomerMutation.mutate();
            }}
            className="space-y-3 pt-2 text-xs"
          >
            <div className="space-y-1">
              <label className="font-medium text-foreground">Nama Lengkap *</label>
              <Input
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="rounded-[12px] text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-medium text-foreground">No. WhatsApp *</label>
                <Input
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="081234567890"
                  className="rounded-[12px] font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-foreground">Email (Opsional)</label>
                <Input
                  type="email"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="budi@gmail.com"
                  className="rounded-[12px] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-medium text-foreground">NIK KTP / NPWP</label>
                <Input
                  value={custNik}
                  onChange={(e) => setCustNik(e.target.value)}
                  placeholder="3171012304850001"
                  className="rounded-[12px] font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-foreground">Profesi / Pekerjaan</label>
                <Input
                  value={custOccupation}
                  onChange={(e) => setCustOccupation(e.target.value)}
                  placeholder="Direktur / Wiraswasta"
                  className="rounded-[12px] text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-medium text-foreground">Kota Domisili</label>
                <Input
                  value={custCity}
                  onChange={(e) => setCustCity(e.target.value)}
                  placeholder="Jakarta Selatan"
                  className="rounded-[12px] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-foreground">Klasifikasi</label>
                <Select value={custClass} onValueChange={(v: any) => setCustClass(v)}>
                  <SelectTrigger className="rounded-[12px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[14px]">
                    <SelectItem value="INDIVIDUAL_REGULAR" className="text-xs">Perorangan Reguler</SelectItem>
                    <SelectItem value="INDIVIDUAL_VIP" className="text-xs">VIP Priority</SelectItem>
                    <SelectItem value="CORPORATE" className="text-xs">Corporate Fleet</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">Alamat Domisili Lengkap</label>
              <Textarea
                rows={2}
                value={custAddress}
                onChange={(e) => setCustAddress(e.target.value)}
                placeholder="Jl. Senopati No. 88, Kebayoran Baru"
                className="rounded-[12px] text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddCustomerOpen(false)} className="rounded-[12px] text-xs">
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={addCustomerMutation.isPending} className="rounded-[12px] text-xs bg-primary text-primary-foreground">
                {addCustomerMutation.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Add Wishlist */}
      <Dialog open={isAddWishlistOpen} onOpenChange={setIsAddWishlistOpen}>
        <DialogContent className="max-w-md rounded-[24px] p-6 border-border/80 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
              <DialogTitle className="text-base font-bold text-foreground">{t('crm.wishlist.modalTitle')}</DialogTitle>
            </div>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addWishlistMutation.mutate();
            }}
            className="space-y-3 pt-2 text-xs"
          >
            <div className="space-y-1">
              <label className="font-medium text-foreground">{t('crm.wishlist.brand')}</label>
              <Select value={wishBrandId} onValueChange={handleBrandChange}>
                <SelectTrigger className="rounded-[12px] text-xs">
                  <SelectValue placeholder={t('crm.wishlist.allBrands')} />
                </SelectTrigger>
                <SelectContent className="rounded-[14px]">
                  <SelectItem value="ALL" className="text-xs">{t('crm.wishlist.allBrands')}</SelectItem>
                  {brands.map((b: any) => (
                    <SelectItem key={b.id} value={String(b.id)} className="text-xs">{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">{t('crm.wishlist.model')}</label>
              <Select
                value={wishModelId}
                onValueChange={setWishModelId}
                disabled={wishBrandId === 'ALL' || isLoadingModels}
              >
                <SelectTrigger className="rounded-[12px] text-xs">
                  <SelectValue placeholder={wishBrandId === 'ALL' ? t('crm.wishlist.selectBrandFirst') : t('crm.wishlist.allModels')} />
                </SelectTrigger>
                <SelectContent className="rounded-[14px]">
                  <SelectItem value="ALL" className="text-xs">{t('crm.wishlist.allModels')}</SelectItem>
                  {models.map((m: any) => (
                    <SelectItem key={m.id} value={String(m.id)} className="text-xs">{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">{t('crm.wishlist.transmission')}</label>
              <Select value={wishTransmission} onValueChange={setWishTransmission}>
                <SelectTrigger className="rounded-[12px] text-xs">
                  <SelectValue placeholder={t('crm.wishlist.allTransmissions')} />
                </SelectTrigger>
                <SelectContent className="rounded-[14px]">
                  <SelectItem value="ALL" className="text-xs">{t('crm.wishlist.allTransmissions')}</SelectItem>
                  <SelectItem value="MANUAL" className="text-xs">Manual</SelectItem>
                  <SelectItem value="AUTOMATIC" className="text-xs">Automatic (AT)</SelectItem>
                  <SelectItem value="CVT" className="text-xs">CVT</SelectItem>
                  <SelectItem value="DUAL_CLUTCH" className="text-xs">Dual-Clutch (DCT)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-medium text-foreground">{t('crm.wishlist.yearMin')}</label>
                <Input
                  type="number"
                  value={wishYearMin}
                  onChange={(e) => setWishYearMin(e.target.value)}
                  className="rounded-[12px] font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-foreground">{t('crm.wishlist.yearMax')}</label>
                <Input
                  type="number"
                  value={wishYearMax}
                  onChange={(e) => setWishYearMax(e.target.value)}
                  className="rounded-[12px] font-mono text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-medium text-foreground">{t('crm.wishlist.color')}</label>
                <Input
                  value={wishColor}
                  onChange={(e) => setWishColor(e.target.value)}
                  placeholder={t('crm.wishlist.colorPlaceholder')}
                  className="rounded-[12px] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="font-medium text-foreground">{t('crm.wishlist.maxBudget')}</label>
                <Input
                  type="number"
                  value={wishBudget}
                  onChange={(e) => setWishBudget(e.target.value)}
                  placeholder="600000000"
                  className="rounded-[12px] font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-medium text-foreground">{t('crm.wishlist.notes')}</label>
              <Textarea
                rows={2}
                value={wishNotes}
                onChange={(e) => setWishNotes(e.target.value)}
                placeholder={t('crm.wishlist.notesPlaceholder')}
                className="rounded-[12px] text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddWishlistOpen(false)} className="rounded-[12px] text-xs">
                {t('common.cancel') || 'Batal'}
              </Button>
              <Button type="submit" size="sm" disabled={addWishlistMutation.isPending} className="rounded-[12px] text-xs bg-rose-600 hover:bg-rose-700 text-zinc-50 font-medium">
                {addWishlistMutation.isPending ? 'Menyimpan...' : 'Simpan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
