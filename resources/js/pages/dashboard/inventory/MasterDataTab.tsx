import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { Brand, VehicleModel, VehicleVariant } from '../../../types/vehicle';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../../components/ui/table';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import {
  Search,
  Plus,
  Globe,
  AlertTriangle,
} from 'lucide-react';

interface MasterDataTabProps {
  variants: VehicleVariant[];
  brands: Brand[];
  models: VehicleModel[];
}

export const MasterDataTab: React.FC<MasterDataTabProps> = ({ variants, brands, models }) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'variants' | 'models' | 'brands'>('variants');
  const [search, setSearch] = useState('');

  // Dialog States
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [variantModalOpen, setVariantModalOpen] = useState(false);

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

  // Sync initial dropdown selections when props load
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
    mutationFn: () =>
      vehicleApi.createBrand({
        name: newBrandName.trim(),
        country: newBrandCountry.trim(),
        logoUrl: newBrandLogo.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands-list'] });
      setBrandModalOpen(false);
      setNewBrandName('');
      setNewBrandLogo('');
      toast.success('Merek / Brand baru berhasil didaftarkan ke katalog master!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambahkan merek.');
    },
  });

  const modelMutation = useMutation({
    mutationFn: () =>
      vehicleApi.createModel({
        brandId: Number(newModelBrandId),
        name: newModelName.trim(),
        category: newModelCategory.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['models-list'] });
      setModelModalOpen(false);
      setNewModelName('');
      toast.success('Model kendaraan baru berhasil didaftarkan!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambahkan model.');
    },
  });

  const variantMutation = useMutation({
    mutationFn: () =>
      vehicleApi.createVariant({
        modelId: Number(newVariantModelId),
        name: newVariantName.trim(),
        year: Number(newVariantYear),
        engineCapacity: Number(newVariantEngineCc),
        transmission: newVariantTransmission,
        fuelType: newVariantFuelType,
        seatCapacity: Number(newVariantSeats),
        basePrice: Number(newVariantBasePrice),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variants-list'] });
      setVariantModalOpen(false);
      setNewVariantName('');
      toast.success('Varian teknis mobil baru berhasil didaftarkan ke katalog master!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambahkan varian.');
    },
  });

  // Filtered lists
  const s = search.toLowerCase();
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
    <div className="space-y-4">
      {/* Action Header & Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-3.5 rounded-[14px] border border-border/70 shadow-xs">
        <div className="relative min-w-[240px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Cari merek, model, atau varian..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs rounded-[8px] bg-background border-border/70"
          />
        </div>

        {/* 3 Dedicated Creation Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setBrandModalOpen(true)}
            className="h-8 rounded-[8px] text-xs font-semibold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Merek (Brand)</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setModelModalOpen(true)}
            className="h-8 rounded-[8px] text-xs font-semibold gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Model Seri</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setVariantModalOpen(true)}
            className="h-8 rounded-[8px] text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Varian Spesifikasi</span>
          </Button>
        </div>
      </div>

      {/* View Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="bg-muted/50 p-1 rounded-[10px] h-9">
          <TabsTrigger value="variants" className="text-xs px-3 py-1 rounded-[8px]">
            Varian Spesifikasi ({variants.length})
          </TabsTrigger>
          <TabsTrigger value="models" className="text-xs px-3 py-1 rounded-[8px]">
            Model Seri ({models.length})
          </TabsTrigger>
          <TabsTrigger value="brands" className="text-xs px-3 py-1 rounded-[8px]">
            Merek Pabrikan ({brands.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: VARIANTS */}
        <TabsContent value="variants" className="mt-3">
          <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
                  <TableHead className="min-w-[160px] text-xs font-semibold">Brand & Model</TableHead>
                  <TableHead className="min-w-[180px] text-xs font-semibold">Nama Varian Teknis</TableHead>
                  <TableHead className="min-w-[150px] text-xs font-semibold">Transmisi & BBM</TableHead>
                  <TableHead className="min-w-[140px] text-xs font-semibold whitespace-nowrap">Mesin & Kursi</TableHead>
                  <TableHead className="min-w-[150px] text-xs font-semibold whitespace-nowrap">Harga Dasar (HPP)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVariants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-xs text-muted-foreground">
                      Tidak ada varian teknis yang sesuai pencarian. Klik tombol "+ Varian Spesifikasi" di atas untuk menambahkan data baru.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredVariants.map((v) => (
                    <TableRow key={v.id} className="hover:bg-muted/30">
                      <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                        #{v.id}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-xs text-foreground">
                          {v.model?.brand?.name} {v.model?.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          Kategori: {v.model?.category || 'SUV / MPV'}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="text-xs font-medium text-foreground">
                          {v.name}
                        </div>
                        {v.year && (
                          <div className="text-[11px] text-muted-foreground font-mono">
                            Tahun Rilis: {v.year}
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                          {v.transmission}
                        </Badge>
                        <div className="text-[11px] text-muted-foreground mt-0.5">
                          {v.fuelType}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="font-mono text-xs text-foreground">
                          {v.engineCapacity ? `${v.engineCapacity} CC` : '-'}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {v.seatCapacity || 5} Kursi Penumpang
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="font-mono text-xs font-semibold text-foreground">
                          {v.basePrice ? `Rp ${Number(v.basePrice).toLocaleString('id-ID')}` : '-'}
                        </div>
                        <span className="text-[10px] text-muted-foreground">Pabrikan HPP</span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* TAB 2: MODELS */}
        <TabsContent value="models" className="mt-3">
          <div className="bg-card rounded-[16px] border border-border/70 overflow-hidden shadow-xs">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="w-14 text-xs font-semibold text-center">ID</TableHead>
                  <TableHead className="min-w-[180px] text-xs font-semibold">Nama Model Seri</TableHead>
                  <TableHead className="min-w-[160px] text-xs font-semibold">Merek Pabrikan</TableHead>
                  <TableHead className="min-w-[140px] text-xs font-semibold">Kategori Bodi</TableHead>
                  <TableHead className="min-w-[150px] text-xs font-semibold">Varian Terkait</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredModels.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-xs text-muted-foreground">
                      Belum ada model kendaraan terdaftar. Klik "+ Model Seri" untuk menambahkan.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredModels.map((m) => {
                    const modelVariantsCount = variants.filter((v) => v.modelId === m.id).length;
                    return (
                      <TableRow key={m.id} className="hover:bg-muted/30">
                        <TableCell className="text-center font-mono text-xs font-bold text-muted-foreground">
                          #{m.id}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-xs text-foreground">{m.name}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                            {m.brand?.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {m.category}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {modelVariantsCount} Varian Terdaftar
                        </TableCell>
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {filteredBrands.map((b) => {
              const brandModelsCount = models.filter((m) => m.brandId === b.id).length;
              return (
                <div
                  key={b.id}
                  className="p-4 rounded-[14px] bg-card border border-border/70 shadow-xs space-y-2 hover:border-border transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-foreground">{b.name}</span>
                    <Badge variant="outline" className="text-[10px] font-mono rounded-[4px]">
                      #{b.id}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Globe className="h-3 w-3 text-muted-foreground" />
                    <span>{b.country || 'Internasional'}</span>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground pt-1 border-t border-border/60">
                    {brandModelsCount} Model Seri
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* DIALOG 1: TAMBAH MEREK (BRAND) */}
      <Dialog open={brandModalOpen} onOpenChange={handleBrandOpenChange}>
        <DialogContent className="max-w-md bg-card border border-border/80 rounded-[20px] p-6 shadow-xl">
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
                className="h-9 text-xs rounded-[8px] mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Negara Asal Prinsipal *</Label>
              <Input
                placeholder="Contoh: Jepang, Jerman, Tiongkok, Korea Selatan..."
                value={newBrandCountry}
                onChange={(e) => setNewBrandCountry(e.target.value)}
                className="h-9 text-xs rounded-[8px] mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">URL Logo Brand (Opsional)</Label>
              <Input
                placeholder="https://... (URL gambar logo brand)"
                value={newBrandLogo}
                onChange={(e) => setNewBrandLogo(e.target.value)}
                className="h-9 text-xs rounded-[8px] mt-1"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleBrandOpenChange(false)}
                className="rounded-[8px] h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={brandMutation.isPending || !newBrandName.trim()}
                className="rounded-[8px] h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {brandMutation.isPending ? 'Menyimpan...' : 'Simpan Merek Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: TAMBAH MODEL KENDARAAN */}
      <Dialog open={modelModalOpen} onOpenChange={handleModelOpenChange}>
        <DialogContent className="max-w-md bg-card border border-border/80 rounded-[20px] p-6 shadow-xl">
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
                <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[10px]">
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
                className="h-9 text-xs rounded-[8px] mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-xs font-semibold">Kategori Tipe Bodi *</Label>
              <Select
                value={newModelCategory}
                onValueChange={setNewModelCategory}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[10px]">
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
                className="rounded-[8px] h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={modelMutation.isPending || !newModelName.trim()}
                className="rounded-[8px] h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {modelMutation.isPending ? 'Menyimpan...' : 'Simpan Model Baru'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: TAMBAH VARIAN SPESIFIKASI */}
      <Dialog open={variantModalOpen} onOpenChange={handleVariantOpenChange}>
        <DialogContent className="max-w-lg bg-card border border-border/80 rounded-[20px] p-6 shadow-2xl">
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
                <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[10px]">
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
                  className="h-9 text-xs rounded-[8px] mt-1"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Tahun Rilis Varian *</Label>
                <Input
                  type="number"
                  value={newVariantYear}
                  onChange={(e) => setNewVariantYear(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 font-mono"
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
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[10px]">
                    <SelectItem value="MANUAL">MANUAL</SelectItem>
                    <SelectItem value="AUTOMATIC">AUTOMATIC</SelectItem>
                    <SelectItem value="CVT">CVT</SelectItem>
                    <SelectItem value="DCT">DCT (Dual-Clutch)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Bahan Bakar *</Label>
                <Select
                  value={newVariantFuelType}
                  onValueChange={setNewVariantFuelType}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-[10px]">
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
                <Input
                  type="number"
                  placeholder="1498"
                  value={newVariantEngineCc}
                  onChange={(e) => setNewVariantEngineCc(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Kapasitas Kursi</Label>
                <Input
                  type="number"
                  value={newVariantSeats}
                  onChange={(e) => setNewVariantSeats(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold">Harga Dasar HPP (Rp) *</Label>
                <Input
                  type="number"
                  value={newVariantBasePrice}
                  onChange={(e) => setNewVariantBasePrice(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 font-mono"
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
                className="rounded-[8px] h-9 text-xs"
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={variantMutation.isPending || !newVariantName.trim()}
                className="rounded-[8px] h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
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
        <DialogContent className="max-w-md bg-white border border-border/80 rounded-[14px] p-5 shadow-2xl">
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
              className="rounded-[8px] h-9 text-xs font-medium"
            >
              Lanjut Mengedit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDiscard}
              className="rounded-[8px] h-9 text-xs font-semibold"
            >
              Buang & Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MasterDataTab;
