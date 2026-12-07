import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { NumericInput } from '../../../components/ui/numeric-input';
import { Button } from '../../../components/ui/button';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  Cpu,
  Car,
  Search,
  Plus,
  Globe,
  AlertTriangle,
  Pencil,
  Trash2,
  MoreHorizontal,
} from 'lucide-react';

export const MasterDataPage: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const canCreate = role === 'ADMIN' || role === 'MANAGEMENT' || role === 'INVENTORY_STAFF';

  const [activeTab, setActiveTab] = useState<'variants' | 'models' | 'brands'>('variants');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Queries
  const {
    data: variantsData,
    isLoading: variantsLoading,
    isError: variantsError,
    refetch: refetchVariants,
  } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  const {
    data: brandsData,
    isLoading: brandsLoading,
    isError: brandsError,
    refetch: refetchBrands,
  } = useQuery({
    queryKey: ['brands-list'],
    queryFn: () => vehicleApi.getBrands(),
  });

  const {
    data: modelsData,
    isLoading: modelsLoading,
    isError: modelsError,
    refetch: refetchModels,
  } = useQuery({
    queryKey: ['models-list'],
    queryFn: () => vehicleApi.getModels(),
  });

  const variants: any[] = variantsData?.data || [];
  const brands: any[] = brandsData?.data || [];
  const models: any[] = modelsData?.data || [];
  const isLoading = variantsLoading || brandsLoading || modelsLoading;
  const isError = variantsError || brandsError || modelsError;

  const refetchAll = () => {
    refetchVariants();
    refetchBrands();
    refetchModels();
  };

  // Dialog States
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [editingBrandId, setEditingBrandId] = useState<number | null>(null);
  const [editingModelId, setEditingModelId] = useState<number | null>(null);
  const [editingVariantId, setEditingVariantId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'brand' | 'model' | 'variant'; id: number; name: string } | null>(null);

  // Form States: New Brand
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandCountry, setNewBrandCountry] = useState('Jepang');
  const [newBrandLogo, setNewBrandLogo] = useState('');

  // Form States: New Model
  const [newModelBrandId, setNewModelBrandId] = useState<number>(brands[0]?.id || 1);
  const [newModelName, setNewModelName] = useState('');
  const [newModelCategory, setNewModelCategory] = useState('SUV');

  // Form States: New Variant
  const [newVariantModelId, setNewVariantModelId] = useState<number>(models[0]?.id || 1);
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantYear, setNewVariantYear] = useState<number>(2026);
  const [newVariantEngineCc, setNewVariantEngineCc] = useState<number>(1987);
  const [newVariantTransmission, setNewVariantTransmission] = useState<string>('AUTOMATIC');
  const [newVariantFuelType, setNewVariantFuelType] = useState<string>('PETROL');
  const [newVariantSeats, setNewVariantSeats] = useState<number>(7);
  const [newVariantBasePrice, setNewVariantBasePrice] = useState<number>(450000000);

  // Confirm Discard Dialog State
  const [discardModal, setDiscardModal] = useState<{ open: boolean; type: 'brand' | 'model' | 'variant' | null }>({
    open: false,
    type: null,
  });

  const isBrandDirty = newBrandName.trim().length > 0 || newBrandCountry !== 'Jepang' || newBrandLogo.trim().length > 0;
  const isModelDirty = newModelName.trim().length > 0 || newModelCategory !== 'SUV';
  const isVariantDirty =
    newVariantName.trim().length > 0 ||
    newVariantYear !== 2026 ||
    newVariantEngineCc !== 1987 ||
    newVariantTransmission !== 'AUTOMATIC' ||
    newVariantFuelType !== 'PETROL' ||
    newVariantSeats !== 7 ||
    newVariantBasePrice !== 450000000;

  const handleBrandOpenChange = (open: boolean) => {
    if (!open && isBrandDirty) {
      setDiscardModal({ open: true, type: 'brand' });
    } else {
      setBrandModalOpen(open);
      if (!open) {
        setNewBrandName('');
        setNewBrandCountry('Jepang');
        setNewBrandLogo('');
      }
    }
  };

  const handleModelOpenChange = (open: boolean) => {
    if (!open && isModelDirty) {
      setDiscardModal({ open: true, type: 'model' });
    } else {
      setModelModalOpen(open);
      if (!open) {
        setNewModelName('');
        setNewModelCategory('SUV');
      }
    }
  };

  const handleVariantOpenChange = (open: boolean) => {
    if (!open && isVariantDirty) {
      setDiscardModal({ open: true, type: 'variant' });
    } else {
      setVariantModalOpen(open);
      if (!open) {
        setNewVariantName('');
        setNewVariantYear(2026);
        setNewVariantEngineCc(1987);
        setNewVariantTransmission('AUTOMATIC');
        setNewVariantFuelType('PETROL');
        setNewVariantSeats(7);
        setNewVariantBasePrice(450000000);
      }
    }
  };

  const handleConfirmDiscard = () => {
    if (discardModal.type === 'brand') {
      setNewBrandName('');
      setNewBrandCountry('Jepang');
      setNewBrandLogo('');
      setBrandModalOpen(false);
    } else if (discardModal.type === 'model') {
      setNewModelName('');
      setNewModelCategory('SUV');
      setModelModalOpen(false);
    } else if (discardModal.type === 'variant') {
      setNewVariantName('');
      setNewVariantYear(2026);
      setNewVariantEngineCc(1987);
      setNewVariantTransmission('AUTOMATIC');
      setNewVariantFuelType('PETROL');
      setNewVariantSeats(7);
      setNewVariantBasePrice(450000000);
      setVariantModalOpen(false);
    }
    setDiscardModal({ open: false, type: null });
  };

  React.useEffect(() => {
    if (brands.length > 0 && !newModelBrandId) {
      setNewModelBrandId(brands[0].id);
    }
    if (models.length > 0 && !newVariantModelId) {
      setNewVariantModelId(models[0].id);
    }
  }, [brands, models, newModelBrandId, newVariantModelId]);

  // Mutations
  const brandMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: newBrandName.trim(),
        country: newBrandCountry.trim(),
        logoUrl: newBrandLogo.trim() || undefined,
      };
      return editingBrandId ? vehicleApi.updateBrand(editingBrandId, payload) : vehicleApi.createBrand(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands-list'] });
      setBrandModalOpen(false);
      setEditingBrandId(null);
      setNewBrandName('');
      setNewBrandLogo('');
      toast.success(editingBrandId ? 'Merek berhasil diperbarui!' : 'Merek / Brand baru berhasil didaftarkan ke katalog master!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan merek.');
    },
  });

  const modelMutation = useMutation({
    mutationFn: () => {
      const payload = {
        brandId: Number(newModelBrandId),
        name: newModelName.trim(),
        category: newModelCategory.trim(),
      };
      return editingModelId ? vehicleApi.updateModel(editingModelId, payload) : vehicleApi.createModel(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models-list'] });
      setModelModalOpen(false);
      setEditingModelId(null);
      setNewModelName('');
      toast.success(editingModelId ? 'Model berhasil diperbarui!' : 'Model kendaraan baru berhasil didaftarkan!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan model.');
    },
  });

  const variantMutation = useMutation({
    mutationFn: () => {
      const payload = {
        modelId: Number(newVariantModelId),
        name: newVariantName.trim(),
        year: Number(newVariantYear),
        engineCapacity: Number(newVariantEngineCc),
        transmission: newVariantTransmission,
        fuelType: newVariantFuelType,
        seatCapacity: Number(newVariantSeats),
        basePrice: Number(newVariantBasePrice),
      };
      return editingVariantId ? vehicleApi.updateVariant(editingVariantId, payload) : vehicleApi.createVariant(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variants-list'] });
      setVariantModalOpen(false);
      setEditingVariantId(null);
      setNewVariantName('');
      toast.success(editingVariantId ? 'Varian berhasil diperbarui!' : 'Varian teknis mobil baru berhasil didaftarkan ke katalog master!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan varian.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!deleteTarget) throw new Error('No target');
      if (deleteTarget.type === 'brand') return vehicleApi.deleteBrand(deleteTarget.id);
      if (deleteTarget.type === 'model') return vehicleApi.deleteModel(deleteTarget.id);
      return vehicleApi.deleteVariant(deleteTarget.id);
    },
    onSuccess: () => {
      if (deleteTarget?.type === 'brand') queryClient.invalidateQueries({ queryKey: ['brands-list'] });
      if (deleteTarget?.type === 'model') queryClient.invalidateQueries({ queryKey: ['models-list'] });
      if (deleteTarget?.type === 'variant') queryClient.invalidateQueries({ queryKey: ['variants-list'] });
      toast.success(`${deleteTarget?.name} berhasil dihapus.`);
      setDeleteTarget(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menghapus data master.');
    },
  });

  const openEditBrand = (b: any) => {
    setEditingBrandId(b.id);
    setNewBrandName(b.name || '');
    setNewBrandCountry(b.country || 'Jepang');
    setNewBrandLogo(b.logo_url ?? b.logoUrl ?? '');
    setBrandModalOpen(true);
  };

  const openEditModel = (m: any) => {
    setEditingModelId(m.id);
    setNewModelBrandId(m.brand_id ?? m.brandId ?? brands[0]?.id ?? 1);
    setNewModelName(m.name || '');
    setNewModelCategory(m.category || 'SUV');
    setModelModalOpen(true);
  };

  const openEditVariant = (v: any) => {
    setEditingVariantId(v.id);
    setNewVariantModelId(v.model_id ?? v.modelId ?? models[0]?.id ?? 1);
    setNewVariantName(v.name || '');
    setNewVariantYear(Number(v.year || 2026));
    setNewVariantEngineCc(Number(v.engine_capacity ?? v.engineCapacity ?? 1500));
    setNewVariantTransmission(v.transmission || 'AUTOMATIC');
    setNewVariantFuelType(v.fuel_type ?? v.fuelType ?? 'PETROL');
    setNewVariantSeats(Number(v.seat_capacity ?? v.seatCapacity ?? 5));
    setNewVariantBasePrice(Number(v.base_price ?? v.basePrice ?? 0));
    setVariantModalOpen(true);
  };

  // Filtered lists
  const s = debouncedSearch.toLowerCase();
  const filteredVariants = variants.filter(
    (v) =>
      v.name.toLowerCase().includes(s) ||
      v.model?.name?.toLowerCase().includes(s) ||
      v.model?.brand?.name?.toLowerCase().includes(s)
  );

  const filteredModels = models.filter(
    (m) =>
      m.name.toLowerCase().includes(s) ||
      m.category.toLowerCase().includes(s) ||
      m.brand?.name?.toLowerCase().includes(s)
  );

  const filteredBrands = brands.filter(
    (b) => b.name.toLowerCase().includes(s) || (b.country && b.country.toLowerCase().includes(s))
  );

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Master Mobil
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Data acuan dasar katalog otomotif: Merek Pabrikan (Brand), Model Seri, dan Varian spesifikasi mesin serta transmisi.
          </p>
        </div>
      </div>

      {/* 2 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Merek Pabrikan Terdaftar</span>
            <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Car className="h-4 w-4" />
            </div>
          </div>
          {brandsLoading ? (
            <div className="h-7 w-14 bg-muted animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold tabular-nums font-mono text-foreground mt-2">{brands.length}</div>
          )}
          <span className="text-xs text-muted-foreground">Toyota, Honda, Mitsubishi, Hyundai, BMW, dll.</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Varian Teknis Terdaftar</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          {variantsLoading ? (
            <div className="h-7 w-14 bg-muted animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold tabular-nums font-mono text-foreground mt-2">{variants.length}</div>
          )}
          <span className="text-xs text-emerald-600 font-medium">Spesifikasi mesin, transmisi, & bahan bakar</span>
        </div>
      </div>

      {/* Action Header & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-stone-50 p-3 rounded-lg border border-stone-200">
        <div className="relative min-w-[240px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
          <Input
            placeholder="Cari merek, model, atau varian..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setBrandModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Tambah Brand</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setModelModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Tambah Model</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setVariantModalOpen(true)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Tambah Varian</span>
            </Button>
          </div>
        )}
      </div>

      {/* View Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList>
          <TabsTrigger value="variants">
            Varian ({variants.length})
          </TabsTrigger>
          <TabsTrigger value="models">
            Model ({models.length})
          </TabsTrigger>
          <TabsTrigger value="brands">
            Brand ({brands.length})
          </TabsTrigger>
        </TabsList>

        {isError ? (
          <div className="mt-3 bg-card rounded-xl border border-border p-8 text-center">
            <div className="flex flex-col items-center gap-2 text-xs text-rose-600">
              <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
              <span>Gagal memuat data master kendaraan.</span>
              <Button type="button" variant="outline" size="sm" onClick={refetchAll}>
                Coba Lagi
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* TAB 1: VARIANTS */}
            <TabsContent value="variants" className="mt-3">
              <div className="bg-card rounded-xl border border-border overflow-hidden shadow-xs">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12">
                      <TableHead className="w-14 text-center">ID</TableHead>
                      <TableHead className="min-w-[160px]">Brand & Model</TableHead>
                      <TableHead className="min-w-[180px]">Nama Varian Teknis</TableHead>
                      <TableHead className="min-w-[150px]">Transmisi & BBM</TableHead>
                      <TableHead className="min-w-[140px] whitespace-nowrap">Mesin & Kursi</TableHead>
                      <TableHead className="min-w-[150px] whitespace-nowrap">Harga Dasar (HPP)</TableHead>
                      {canCreate && <TableHead className="w-12 text-center">Aksi</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, idx) => (
                        <TableRow key={`skeleton-v-${idx}`}>
                          <TableCell colSpan={6} className="py-3">
                            <div className="h-6 w-full bg-muted animate-pulse rounded" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredVariants.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-12">
                          <div className="flex flex-col items-center gap-2.5 text-xs text-muted-foreground">
                            <Cpu className="h-6 w-6 opacity-50" />
                            <span>Tidak ada data yang sesuai filter</span>
                            {search && (
                              <Button type="button" variant="outline" size="sm" onClick={() => setSearch('')} className="h-8 text-xs">
                                Reset Filter
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredVariants.map((v) => {
                        const fuelType = v.fuel_type ?? v.fuelType;
                        const engineCapacity = v.engine_capacity ?? v.engineCapacity;
                        const seatCapacity = v.seat_capacity ?? v.seatCapacity;
                        const basePrice = v.base_price ?? v.basePrice;

                        return (
                          <TableRow key={v.id} className="hover:bg-muted/30">
                            <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                              #{v.id}
                            </TableCell>
                            <TableCell>
                              <div className="font-semibold text-xs text-foreground">
                                {v.model?.brand?.name} {v.model?.name}
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                Kategori: {v.model?.category || 'SUV / MPV'}
                              </div>
                            </TableCell>

                            <TableCell>
                              <div className="text-xs font-medium text-foreground">
                                {v.name}
                              </div>
                              {v.year && (
                                <div className="text-xs text-muted-foreground font-mono">
                                  Tahun Rilis: {v.year}
                                </div>
                              )}
                            </TableCell>

                            <TableCell>
                              <Badge variant="outline" className="text-[10px] font-mono rounded-lg">
                                {v.transmission}
                              </Badge>
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {fuelType}
                              </div>
                            </TableCell>

                            <TableCell>
                              <div className="font-mono text-xs text-foreground">
                                {engineCapacity ? `${engineCapacity} CC` : '-'}
                              </div>
                              <div className="text-xs text-muted-foreground font-mono">
                                {seatCapacity || 5} Kursi Penumpang
                              </div>
                            </TableCell>

                            <TableCell>
                              <div className="font-mono text-xs font-semibold text-foreground">
                                {basePrice ? `Rp ${Number(basePrice).toLocaleString('id-ID')}` : '-'}
                              </div>
                              <span className="text-[10px] text-muted-foreground">Pabrikan HPP</span>
                            </TableCell>
                            {canCreate && (
                              <TableCell className="text-center w-12">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label="Menu aksi">
                                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-44">
                                    <DropdownMenuItem onClick={() => openEditVariant(v)} className="flex items-center justify-between gap-4">
                                      <span>Edit Varian</span>
                                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setDeleteTarget({ type: 'variant', id: v.id, name: v.name })} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                                      <span>Hapus Varian</span>
                                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 2: MODELS */}
            <TabsContent value="models" className="mt-3">
              <div className="bg-card rounded-xl border border-border/70 overflow-hidden shadow-xs">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
                      <TableHead className="min-w-[180px] text-xs font-semibold">Nama Model Seri</TableHead>
                      <TableHead className="min-w-[160px] text-xs font-semibold">Merek Pabrikan</TableHead>
                      <TableHead className="min-w-[140px] text-xs font-semibold">Kategori Bodi</TableHead>
                      <TableHead className="min-w-[150px] text-xs font-semibold">Varian Terkait</TableHead>
                      {canCreate && <TableHead className="w-12 text-xs font-semibold text-center">Aksi</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, idx) => (
                        <TableRow key={`skeleton-m-${idx}`}>
                          <TableCell colSpan={5} className="py-3">
                            <div className="h-6 w-full bg-muted animate-pulse rounded" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredModels.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12">
                          <div className="flex flex-col items-center gap-2.5 text-xs text-muted-foreground">
                            <Car className="h-6 w-6 opacity-50" />
                            <span>Tidak ada data yang sesuai filter</span>
                            {search && (
                              <Button type="button" variant="outline" size="sm" onClick={() => setSearch('')} className="h-8 text-xs">
                                Reset Filter
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredModels.map((m) => {
                        const modelVariantsCount = m.variants_count ?? variants.filter((v) => (v.model_id ?? v.modelId) === m.id).length;
                        return (
                          <TableRow key={m.id} className="hover:bg-muted/30">
                            <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                              #{m.id}
                            </TableCell>
                            <TableCell>
                              <div className="font-semibold text-xs text-foreground">{m.name}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px] font-mono rounded-lg">
                                {m.brand?.name}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {m.category}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-muted-foreground">
                              {modelVariantsCount} Varian Terdaftar
                            </TableCell>
                            {canCreate && (
                              <TableCell className="text-center w-12">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label="Menu aksi">
                                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-44">
                                    <DropdownMenuItem onClick={() => openEditModel(m)} className="flex items-center justify-between gap-4">
                                      <span>Edit Model</span>
                                      <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setDeleteTarget({ type: 'model', id: m.id, name: m.name })} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                                      <span>Hapus Model</span>
                                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            {/* TAB 3: BRANDS */}
            <TabsContent value="brands" className="mt-3">
              {isLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={`skeleton-b-${idx}`} className="h-24 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              ) : filteredBrands.length === 0 ? (
                <div className="bg-card rounded-xl border border-border/70 p-10 text-center">
                  <div className="flex flex-col items-center gap-2.5 text-xs text-muted-foreground">
                    <Globe className="h-6 w-6 opacity-50" />
                    <span>Tidak ada data yang sesuai filter</span>
                    {search && (
                      <Button type="button" variant="outline" size="sm" onClick={() => setSearch('')} className="h-8 text-xs">
                        Reset Filter
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {filteredBrands.map((b) => {
                    const brandModelsCount = b.models_count ?? models.filter((m) => (m.brand_id ?? m.brandId) === b.id).length;
                    return (
                      <div
                        key={b.id}
                        className="p-4 rounded-lg bg-card border border-border/70 shadow-xs space-y-2 hover:border-border transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-foreground">{b.name}</span>
                          <Badge variant="outline" className="text-[10px] font-mono rounded-lg">
                            #{b.id}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Globe className="h-3 w-3 text-muted-foreground" />
                          <span>{b.country || 'Internasional'}</span>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground pt-1 border-t border-border/60 flex items-center justify-between">
                          <span>{brandModelsCount} Model Seri</span>
                          {canCreate && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label="Menu aksi">
                                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem onClick={() => openEditBrand(b)} className="flex items-center justify-between gap-4">
                                  <span>Edit Brand</span>
                                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setDeleteTarget({ type: 'brand', id: b.id, name: b.name })} className="flex items-center justify-between gap-4 text-destructive focus:text-destructive">
                                  <span>Hapus Brand</span>
                                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>

      {/* DIALOG 1: TAMBAH MEREK (BRAND) */}
      <Dialog open={brandModalOpen} onOpenChange={handleBrandOpenChange}>
        <DialogContent className="max-w-md bg-card border border-border/80 rounded-xl p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Tambah Merek Pabrikan (Brand)
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Daftarkan merek atau brand prinsipal baru ke dalam katalog master sistem.
            </p>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              brandMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            <div>
              <Label className="text-xs font-semibold">Nama Merek / Brand *</Label>
              <Input
                placeholder="Contoh: Chery, BYD, VinFast, Porsche..."
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Negara Asal Prinsipal *</Label>
              <Input
                placeholder="Contoh: Jepang, Jerman, Tiongkok, Korea Selatan..."
                value={newBrandCountry}
                onChange={(e) => setNewBrandCountry(e.target.value)}
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">URL Logo Brand (Opsional)</Label>
              <Input
                placeholder="https://... (URL gambar logo brand)"
                value={newBrandLogo}
                onChange={(e) => setNewBrandLogo(e.target.value)}
                className="mt-1"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleBrandOpenChange(false)}
                className="rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={brandMutation.isPending || !newBrandName.trim()}
                className="rounded-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {brandMutation.isPending ? 'Menyimpan...' : 'Simpan Merek Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: TAMBAH MODEL KENDARAAN */}
      <Dialog open={modelModalOpen} onOpenChange={handleModelOpenChange}>
        <DialogContent className="max-w-md bg-card border border-border/80 rounded-xl p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Tambah Model Seri Kendaraan
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Daftarkan model seri baru yang diproduksi oleh merek yang telah terdaftar.
            </p>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              modelMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            <div>
              <Label className="text-xs font-semibold">Pilih Merek Asosiasi *</Label>
              <Select
                value={String(newModelBrandId)}
                onValueChange={(val) => setNewModelBrandId(Number(val))}
              >
                <SelectTrigger className="mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {brands.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)} className="text-xs">
                      {b.name} ({b.country || 'Global'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold">Nama Model Seri *</Label>
              <Input
                placeholder="Contoh: Omoda 5, Ioniq 6, Seal, Defender..."
                value={newModelName}
                onChange={(e) => setNewModelName(e.target.value)}
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Kategori Tipe Bodi *</Label>
              <Select
                value={newModelCategory}
                onValueChange={setNewModelCategory}
              >
                <SelectTrigger className="mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="SUV">SUV (Sport Utility Vehicle)</SelectItem>
                  <SelectItem value="MPV">MPV (Multi-Purpose Vehicle)</SelectItem>
                  <SelectItem value="Sedan">Sedan</SelectItem>
                  <SelectItem value="Hatchback">Hatchback</SelectItem>
                  <SelectItem value="Crossover">Crossover</SelectItem>
                  <SelectItem value="Electric Vehicle (EV)">Electric Vehicle (EV)</SelectItem>
                  <SelectItem value="Commercial / Pickup">Commercial / Pickup</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleModelOpenChange(false)}
                className="rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={modelMutation.isPending || !newModelName.trim()}
                className="rounded-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {modelMutation.isPending ? 'Menyimpan...' : 'Simpan Model Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: TAMBAH VARIAN SPESIFIKASI */}
      <Dialog open={variantModalOpen} onOpenChange={handleVariantOpenChange}>
        <DialogContent className="max-w-lg bg-card border border-border/80 rounded-xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <Plus className="h-4 w-4 text-primary" />
              Tambah Varian Spesifikasi Teknis Mobil
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Varian mendefinisikan trim level, konfigurasi transmisi, jenis bahan bakar, dan harga dasar pabrikan.
            </p>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              variantMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            <div>
              <Label className="text-xs font-semibold">Model Seri Kendaraan *</Label>
              <Select
                value={String(newVariantModelId)}
                onValueChange={(val) => setNewVariantModelId(Number(val))}
              >
                <SelectTrigger className="mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {models.map((m) => (
                    <SelectItem key={m.id} value={String(m.id)} className="text-xs">
                      {m.brand?.name} {m.name} ({m.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Nama Varian Trim *</Label>
                <Input
                  placeholder="Contoh: 1.5 Turbo RS CVT, GT-Line..."
                  value={newVariantName}
                  onChange={(e) => setNewVariantName(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Tahun Rilis Varian *</Label>
                <NumericInput
                  value={newVariantYear}
                  onValueChange={(val) => setNewVariantYear(Number(val) || 0)}
                  className="mt-1"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold">Transmisi *</Label>
                <Select
                  value={newVariantTransmission}
                  onValueChange={setNewVariantTransmission}
                >
                  <SelectTrigger className="mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    <SelectItem value="MANUAL">MANUAL</SelectItem>
                    <SelectItem value="AUTOMATIC">AUTOMATIC</SelectItem>
                    <SelectItem value="CVT">CVT</SelectItem>
                    <SelectItem value="DUAL_CLUTCH">DUAL_CLUTCH</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Bahan Bakar *</Label>
                <Select
                  value={newVariantFuelType}
                  onValueChange={setNewVariantFuelType}
                >
                  <SelectTrigger className="mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    <SelectItem value="PETROL">PETROL (Bensin)</SelectItem>
                    <SelectItem value="DIESEL">DIESEL (Solar)</SelectItem>
                    <SelectItem value="HYBRID">HYBRID</SelectItem>
                    <SelectItem value="ELECTRIC">ELECTRIC (EV Murni)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold">Kapasitas Mesin (CC)</Label>
                <NumericInput
                  placeholder="1498"
                  value={newVariantEngineCc}
                  onValueChange={(val) => setNewVariantEngineCc(Number(val) || 0)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Kapasitas Kursi</Label>
                <NumericInput
                  value={newVariantSeats}
                  onValueChange={(val) => setNewVariantSeats(Number(val) || 0)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Harga Dasar HPP (Rp) *</Label>
                <NumericInput
                  value={newVariantBasePrice}
                  onValueChange={(val) => setNewVariantBasePrice(Number(val) || 0)}
                  className="mt-1"
                  required
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleVariantOpenChange(false)}
                className="rounded-lg"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={variantMutation.isPending || !newVariantName.trim()}
                className="rounded-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {variantMutation.isPending ? 'Menyimpan...' : 'Simpan Varian Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL KONFIRMASI BUANG DRAF MASTER DATA */}
      <Dialog
        open={discardModal.open}
        onOpenChange={(open) => {
          if (!open) {
            setDiscardModal({ open: false, type: null });
          }
        }}
      >
        <DialogContent className="max-w-md bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Buang Draf Master Data?
            </DialogTitle>
            <p className="text-xs text-muted-foreground leading-relaxed pt-1">
              Anda telah menginput data formulir master {discardModal.type === 'brand' ? 'merek/brand' : discardModal.type === 'model' ? 'model seri' : 'varian spesifikasi'}. Jika Anda membatalkan sekarang, data yang telah diketik tidak akan tersimpan ke katalog master.
            </p>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDiscardModal({ open: false, type: null })}
              className="rounded-lg font-medium"
            >
              Lanjut Mengedit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDiscard}
              className="rounded-lg font-semibold"
            >
              Buang & Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL KONFIRMASI HAPUS MASTER DATA */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-rose-500" />
              Hapus Data Master?
            </DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Yakin ingin menghapus <strong>{deleteTarget?.name}</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleteTarget(null)} className="rounded-lg">
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              className="rounded-lg font-semibold"
            >
              {deleteMutation.isPending ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
export default MasterDataPage;
