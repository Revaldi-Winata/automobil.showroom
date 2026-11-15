import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sparePartsApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  SparePartItem,
  SparePartCategoryItem,
  CreateSparePartPayload,
  UpdateSparePartPayload,
  AdjustStockPayload,
} from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Badge } from '../../../components/ui/badge';
import { Card, CardContent } from '../../../components/ui/card';
import { Label } from '../../../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  FolderPlus,
  ArrowUpDown,
  MoreHorizontal,
  Edit2,
  Trash2,
  Filter,
} from 'lucide-react';

export const SparePartsInventoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('ALL');
  const [isLowStockOnly, setIsLowStockOnly] = useState(false);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [selectedPart, setSelectedPart] = useState<SparePartItem | null>(null);
  const [partToDelete, setPartToDelete] = useState<SparePartItem | null>(null);

  // Form states: Create & Edit Part
  const [partNumber, setPartNumber] = useState('');
  const [name, setName] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [initialStock, setInitialStock] = useState<number>(0);
  const [minThreshold, setMinThreshold] = useState<number>(5);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [unitOfMeasure, setUnitOfMeasure] = useState('PCS');

  // Form states: Create Category
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Form states: Adjust Stock
  const [adjustType, setAdjustType] = useState<'RESTOCK' | 'CORRECTION_MANUAL'>('RESTOCK');
  const [adjustDelta, setAdjustDelta] = useState<number>(1);
  const [adjustNote, setAdjustNote] = useState('');

  // Queries
  const { data: partsRes, isLoading } = useQuery({
    queryKey: ['spare-parts-inventory', search, categoryId, isLowStockOnly],
    queryFn: () =>
      sparePartsApi.getSpareParts({
        search: search || undefined,
        categoryId: categoryId === 'ALL' ? undefined : categoryId,
        filter: isLowStockOnly ? 'low_stock' : undefined,
      }),
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['spare-parts-categories'],
    queryFn: () => sparePartsApi.getCategories(),
  });

  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];
  const categoriesList: SparePartCategoryItem[] = Array.isArray(categoriesRes?.data)
    ? categoriesRes.data
    : [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-low-stock-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-for-dispensary'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-for-movements'] });
    queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
  };

  // Mutations
  const createPartMutation = useMutation({
    mutationFn: (payload: CreateSparePartPayload) => sparePartsApi.createSparePart(payload),
    onSuccess: () => {
      invalidateAll();
      setIsCreateOpen(false);
      resetPartForm();
      toast.success('Suku cadang baru berhasil ditambahkan.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambah suku cadang.');
    },
  });

  const updatePartMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateSparePartPayload }) =>
      sparePartsApi.updateSparePart(id, payload),
    onSuccess: () => {
      invalidateAll();
      setIsEditOpen(false);
      setSelectedPart(null);
      resetPartForm();
      toast.success('Data suku cadang berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal memperbarui suku cadang.');
    },
  });

  const deletePartMutation = useMutation({
    mutationFn: (id: number) => sparePartsApi.deleteSparePart(id),
    onSuccess: () => {
      invalidateAll();
      setPartToDelete(null);
      toast.success('Suku cadang berhasil dihapus dari katalog.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Suku cadang gagal dihapus.');
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      sparePartsApi.createCategory(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['spare-parts-categories'] });
      setIsCategoryOpen(false);
      setNewCatName('');
      setNewCatDesc('');
      toast.success('Kategori suku cadang baru berhasil dibuat.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menambah kategori.');
    },
  });

  const adjustStockMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AdjustStockPayload }) =>
      sparePartsApi.adjustStock(id, payload),
    onSuccess: () => {
      invalidateAll();
      setIsAdjustOpen(false);
      setSelectedPart(null);
      setAdjustDelta(1);
      setAdjustNote('');
      toast.success('Mutasi stok berhasil disimpan.');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyesuaikan stok.');
    },
  });

  const resetPartForm = () => {
    setPartNumber('');
    setName('');
    setSelectedCatId('');
    setInitialStock(0);
    setMinThreshold(5);
    setUnitPrice(0);
    setUnitOfMeasure('PCS');
  };

  const handleOpenCreate = () => {
    resetPartForm();
    if (categoriesList.length > 0) {
      setSelectedCatId(String(categoriesList[0].id));
    }
    setIsCreateOpen(true);
  };

  const handleOpenEdit = (part: SparePartItem) => {
    setSelectedPart(part);
    setPartNumber(part.part_number || part.partNumber || '');
    setName(part.name || '');
    setSelectedCatId(String(part.category_id || part.categoryId || ''));
    setMinThreshold(Number(part.min_stock_threshold ?? part.minStockThreshold ?? 5));
    setUnitPrice(Number(part.unit_price ?? part.unitPrice ?? 0));
    setUnitOfMeasure(part.unit_of_measure || part.unitOfMeasure || 'PCS');
    setIsEditOpen(true);
  };

  const handleOpenAdjust = (part: SparePartItem) => {
    setSelectedPart(part);
    setAdjustType('RESTOCK');
    setAdjustDelta(1);
    setAdjustNote('');
    setIsAdjustOpen(true);
  };

  const handleDeletePart = (part: SparePartItem) => {
    setPartToDelete(part);
  };

  const handleCreateSubmit = () => {
    if (!partNumber.trim() || !name.trim() || !selectedCatId) {
      toast.error('Mohon lengkapi Kode Part, Nama, dan Kategori.');
      return;
    }
    createPartMutation.mutate({
      partNumber: partNumber.trim(),
      name: name.trim(),
      categoryId: Number(selectedCatId),
      initialStock: Number(initialStock) || 0,
      minStockThreshold: Number(minThreshold) || 5,
      unitPrice: Number(unitPrice) || 0,
      unitOfMeasure: unitOfMeasure.trim() || 'PCS',
    });
  };

  const handleEditSubmit = () => {
    if (!selectedPart || !partNumber.trim() || !name.trim() || !selectedCatId) {
      toast.error('Mohon lengkapi Kode Part, Nama, dan Kategori.');
      return;
    }
    updatePartMutation.mutate({
      id: selectedPart.id,
      payload: {
        partNumber: partNumber.trim(),
        name: name.trim(),
        categoryId: Number(selectedCatId),
        minStockThreshold: Number(minThreshold) || 5,
        unitPrice: Number(unitPrice) || 0,
        unitOfMeasure: unitOfMeasure.trim() || 'PCS',
      },
    });
  };

  const handleAdjustSubmit = () => {
    if (!selectedPart || adjustDelta === 0) return;
    adjustStockMutation.mutate({
      id: selectedPart.id,
      payload: {
        type: adjustType,
        quantityDelta: adjustDelta,
        referenceNote: adjustNote.trim() || (adjustType === 'RESTOCK' ? 'Penambahan stok masuk' : 'Koreksi fisik stok'),
      },
    });
  };

  const formatRupiah = (val: number | string) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  return (
    <div className="space-y-5 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
            Stok & Katalog
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
            Kelola master data suku cadang, harga jual, kategori, dan batas stok minimum.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCategoryOpen(true)}
            className="rounded-[10px] text-xs h-8"
          >
            <FolderPlus className="w-3.5 h-3.5 mr-1.5" />
            Kategori Baru
          </Button>

          <Button
            onClick={handleOpenCreate}
            size="sm"
            className="rounded-[10px] text-xs font-semibold h-8 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Tambah Item
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <Card className="rounded-[14px] border-border/80 shadow-xs">
        <CardContent className="p-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Cari kode part atau nama suku cadang..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-8 rounded-[8px] text-xs"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger className="w-full sm:w-48 h-8 rounded-[8px] text-xs">
                <div className="flex items-center gap-1.5 truncate">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Semua Kategori" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Kategori</SelectItem>
                {categoriesList.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant={isLowStockOnly ? 'destructive' : 'outline'}
              size="sm"
              onClick={() => setIsLowStockOnly(!isLowStockOnly)}
              className="h-8 rounded-[8px] text-xs shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              Stok Menipis
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Catalog Table */}
      <Card className="rounded-[14px] border-border/80 overflow-hidden shadow-xs">
        {isLoading ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Memuat katalog suku cadang...
          </div>
        ) : partsList.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Boxes className="w-9 h-9 mx-auto text-muted-foreground/40" />
            <div className="text-xs font-semibold text-foreground">Belum Ada Data Suku Cadang</div>
            <p className="text-[11px] text-muted-foreground">
              Tambahkan item baru atau sesuaikan kata kunci pencarian.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Kode Part</TableHead>
                <TableHead>Nama Suku Cadang</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="text-right w-32">Harga Satuan</TableHead>
                <TableHead className="text-center w-28">Sisa Stok</TableHead>
                <TableHead className="text-center w-28">Status</TableHead>
                <TableHead className="text-right w-16">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {partsList.map((part) => {
                const pNumber = part.part_number || part.partNumber;
                const stock = Number(part.stock_quantity ?? part.stockQuantity ?? 0);
                const threshold = Number(part.min_stock_threshold ?? part.minStockThreshold ?? 5);
                const price = Number(part.unit_price ?? part.unitPrice ?? 0);
                const uom = part.unit_of_measure || part.unitOfMeasure || 'PCS';
                const isLow = stock <= threshold;

                return (
                  <TableRow key={part.id}>
                    <TableCell className="font-mono font-semibold text-foreground">
                      {pNumber}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">{part.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {part.category?.name || '-'}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-foreground">
                      {formatRupiah(price)}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-mono font-bold ${isLow ? 'text-rose-600' : 'text-foreground'}`}>
                        {stock} {uom}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">Min: {threshold}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      {isLow ? (
                        <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 text-[10px]">
                          Menipis
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                          Aman
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 rounded-[6px] text-muted-foreground hover:text-foreground"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44 text-xs">
                          <DropdownMenuItem onClick={() => handleOpenAdjust(part)} className="cursor-pointer text-xs">
                            <ArrowUpDown className="w-3.5 h-3.5 mr-2 text-primary" />
                            Sesuaikan Stok
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleOpenEdit(part)} className="cursor-pointer text-xs">
                            <Edit2 className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                            Ubah Data Item
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeletePart(part)}
                            className="cursor-pointer text-xs text-rose-600 focus:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-2" />
                            Hapus Item
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* MODAL 1: Tambah Item Baru */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold tracking-tight">Tambah Suku Cadang</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Daftarkan item sparepart baru ke katalog gudang.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label className="text-xs font-semibold block mb-1">Kode Part *</Label>
                <Input
                  placeholder="OIL-5W30-01"
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value.toUpperCase())}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Kategori *</Label>
                <Select value={selectedCatId} onValueChange={setSelectedCatId}>
                  <SelectTrigger className="h-8 text-xs rounded-[8px]">
                    <SelectValue placeholder="Pilih Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesList.map((cat) => (
                      <SelectItem key={cat.id} value={String(cat.id)}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Nama Suku Cadang *</Label>
              <Input
                placeholder="Contoh: Oli Mesin Full Synthetic 5W-30"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-8 text-xs rounded-[8px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <Label className="text-xs font-semibold block mb-1">Stok Awal</Label>
                <Input
                  type="number"
                  min={0}
                  value={initialStock}
                  onChange={(e) => setInitialStock(Number(e.target.value))}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Batas Min</Label>
                <Input
                  type="number"
                  min={0}
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(Number(e.target.value))}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Satuan</Label>
                <Input
                  placeholder="PCS / LITER"
                  value={unitOfMeasure}
                  onChange={(e) => setUnitOfMeasure(e.target.value.toUpperCase())}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Harga Jual Satuan (Rp) *</Label>
              <Input
                type="number"
                min={0}
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="h-8 text-xs font-mono font-bold rounded-[8px]"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)} className="h-8 text-xs rounded-[8px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={handleCreateSubmit}
              disabled={createPartMutation.isPending}
              className="h-8 text-xs font-semibold rounded-[8px]"
            >
              {createPartMutation.isPending ? 'Menyimpan...' : 'Simpan Item'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: Ubah Data Item */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold tracking-tight">Ubah Data Suku Cadang</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Perbarui informasi, kategori, atau harga satuan item.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label className="text-xs font-semibold block mb-1">Kode Part *</Label>
                <Input
                  value={partNumber}
                  onChange={(e) => setPartNumber(e.target.value.toUpperCase())}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Kategori *</Label>
                <Select value={selectedCatId} onValueChange={setSelectedCatId}>
                  <SelectTrigger className="h-8 text-xs rounded-[8px]">
                    <SelectValue placeholder="Pilih Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesList.map((cat) => (
                      <SelectItem key={cat.id} value={String(cat.id)}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Nama Suku Cadang *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-8 text-xs rounded-[8px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <Label className="text-xs font-semibold block mb-1">Batas Min Stok</Label>
                <Input
                  type="number"
                  min={0}
                  value={minThreshold}
                  onChange={(e) => setMinThreshold(Number(e.target.value))}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold block mb-1">Satuan</Label>
                <Input
                  value={unitOfMeasure}
                  onChange={(e) => setUnitOfMeasure(e.target.value.toUpperCase())}
                  className="h-8 text-xs font-mono rounded-[8px]"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Harga Jual Satuan (Rp) *</Label>
              <Input
                type="number"
                min={0}
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value))}
                className="h-8 text-xs font-mono font-bold rounded-[8px]"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsEditOpen(false)} className="h-8 text-xs rounded-[8px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={handleEditSubmit}
              disabled={updatePartMutation.isPending}
              className="h-8 text-xs font-semibold rounded-[8px]"
            >
              {updatePartMutation.isPending ? 'Menyimpan...' : 'Perbarui Data'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: Tambah Kategori */}
      <Dialog open={isCategoryOpen} onOpenChange={setIsCategoryOpen}>
        <DialogContent className="max-w-sm max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold tracking-tight">Tambah Kategori</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Buat pengelompokan baru untuk katalog suku cadang.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold block mb-1">Nama Kategori *</Label>
              <Input
                placeholder="Contoh: Pelumas & Cairan"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="h-8 text-xs rounded-[8px]"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold block mb-1">Keterangan (Opsional)</Label>
              <Input
                placeholder="Oli mesin, transmisi, air radiator"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                className="h-8 text-xs rounded-[8px]"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-border/70 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsCategoryOpen(false)} className="h-8 text-xs rounded-[8px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={() => createCategoryMutation.mutate({ name: newCatName.trim(), description: newCatDesc.trim() || undefined })}
              disabled={!newCatName.trim() || createCategoryMutation.isPending}
              className="h-8 text-xs font-semibold rounded-[8px]"
            >
              {createCategoryMutation.isPending ? 'Menyimpan...' : 'Simpan Kategori'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: Sesuaikan Stok */}
      <Dialog open={isAdjustOpen} onOpenChange={setIsAdjustOpen}>
        <DialogContent className="max-w-sm max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
          <DialogHeader className="pb-2 border-b border-border/70 text-left">
            <DialogTitle className="text-base font-bold tracking-tight">Sesuaikan Stok Barang</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Catat penambahan barang masuk atau koreksi stok fisik.
            </DialogDescription>
          </DialogHeader>

          {selectedPart && (
            <div className="space-y-3 py-1 text-xs">
              <div className="p-2.5 rounded-[8px] bg-muted/30 border border-border">
                <div className="font-bold text-foreground">{selectedPart.name}</div>
                <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                  Sisa Stok: <strong>{selectedPart.stock_quantity ?? selectedPart.stockQuantity} {selectedPart.unit_of_measure || selectedPart.unitOfMeasure}</strong>
                </div>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Jenis Penyesuaian</Label>
                <Select value={adjustType} onValueChange={(v) => setAdjustType(v as any)}>
                  <SelectTrigger className="h-8 text-xs rounded-[8px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="RESTOCK">Barang Masuk (Restock)</SelectItem>
                    <SelectItem value="CORRECTION_MANUAL">Koreksi Stok Fisik (+ / -)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">
                  Jumlah Perubahan ({adjustType === 'RESTOCK' ? 'Positif' : 'Contoh: -2 atau +5'}) *
                </Label>
                <Input
                  type="number"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className="h-8 text-xs font-mono font-bold rounded-[8px]"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold block mb-1">Catatan Referensi</Label>
                <Input
                  placeholder="Contoh: Nota supplier / selisih cek rak"
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  className="h-8 text-xs rounded-[8px]"
                />
              </div>
            </div>
          )}

          <DialogFooter className="pt-2 border-t border-border/70 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAdjustOpen(false)} className="h-8 text-xs rounded-[8px]">
              Batal
            </Button>
            <Button
              size="sm"
              onClick={handleAdjustSubmit}
              disabled={adjustStockMutation.isPending || adjustDelta === 0}
              className="h-8 text-xs font-semibold rounded-[8px]"
            >
              {adjustStockMutation.isPending ? 'Memproses...' : 'Simpan Stok'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(partToDelete)} onOpenChange={(open) => !open && setPartToDelete(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-base">Hapus Suku Cadang</DialogTitle>
            <DialogDescription className="text-xs">
              Hapus item{' '}
              <span className="font-semibold text-foreground">
                {partToDelete?.name}
              </span>{' '}
              ({partToDelete?.part_number || partToDelete?.partNumber}) dari katalog? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPartToDelete(null)}
              disabled={deletePartMutation.isPending}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deletePartMutation.isPending || !partToDelete}
              onClick={() => partToDelete && deletePartMutation.mutate(partToDelete.id)}
            >
              {deletePartMutation.isPending ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SparePartsInventoryPage;
