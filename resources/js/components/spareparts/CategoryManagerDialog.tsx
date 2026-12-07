import React, { useState } from 'react';
import { SparePartCategoryItem } from '@/types/workshop';
import { sparePartsApi } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Trash2, Plus, Loader2, FolderPlus } from 'lucide-react';

interface CategoryManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: SparePartCategoryItem[];
  onSuccess: () => void;
}

export const CategoryManagerDialog: React.FC<CategoryManagerDialogProps> = ({
  open,
  onOpenChange,
  categories,
  onSuccess,
}) => {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      await sparePartsApi.createCategory({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      toast.success('Kategori suku cadang berhasil ditambahkan.', 'Sukses');
      setName('');
      setDescription('');
      onSuccess();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Gagal menambahkan kategori.',
        'Kesalahan'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (cat: SparePartCategoryItem) => {
    const count = Number(cat.partsCount ?? (cat as any).skuCount ?? 0);
    if (count > 0) {
      toast.error(
        'Kategori tidak dapat dihapus karena masih memuat SKU aktif.',
        'Penghapusan Ditolak'
      );
      return;
    }

    setDeletingId(cat.id);
    try {
      await sparePartsApi.deleteCategory(cat.id);
      toast.success(`Kategori "${cat.name}" berhasil dihapus.`, 'Terhapus');
      onSuccess();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Kategori tidak dapat dihapus karena masih memuat SKU aktif.',
        'Gagal Hapus'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-primary" />
            <span>Kelola Kategori Suku Cadang</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Daftar pengelompokan suku cadang dealer. Kategori yang masih memiliki SKU aktif tidak dapat dihapus.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAddCategory} className="space-y-3 p-3.5 rounded-lg border border-stone-200 bg-stone-50">
          <span className="text-xs font-semibold text-foreground block">Tambah Kategori Baru</span>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label className="text-xs">Nama Kategori *</Label>
              <Input
                placeholder="Contoh: Pengereman"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Deskripsi (Opsional)</Label>
              <Input
                placeholder="Keterangan singkat"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={!name.trim() || isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
              Tambah Kategori
            </Button>
          </div>
        </form>

        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          <span className="text-xs font-semibold text-muted-foreground block mb-1">
            Daftar Kategori ({categories.length})
          </span>
          {categories.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              Belum ada kategori terdaftar.
            </div>
          ) : (
            categories.map((c) => {
              const count = Number(c.partsCount ?? (c as any).skuCount ?? 0);
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-2 rounded-lg border border-border/60 hover:bg-muted/40 transition-colors text-xs"
                >
                  <div>
                    <span className="font-semibold text-foreground">{c.name}</span>
                    {c.description && <p className="text-[11px] text-muted-foreground">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono tabular-nums whitespace-nowrap px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700">
                      {count} SKU
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteCategory(c)}
                      disabled={deletingId === c.id}
                      className="text-muted-foreground hover:text-destructive"
                      title={count > 0 ? 'Kategori memiliki SKU aktif' : 'Hapus kategori'}
                    >
                      {deletingId === c.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      )}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
