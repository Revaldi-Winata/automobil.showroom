import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { paymentsApi, salesApi } from '../../services/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
import { CreditCard, CheckCircle2 } from 'lucide-react';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSalesOrderId?: number;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  defaultSalesOrderId,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>(defaultSalesOrderId);
  const [amount, setAmount] = useState<number>(10000000);
  const [paymentType, setPaymentType] = useState<
    'BOOKING_FEE' | 'DOWN_PAYMENT' | 'SETTLEMENT' | 'SERVICE_FEE'
  >('DOWN_PAYMENT');
  const [paymentMethod, setPaymentMethod] = useState<
    'BANK_TRANSFER' | 'CASH' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'LEASING_DISBURSEMENT'
  >('BANK_TRANSFER');
  const [referenceProof, setReferenceProof] = useState<string>('');

  // Ambil daftar Sales Order yang aktif
  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const salesOrders = soData?.data?.items || [];

  const recordMutation = useMutation({
    mutationFn: () =>
      paymentsApi.recordPayment({
        salesOrderId,
        amount,
        paymentType,
        paymentMethod,
        referenceProof: referenceProof || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(
        res.message || 'Transaksi telah masuk antrean verifikasi kasir.',
        'Pembayaran Berhasil Dicatat',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Mencatat Pembayaran',
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!salesOrderId || amount <= 0) {
      toast.error('Pilih Sales Order dan pastikan nominal lebih dari 0.', 'Formulir Belum Valid');
      return;
    }
    recordMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden rounded-[28px] border-border bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 flex items-center justify-center text-primary">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                {t('payments.recordPaymentBtn')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Catat pembayaran masuk dari pelanggan untuk unit kendaraan Sales Order.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.orderNumber')}</Label>
            <select
              value={salesOrderId || ''}
              onChange={(e) => setSalesOrderId(Number(e.target.value) || undefined)}
              className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-mono font-medium"
              required
            >
              <option value="">-- Pilih Sales Order --</option>
              {salesOrders.map((so: any) => (
                <option key={so.id} value={so.id}>
                  {so.orderNumber} - {so.customer?.fullName} (Sisa: Rp{' '}
                  {Number(so.outstandingBalance).toLocaleString('id-ID')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('payments.type')}</Label>
              <select
                value={paymentType}
                onChange={(e: any) => setPaymentType(e.target.value)}
                className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-semibold"
              >
                <option value="BOOKING_FEE">Tanda Jadi (Booking Fee)</option>
                <option value="DOWN_PAYMENT">Uang Muka (DP)</option>
                <option value="SETTLEMENT">Pelunasan Akhir</option>
                <option value="SERVICE_FEE">Biaya Servis</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('payments.method')}</Label>
              <select
                value={paymentMethod}
                onChange={(e: any) => setPaymentMethod(e.target.value)}
                className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-semibold"
              >
                <option value="BANK_TRANSFER">Transfer Bank</option>
                <option value="CASH">Tunai / Kasir</option>
                <option value="DEBIT_CARD">Kartu Debit</option>
                <option value="CREDIT_CARD">Kartu Kredit</option>
                <option value="LEASING_DISBURSEMENT">Pencairan Leasing</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.amount')}</Label>
            <Input
              type="number"
              min={100000}
              step={100000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="rounded-[12px] text-xs h-10 font-mono font-bold"
              required
            />
            <span className="text-[11px] font-mono text-muted-foreground block">
              Terbaca: Rp {amount.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.proof')}</Label>
            <Input
              placeholder="e.g. https://storage.automobil.com/slips/slip-so-101.jpg atau No. Resi Bank"
              value={referenceProof}
              onChange={(e) => setReferenceProof(e.target.value)}
              className="rounded-[12px] text-xs h-10"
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
              disabled={recordMutation.isPending}
              className="rounded-[12px] text-xs h-9 font-bold gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{recordMutation.isPending ? 'Menyimpan...' : 'Simpan Pembayaran'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
