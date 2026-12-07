import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi, sparePartsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { SparePartItem, WorkOrderItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { AlertTriangle, Plus } from 'lucide-react';

interface AddWorkOrderPartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: WorkOrderItem | null;
  onSuccess?: () => void;
}

const formatCurrency = (val: number | string) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

export const AddWorkOrderPartDialog: React.FC<AddWorkOrderPartDialogProps> = ({
  open,
  onOpenChange,
  workOrder,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [addPartId, setAddPartId] = useState('');
  const [addPartQty, setAddPartQty] = useState<number>(1);
  const [stockError, setStockError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAddPartId('');
      setAddPartQty(1);
      setStockError(null);
    }
  }, [open]);

  const { data: partsRes } = useQuery({
    queryKey: ['spare-parts-inventory-list'],
    queryFn: () => sparePartsApi.getSpareParts(),
    enabled: open,
    staleTime: 30_000,
    gcTime: 300_000,
  });

  const spareParts: SparePartItem[] = Array.isArray(partsRes?.data) ? partsRes.data : [];
  const selectedPart = spareParts.find((p) => String(p.id) === addPartId);
  const availableStock = selectedPart ? Number(selectedPart.stock_quantity ?? selectedPart.stockQuantity ?? 0) : 0;
  const isLocalStockExceeded = Boolean(selectedPart && addPartQty > availableStock);

  const addPartMutation = useMutation({
    mutationFn: ({ id, sparePartId, quantity }: { id: number; sparePartId: number; quantity: number }) =>
      workshopApi.addPartToWorkOrder(id, { sparePartId, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      if (workOrder?.id) {
        queryClient.invalidateQueries({ queryKey: ['workshop-order-detail', workOrder.id] });
      }
      queryClient.invalidateQueries({ queryKey: ['spare-parts-inventory-list'] });
      onOpenChange(false);
      toast.success('Sparepart ditambahkan & stok diperbarui.', 'Part Ditambahkan');
      onSuccess?.();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || 'Gagal menambahkan sparepart.';
      if (err.response?.status === 409) {
        setStockError(msg);
      } else {
        setStockError(msg);
      }
      toast.error(msg, 'Gagal');
    },
  });

  const handleSubmit = () => {
    if (!workOrder || !addPartId) return;
    setStockError(null);
    addPartMutation.mutate({
      id: workOrder.id,
      sparePartId: Number(addPartId),
      quantity: addPartQty,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md font-sans">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            Tambah Sparepart Susulan
          </DialogTitle>
          <DialogDescription className="text-xs">
            SPK #{workOrder?.order_number}. Penambahan part langsung memotong stok gudang.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1 text-xs">
          {(stockError || isLocalStockExceeded) && (
            <div className="p-2.5 bg-destructive/10 border border-destructive/40 text-destructive flex items-start gap-2 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {stockError || `Stok tidak mencukupi (Tersedia: ${availableStock}, Diminta: ${addPartQty}).`}
              </span>
            </div>
          )}

          <div>
            <Label className="text-xs font-semibold block mb-1">Pilih Sparepart *</Label>
            <Select
              value={addPartId}
              onValueChange={(val) => {
                setAddPartId(val);
                setStockError(null);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="-- Pilih Item Sparepart --" />
              </SelectTrigger>
              <SelectContent>
                {spareParts.map((p) => {
                  const stock = Number(p.stock_quantity ?? p.stockQuantity ?? 0);
                  const price = Number(p.unit_price ?? p.unitPrice ?? 0);
                  return (
                    <SelectItem key={p.id} value={String(p.id)} disabled={stock <= 0}>
                      {p.name} — {formatCurrency(price)} (Stok: {stock})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs font-semibold block mb-1">Jumlah *</Label>
            <NumericInput
              value={addPartQty}
              onValueChange={(val) => {
                setAddPartQty(Math.max(1, Number(val) || 0));
                setStockError(null);
              }}
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!addPartId || isLocalStockExceeded || addPartMutation.isPending}
            onClick={handleSubmit}
          >
            {addPartMutation.isPending ? 'Menambahkan...' : 'Tambahkan ke SPK'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
