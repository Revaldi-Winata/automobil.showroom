import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { paymentsApi } from '../../services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
}

export const RefundModal: React.FC<RefundModalProps> = ({
  isOpen,
  onClose,
  payment,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const maxAmount = payment ? Number(payment.amount) : 0;
  const [refundAmount, setRefundAmount] = useState<number>(maxAmount);
  const [reason, setReason] = useState<string>('');

  React.useEffect(() => {
    if (payment) {
      setRefundAmount(Number(payment.amount));
    }
  }, [payment]);

  const refundMutation = useMutation({
    mutationFn: () =>
      paymentsApi.refundPayment(payment.id, {
        refundAmount,
        reason,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(
        res.message || 'Status kendaraan telah dibebaskan kembali.',
        'Refund Berhasil Diproses',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Refund Gagal',
      );
    },
  });

  if (!payment) return null;

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (refundAmount <= 0 || refundAmount > maxAmount || !reason) {
      toast.error('Pastikan nominal valid dan sertakan alasan pembatalan.', 'Formulir Belum Lengkap');
      return;
    }
    refundMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden rounded-[28px] border-border bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-amber-500/10 flex items-center justify-center text-amber-500">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                {t('payments.refundModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('payments.refundModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-4 rounded-[16px] bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400 space-y-1">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Konsekuensi Pembatalan Unit (TC-INV-01/02)</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Jika pembayaran yang di-refund adalah Uang Tanda Jadi (Booking Fee), status unit mobil
              akan secara otomatis dikembalikan ke <strong>AVAILABLE</strong> dan reservasi dibatalkan.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Nominal Refund (Maks: Rp {maxAmount.toLocaleString('id-ID')})</Label>
            <Input
              type="number"
              min={100000}
              max={maxAmount}
              value={refundAmount}
              onChange={(e) => setRefundAmount(Number(e.target.value))}
              className="rounded-[12px] text-xs h-10 font-mono font-bold"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Alasan Pembatalan / Refund</Label>
            <Textarea
              placeholder="Contoh: Pelanggan mengajukan pembatalan pembelian unit akibat perpindahan domisili..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-[12px] text-xs min-h-[75px]"
              required
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-[12px] text-xs h-9"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={refundMutation.isPending}
              variant="destructive"
              className="rounded-[12px] text-xs h-9 font-bold gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{refundMutation.isPending ? 'Memproses...' : 'Proses Refund & Bebaskan Unit'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
