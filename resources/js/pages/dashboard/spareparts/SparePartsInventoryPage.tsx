import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { sparePartsApi } from '@/services/api';
import { useToast } from '@/context/ToastContext';
import { SparePartItem, SparePartCategoryItem } from '@/types/workshop';
import { SparePartFilterBar } from '@/components/spareparts/SparePartFilterBar';
import { SparePartTable } from '@/components/spareparts/SparePartTable';
import { SparePartFormDialog } from '@/components/spareparts/SparePartFormDialog';
import { AdjustStockDialog } from '@/components/spareparts/AdjustStockDialog';
import { CategoryManagerDialog } from '@/components/spareparts/CategoryManagerDialog';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';

export const SparePartsInventoryPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [selectedPart, setSelectedPart] = useState<SparePartItem | null>(null);
  const [partToDelete, setPartToDelete] = useState<SparePartItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: partsRes, isLoading } = useQuery({
    queryKey: ['spare-parts-inventory', page, search, categoryId, status],
    queryFn: () =>
      sparePartsApi.getSpareParts({
        page,
        perPage: 15,
        search: search.trim() || undefined,
        categoryId: categoryId === 'ALL' ? undefined : categoryId,
        status: status === 'ALL' ? undefined : status,
      }),
  });

  const { data: categoriesRes } = useQuery({
    queryKey: ['spare-parts-categories'],
    queryFn: () => sparePartsApi.getCategories(),
  });

  const partsList: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];
  const meta = partsRes?.meta || { currentPage: 1, lastPage: 1, total: partsList.length };
  const categoriesList: SparePartCategoryItem[] = Array.isArray(categoriesRes?.data)
    ? categoriesRes.data
    : [];

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-categories'] });
    queryClient.invalidateQueries({ queryKey: ['spare-parts-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['stock-movements-list'] });
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setCategoryId(val);
    setPage(1);
  };

  const handleStatusChange = (val: string) => {
    setStatus(val);
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!partToDelete) return;
    setIsDeleting(true);
    try {
      await sparePartsApi.deleteSparePart(partToDelete.id);
      toast.success(`Suku cadang "${partToDelete.name}" berhasil dihapus.`, 'Terhapus');
      setIsDeleteOpen(false);
      setPartToDelete(null);
      invalidateData();
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || 'Suku cadang sudah pernah digunakan dalam transaksi dan tidak dapat dihapus.',
        'Penghapusan Ditolak'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Stok & Katalog
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola master data suku cadang dealer, pantau ketersediaan stok fisik, dan sesuaikan saldo opname.
        </p>
      </div>

      <Card className="shadow-xs">
        <SparePartFilterBar
          search={search}
          onSearchChange={handleSearchChange}
          categoryId={categoryId}
          onCategoryChange={handleCategoryChange}
          status={status}
          onStatusChange={handleStatusChange}
          categories={categoriesList}
          onAddPart={() => {
            setSelectedPart(null);
            setIsFormOpen(true);
          }}
          onManageCategories={() => setIsCategoryOpen(true)}
        />
      </Card>

      <Card className="shadow-xs overflow-hidden">
        <SparePartTable
          parts={partsList}
          isLoading={isLoading}
          currentPage={meta.currentPage || page}
          lastPage={meta.lastPage || 1}
          total={meta.total || 0}
          onPageChange={setPage}
          onEdit={(part) => {
            setSelectedPart(part);
            setIsFormOpen(true);
          }}
          onAdjust={(part) => {
            setSelectedPart(part);
            setIsAdjustOpen(true);
          }}
          onDelete={(part) => {
            setPartToDelete(part);
            setIsDeleteOpen(true);
          }}
        />
      </Card>

      <SparePartFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        initialData={selectedPart}
        categories={categoriesList}
        onSuccess={invalidateData}
      />

      <AdjustStockDialog
        open={isAdjustOpen}
        onOpenChange={setIsAdjustOpen}
        part={selectedPart}
        defaultType="CORRECTION_MANUAL"
        onSuccess={invalidateData}
      />

      <CategoryManagerDialog
        open={isCategoryOpen}
        onOpenChange={setIsCategoryOpen}
        categories={categoriesList}
        onSuccess={invalidateData}
      />

      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              Hapus Suku Cadang
            </DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus suku cadang{' '}
              <strong className="text-foreground">{partToDelete?.name}</strong>? Tindakan ini tidak dapat
              dibatalkan jika part belum memiliki riwayat transaksi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)} disabled={isDeleting}>
              Batal
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
