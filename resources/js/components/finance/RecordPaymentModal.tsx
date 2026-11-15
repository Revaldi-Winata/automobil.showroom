import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { paymentsApi, salesApi, workshopApi } from '../../services/api';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { CreditCard, CheckCircle2, Landmark, Wrench, Car } from 'lucide-react';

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

  const [targetType, setTargetType] = useState<'SALES_ORDER' | 'WORK_ORDER'>('SALES_ORDER');
  const [salesOrderId, setSalesOrderId] = useState<number | undefined>(defaultSalesOrderId);
  const [workOrderId, setWorkOrderId] = useState<number | undefined>();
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
    enabled: isOpen && targetType === 'SALES_ORDER',
  });

  // Ambil daftar Work Order aktif
  const { data: woData } = useQuery({
    queryKey: ['work-orders-dropdown'],
    queryFn: () => workshopApi.getWorkOrders({ limit: 50 }),
    enabled: isOpen && targetType === 'WORK_ORDER',
  });

  const salesOrders = soData?.data?.items || (Array.isArray(soData?.data) ? soData.data : []);
  const workOrders = Array.isArray(woData?.data) ? woData.data : woData?.data?.items || [];

  const recordMutation = useMutation({
    mutationFn: () =>
      paymentsApi.recordPayment({
        salesOrderId: targetType === 'SALES_ORDER' ? salesOrderId : undefined,
        workOrderId: targetType === 'WORK_ORDER' ? workOrderId : undefined,
        amount,
        paymentType,
        paymentMethod,
        referenceProof: referenceProof || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-list'] });
      queryClient.invalidateQueries({ queryKey: ['commissions-list'] });
      queryClient.invalidateQueries({ queryKey: ['work-orders'] });
      toast.success(
        res.message || 'Transaksi telah masuk antrean verifikasi kasir.',
        'Pembayaran Berhasil Dicatat'
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Mencatat Pembayaran'
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (targetType === 'SALES_ORDER' && !salesOrderId) {
      toast.error('Pilih Sales Order target pembayaran.', 'Formulir Belum Lengkap');
      return;
    }
    if (targetType === 'WORK_ORDER' && !workOrderId) {
      toast.error('Pilih Work Order bengkel target pembayaran.', 'Formulir Belum Lengkap');
      return;
    }
    if (amount <= 0) {
      toast.error('Pastikan nominal lebih dari 0.', 'Formulir Belum Valid');
      return;
    }
    recordMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto p-0 rounded-[14px] border border-border/80 bg-card shadow-xl">
        <DialogHeader className="p-5 pb-4 bg-muted/20 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-heading font-bold tracking-tight text-foreground">
                Catat Penerimaan Kas / Transfer Masuk
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Catat mutasi penerimaan pembayaran konsumen ke Rekening Giro Resmi Showroom.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Banner Rekening Resmi Dealer (DESIGN.md Clean Studio Slate) */}
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
            <div className="flex items-center gap-2 text-emerald-800 font-mono text-[10px] font-bold uppercase tracking-wider">
              <Landmark className="h-3.5 w-3.5" />
              <span>Rekening Giro Resmi Showroom (Anti-Fraud Policy):</span>
            </div>
            <p className="font-mono text-xs font-bold text-foreground">
              BANK BCA &bull; No. Rek: <span className="text-emerald-700 underline font-semibold select-text">888-091-2345</span>
            </p>
            <p className="text-[11px] text-muted-foreground">
              a/n <strong>PT AutoMobil</strong> (Staf dilarang keras menerima kas ke rekening pribadi!)
            </p>
          </div>

          {/* Toggle Target: Kendaraan vs Servis */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Tujuan Alokasi Pembayaran</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={targetType === 'SALES_ORDER' ? 'default' : 'outline'}
                onClick={() => {
                  setTargetType('SALES_ORDER');
                  setPaymentType('DOWN_PAYMENT');
                }}
                className={`h-9 text-xs font-semibold gap-2 rounded-lg ${
                  targetType === 'SALES_ORDER'
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border/80 text-foreground hover:bg-muted/40'
                }`}
              >
                <Car className="h-4 w-4" />
                <span>Unit SPK Kendaraan</span>
              </Button>
              <Button
                type="button"
                variant={targetType === 'WORK_ORDER' ? 'default' : 'outline'}
                onClick={() => {
                  setTargetType('WORK_ORDER');
                  setPaymentType('SERVICE_FEE');
                }}
                className={`h-9 text-xs font-semibold gap-2 rounded-lg ${
                  targetType === 'WORK_ORDER'
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'border-border/80 text-foreground hover:bg-muted/40'
                }`}
              >
                <Wrench className="h-4 w-4" />
                <span>Servis Bengkel (WO)</span>
              </Button>
            </div>
          </div>

          {/* Dropdown Target */}
          {targetType === 'SALES_ORDER' ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Nomor Surat Pesanan (SPK) *</Label>
              <Select
                value={salesOrderId ? String(salesOrderId) : ''}
                onValueChange={(val) => setSalesOrderId(val ? Number(val) : undefined)}
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs font-mono border-border/80 bg-background">
                  <SelectValue placeholder="-- Pilih Surat Pesanan Kendaraan (SPK) --" />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {salesOrders.map((so: any) => (
                    <SelectItem key={so.id} value={String(so.id)} className="text-xs">
                      {so.orderNumber || so.order_number} - {so.customer?.fullName || so.customer?.full_name} (Sisa: Rp{' '}
                      {Number(so.outstandingBalance || so.outstanding_balance || 0).toLocaleString('id-ID')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {(() => {
                const sel = salesOrders.find((s: any) => s.id === salesOrderId);
                if (!sel) return null;
                const v = sel.vehicle;
                const brand = typeof v?.brand === 'object' ? v?.brand?.name : v?.brand;
                const model = typeof v?.model === 'object' ? v?.model?.name : v?.model;
                return (
                  <div className="p-2.5 rounded-lg border border-border/80 bg-muted/30 text-[11px] font-mono flex items-center justify-between">
                    <div className="truncate">
                      <span className="font-bold text-foreground block truncate">
                        {brand || ''} {model || ''} {v?.variant?.name || ''}
                      </span>
                      <span className="text-muted-foreground text-[10px]">
                        Plat: {v?.plate_number || v?.plateNumber || '-'} &bull; Status: {v?.status || 'AVAILABLE'}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-muted-foreground block">Sisa Tagihan</span>
                      <span className="font-bold text-amber-600">
                        Rp {Number(sel.outstandingBalance || sel.outstanding_balance || 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Nomor Work Order Bengkel *</Label>
              <Select
                value={workOrderId ? String(workOrderId) : ''}
                onValueChange={(val) => {
                  const id = val ? Number(val) : undefined;
                  setWorkOrderId(id);
                  const sel = workOrders.find((w: any) => w.id === id);
                  const woTotal = sel ? Number(sel.total_cost ?? sel.totalCost ?? 0) : 0;
                  if (woTotal > 0) {
                    setAmount(woTotal);
                  }
                }}
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs font-mono border-border/80 bg-background">
                  <SelectValue placeholder="-- Pilih Work Order Bengkel --" />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {workOrders.map((wo: any) => (
                    <SelectItem key={wo.id} value={String(wo.id)} className="text-xs">
                      {wo.order_number || wo.orderNumber} - {wo.customer?.fullName || wo.customer?.full_name || 'Pelanggan'} (Total: Rp{' '}
                      {Number(wo.total_cost ?? wo.totalCost ?? 0).toLocaleString('id-ID')})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Jenis Penerimaan</Label>
              <Select
                value={paymentType}
                onValueChange={(val: any) => setPaymentType(val)}
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs border-border/80 bg-background">
                  <SelectValue placeholder="Pilih Tipe Pembayaran" />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  {targetType === 'SALES_ORDER' ? (
                    <>
                      <SelectItem value="BOOKING_FEE" className="text-xs">Tanda Jadi (Booking Fee)</SelectItem>
                      <SelectItem value="DOWN_PAYMENT" className="text-xs">Uang Muka (DP)</SelectItem>
                      <SelectItem value="SETTLEMENT" className="text-xs">Pelunasan Akhir</SelectItem>
                    </>
                  ) : (
                    <SelectItem value="SERVICE_FEE" className="text-xs">Biaya Jasa & Suku Cadang</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Kanal Pembayaran</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val: any) => setPaymentMethod(val)}
              >
                <SelectTrigger className="w-full h-9 rounded-lg text-xs border-border/80 bg-background">
                  <SelectValue placeholder="Pilih Metode" />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="BANK_TRANSFER" className="text-xs">Transfer Bank (BCA Giro Showroom)</SelectItem>
                  <SelectItem value="CASH" className="text-xs">Tunai Kasir Showroom</SelectItem>
                  <SelectItem value="DEBIT_CARD" className="text-xs">Mesin EDC Kartu Debit</SelectItem>
                  <SelectItem value="CREDIT_CARD" className="text-xs">Mesin EDC Kartu Kredit</SelectItem>
                  <SelectItem value="LEASING_DISBURSEMENT" className="text-xs">Pencairan Lembaga Leasing</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Nominal Pembayaran (Rp) *</Label>
            <Input
              type="number"
              min={1000}
              step={10000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="rounded-lg text-xs h-9 font-mono font-bold border-border/80 bg-background"
              required
            />
            <span className="text-[11px] font-mono text-muted-foreground block">
              Terbaca: Rp {amount.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">No. Referensi / Nomor Struk (Opsional)</Label>
            <Input
              placeholder="e.g. Nomor Referensi BCA / URL Struk Transfer"
              value={referenceProof}
              onChange={(e) => setReferenceProof(e.target.value)}
              className="rounded-lg text-xs h-9 font-mono border-border/80 bg-background"
            />
          </div>

          <DialogFooter className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg text-xs h-9 border-border/80 hover:bg-muted/40"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={recordMutation.isPending}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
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
