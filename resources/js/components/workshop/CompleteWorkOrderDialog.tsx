import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { WorkOrderItem } from '../../types/workshop';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Send } from 'lucide-react';

interface CompleteWorkOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workOrder: WorkOrderItem | null;
  onSuccess?: () => void;
}

const DEFAULT_ACTIONS = 'Pengerjaan servis berkala selesai diuji coba dan siap diserahterimakan.';

const formatCurrency = (val: number | string) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);

export const CompleteWorkOrderDialog: React.FC<CompleteWorkOrderDialogProps> = ({
  open,
  onOpenChange,
  workOrder,
  onSuccess,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [actionsTaken, setActionsTaken] = useState(DEFAULT_ACTIONS);

  useEffect(() => {
    if (open) {
      setActionsTaken(DEFAULT_ACTIONS);
    }
  }, [open]);

  const completeMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) =>
      workshopApi.completeWorkOrder(id, payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-summary-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-mechanics-list'] });
      queryClient.invalidateQueries({ queryKey: ['mechanics-list'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      onOpenChange(false);
      toast.success(
        res?.message || 'Servis selesai! Tagihan diteruskan ke Kasir Bengkel.',
        'Servis Selesai'
      );
      onSuccess?.();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyelesaikan SPK.', 'Gagal');
    },
  });

  const handleConfirm = () => {
    if (!workOrder) return;
    completeMutation.mutate({
      id: workOrder.id,
      payload: { actionsTaken },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md font-sans">
        <DialogHeader className="pb-2 border-b border-border/70 text-left">
          <DialogTitle className="text-base font-bold flex items-center gap-1.5 text-emerald-700">
            <Send className="w-4 h-4" />
            Selesai Servis & Teruskan ke Kasir
          </DialogTitle>
          <DialogDescription className="text-xs">
            Mekanik kembali Tersedia (+15 KPI per teknisi) dan tagihan diteruskan ke Kasir Bengkel.
          </DialogDescription>
        </DialogHeader>

        {workOrder && (
          <div className="space-y-2.5 py-1 text-xs">
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
              <div className="font-bold">
                {workOrder.display_vehicle_name || workOrder.external_vehicle_name} (
                {workOrder.display_license_plate || workOrder.external_license_plate})
              </div>
              <div className="text-[11px]">
                Pelanggan:{' '}
                <strong>
                  {workOrder.customer?.fullName ||
                    workOrder.customer?.full_name ||
                    workOrder.customer_name ||
                    'Pelanggan Umum'}
                </strong>
              </div>
              <div className="text-xs font-mono font-bold pt-1 border-t border-emerald-300">
                Total Tagihan: {formatCurrency(workOrder.total_cost || 0)}
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold block mb-1">Ringkasan Pekerjaan Selesai *</Label>
              <Textarea
                rows={2}
                value={actionsTaken}
                onChange={(e) => setActionsTaken(e.target.value)}
                className="text-xs resize-none"
              />
            </div>
          </div>
        )}

        <DialogFooter className="pt-2 border-t border-border/70 gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={completeMutation.isPending}
            onClick={handleConfirm}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          >
            {completeMutation.isPending ? 'Memproses...' : 'Konfirmasi Selesai'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
