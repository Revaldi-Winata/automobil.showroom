import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { tradeInApi } from '../../services/api';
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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ShieldCheck, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface ApproveTradeInModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeIn: any;
}

export const ApproveTradeInModal: React.FC<ApproveTradeInModalProps> = ({
  isOpen,
  onClose,
  tradeIn,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');

  const approveMutation = useMutation({
    mutationFn: (approved: boolean) =>
      tradeInApi.approveAppraisal(tradeIn.id, {
        approved,
        notes: notes || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['trade-in-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(
        res.message || 'Status trade-in telah diperbarui.',
        'Appraisal Berhasil Diproses',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Memproses Appraisal',
      );
    },
  });

  if (!tradeIn) return null;

  const so = tradeIn.salesOrder;
  const appraisedVal = Number(tradeIn.appraisedValue);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px] p-0 overflow-hidden rounded-[28px] border-border bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 flex items-center justify-center text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                {t('tradeIn.approveTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('tradeIn.approveDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-4">
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Unit Ditukar:</span>
              <span className="font-bold text-foreground">
                {tradeIn.vehicleBrand} {tradeIn.vehicleModel} ({tradeIn.manufactureYear})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. Plat Polisi:</span>
              <span className="font-bold text-foreground">{tradeIn.licensePlate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Odometer:</span>
              <span className="font-bold text-foreground">{tradeIn.odometerReading} KM</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Target Sales Order:</span>
              <span className="font-bold text-foreground">{so?.orderNumber}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border/60 text-sm">
              <span className="font-bold text-foreground">Taksiran Nilai Appraisal:</span>
              <span className="font-extrabold text-emerald-500">
                Rp {appraisedVal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-[12px] bg-primary/5 border border-primary/20 flex items-start gap-2.5 text-[11px] text-muted-foreground">
            <AlertCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              Persetujuan ini secara atomik akan memperbarui <strong>tradeInAllowance</strong> sebesar{' '}
              <strong>Rp {appraisedVal.toLocaleString('id-ID')}</strong> pada Sales Order #{so?.orderNumber},
              sehingga mengurangi sisa piutang (outstanding balance) pelanggan.
            </span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Catatan Otorisasi Manager</Label>
            <Textarea
              placeholder="e.g. Disetujui berdasarkan hasil cek fisik teknisi dan kelengkapan dokumen BPKB..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-[12px] text-xs min-h-[60px]"
            />
          </div>

          <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-[12px] text-xs h-9 sm:mr-auto"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(false)}
              className="rounded-[12px] text-xs h-9 font-bold gap-1.5"
            >
              <XCircle className="h-4 w-4" />
              <span>Tolak Appraisal</span>
            </Button>
            <Button
              type="button"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(true)}
              className="rounded-[12px] text-xs h-9 font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Setujui & Kreditkan</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
