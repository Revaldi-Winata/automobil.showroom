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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ShieldCheck, CheckCircle2, XCircle, FileText, ExternalLink } from 'lucide-react';

interface VerifyPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
}

export const VerifyPaymentModal: React.FC<VerifyPaymentModalProps> = ({
  isOpen,
  onClose,
  payment,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');

  const verifyMutation = useMutation({
    mutationFn: (decision: 'VERIFIED' | 'REJECTED') =>
      paymentsApi.verifyPayment(payment.id, {
        status: decision,
        notes: notes || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(
        res.message || 'Status pembayaran telah diperbarui.',
        'Verifikasi Berhasil',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Verifikasi Gagal',
      );
    },
  });

  if (!payment) return null;

  const so = payment.salesOrder;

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
                {t('payments.verifyModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('payments.verifyModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-4">
          {/* Rincian Transaksi */}
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2.5 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. Transaksi:</span>
              <span className="font-bold text-foreground">{payment.paymentNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sales Order:</span>
              <span className="font-bold text-foreground">{so?.orderNumber || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer:</span>
              <span className="font-bold text-foreground">{so?.customer?.fullName || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pos Pembayaran:</span>
              <span className="font-bold text-primary">{payment.paymentType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Metode Bayar:</span>
              <span className="font-bold text-foreground">{payment.paymentMethod}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border/60 text-sm">
              <span className="font-bold text-foreground">Nominal Masuk:</span>
              <span className="font-extrabold text-emerald-500">
                Rp {Number(payment.amount).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Bukti Slip / Resi */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.proof')}</Label>
            {payment.referenceProof ? (
              <div className="p-3 rounded-[12px] bg-muted/20 border border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 truncate">
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="font-mono truncate">{payment.referenceProof}</span>
                </div>
                {payment.referenceProof.startsWith('http') && (
                  <a
                    href={payment.referenceProof}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline flex items-center gap-1 font-bold shrink-0 ml-2"
                  >
                    <span>Lihat</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">
                Tidak ada lampiran URL bukti transfer (pembayaran tunai kasir / kartu debit).
              </p>
            )}
          </div>

          {/* Catatan Verifikator */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Catatan Verifikasi Kasir / Finance</Label>
            <Textarea
              placeholder="e.g. Dana telah masuk dan terkonfirmasi pada mutasi rekening koran dealer BCA..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-[12px] text-xs min-h-[65px]"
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
              disabled={verifyMutation.isPending}
              onClick={() => verifyMutation.mutate('REJECTED')}
              className="rounded-[12px] text-xs h-9 font-bold gap-1.5"
            >
              <XCircle className="h-4 w-4" />
              <span>Tolak Pembayaran</span>
            </Button>
            <Button
              type="button"
              disabled={verifyMutation.isPending}
              onClick={() => verifyMutation.mutate('VERIFIED')}
              className="rounded-[12px] text-xs h-9 font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Verifikasi & Setujui</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
