import React, { useState, useEffect } from 'react';
import { SparePartItem, SparePartCategoryItem } from '@/types/workshop';
import { sparePartsApi } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NumericInput } from '@/components/ui/numeric-input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Edit2, Loader2, PackagePlus } from 'lucide-react';

interface SparePartFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData: SparePartItem | null;
  categories: SparePartCategoryItem[];
  onSuccess: () => void;
}

export const SparePartFormDialog: React.FC<SparePartFormDialogProps> = ({
  open,
  onOpenChange,
  initialData,
  categories,
  onSuccess,
}) => {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [partNumber, setPartNumber] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [minThreshold, setMinThreshold] = useState<number>(5);
  const [unitOfMeasure, setUnitOfMeasure] = useState('PCS');
  const [initialStock, setInitialStock] = useState<number>(0);

  useEffect(() => {
    if (initialData) {
      setPartNumber(initialData.partNumber || initialData.part_number || '');
      setName(initialData.name || '');
      setCategoryId(String(initialData.categoryId || initialData.category_id || ''));
      setUnitPrice(Number(initialData.unitPrice || initialData.unit_price || 0));
      setMinThreshold(Number(initialData.minStockThreshold || initialData.min_stock_threshold || 5));
      setUnitOfMeasure(initialData.unitOfMeasure || initialData.unit_of_measure || 'PCS');
      setInitialStock(0);
    } else {
      setPartNumber('');
      setName('');
      setCategoryId(categories.length > 0 ? String(categories[0].id) : '');
      setUnitPrice(0);
      setMinThreshold(5);
      setUnitOfMeasure('PCS');
      setInitialStock(0);
    }
  }, [initialData, categories, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partNumber.trim() || !name.trim() || !categoryId) {
      return toast.error('Nomor part, nama, dan kategori wajib diisi.', 'Form Belum Lengkap');
    }

    setIsSubmitting(true);
    try {
      if (initialData) {
        await sparePartsApi.updateSparePart(initialData.id, {
          partNumber: partNumber.trim(),
          name: name.trim(),
          categoryId: Number(categoryId),
          minStockThreshold: Number(minThreshold),
          unitPrice: Number(unitPrice),
          unitOfMeasure: unitOfMeasure.trim() || 'PCS',
        });
        toast.success('Informasi suku cadang berhasil diperbarui.', 'Berhasil');
      } else {
        await sparePartsApi.createSparePart({
          partNumber: partNumber.trim(),
          name: name.trim(),
          categoryId: Number(categoryId),
          initialStock: Number(initialStock) || 0,
          minStockThreshold: Number(minThreshold),
          unitPrice: Number(unitPrice),
          unitOfMeasure: unitOfMeasure.trim() || 'PCS',
        });
        toast.success('Suku cadang baru berhasil didaftarkan.', 'Berhasil');
      }
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data suku cadang.', 'Kesalahan Simpan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEdit = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            {isEdit ? <Edit2 className="w-4 h-4 text-primary" /> : <PackagePlus className="w-4 h-4 text-primary" />}
            <span>{isEdit ? 'Edit Suku Cadang' : 'Tambah Suku Cadang Baru'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEdit ? 'Perbarui data master suku cadang.' : 'Daftarkan SKU suku cadang baru ke dalam katalog inventaris dealer.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 py-1">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Nomor Part / SKU *</Label>
              <Input placeholder="FLT-OIL-001" value={partNumber} onChange={(e) => setPartNumber(e.target.value.toUpperCase())} className="h-8 text-xs font-mono" disabled={isSubmitting} required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Kategori *</Label>
              <Select value={categoryId} onValueChange={setCategoryId} disabled={isSubmitting}>
                <SelectTrigger><SelectValue placeholder="Pilih Kategori" /></SelectTrigger>
                <SelectContent>{categories.map((c) => (<SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>))}</SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Nama Suku Cadang *</Label>
            <Input placeholder="Oil Filter Genuine 1.5L" value={name} onChange={(e) => setName(e.target.value)} className="h-8 text-xs" disabled={isSubmitting} required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Harga Satuan (Rp) *</Label>
              <NumericInput
                value={unitPrice}
                onValueChange={(val) => setUnitPrice(Number(val) || 0)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Satuan Unit *</Label>
              <Select value={unitOfMeasure} onValueChange={setUnitOfMeasure} disabled={isSubmitting}>
                <SelectTrigger className="font-mono"><SelectValue placeholder="Pilih Satuan" /></SelectTrigger>
                <SelectContent>
                  {['PCS', 'SET', 'LITER', 'BOTTLE', 'BOX', 'UNIT', 'PACK'].map((u) => (
                    <SelectItem key={u} value={u}>{u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Batas Stok Minimum</Label>
              <NumericInput
                value={minThreshold}
                onValueChange={(val) => setMinThreshold(Number(val) || 0)}
                disabled={isSubmitting}
              />
            </div>
            {!isEdit && (
              <div className="space-y-1">
                <Label className="text-xs">Stok Awal Fisik</Label>
                <NumericInput
                  value={initialStock}
                  onValueChange={(val) => setInitialStock(Number(val) || 0)}
                  disabled={isSubmitting}
                />
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>Batal</Button>
            <Button type="submit" disabled={!partNumber.trim() || !name.trim() || !categoryId || isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
              {isEdit ? 'Simpan Perubahan' : 'Simpan Suku Cadang'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
