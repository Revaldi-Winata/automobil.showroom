import React, { useState, useEffect } from 'react';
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
import { Badge } from '../ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { ShieldCheck, CheckCircle2, XCircle, FileText, ExternalLink, Wrench, Globe, Store } from 'lucide-react';

interface VerifyPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
  onSuccess?: (payment: any) => void;
}

export const VerifyPaymentModal: React.FC<VerifyPaymentModalProps> = ({
  isOpen,
  onClose,
  payment,
  onSuccess,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('CASH');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [referenceProof, setReferenceProof] = useState<string>('');

  useEffect(() => {
    if (payment && isOpen) {
      const existingMethod = payment.payment_method || payment.paymentMethod || 'CASH';
      setPaymentMethod(existingMethod === 'PENDING' ? 'CASH' : existingMethod);
      setCashReceived(String(Number(payment.amount) || 0));
      setReferenceProof(payment.reference_proof || payment.referenceProof || '');
      setNotes('');
    }
  }, [payment, isOpen]);

  const verifyMutation = useMutation({
    mutationFn: (decision: 'VERIFIED' | 'REJECTED') => {
      const cashVal = Number(cashReceived) || 0;
      if (decision === 'VERIFIED' && cashVal < (Number(payment?.amount) || 0)) {
        throw new Error('Nominal uang diterima tidak boleh lebih rendah dari total tagihan.');
      }
      return paymentsApi.verifyPayment(payment.id, {
        status: decision,
        notes: notes || undefined,
        paymentMethod: decision === 'VERIFIED' ? paymentMethod : undefined,
        cashReceived: decision === 'VERIFIED' ? cashVal : undefined,
        referenceProof: referenceProof || undefined,
      });
    },
    onSuccess: (res: any, decision: 'VERIFIED' | 'REJECTED') => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-logs-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-list'] });
      queryClient.invalidateQueries({ queryKey: ['commissions-list'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-service-logs'] });
      toast.success(
        res.message || 'Status pembayaran telah diperbarui.',
        'Verifikasi Berhasil'
      );
      onClose();
      if (decision === 'VERIFIED' && onSuccess) {
        onSuccess(res?.data || payment);
      }
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || err.message || 'Terjadi kesalahan sistem.',
        'Verifikasi Gagal'
      );
    },
  });

  if (!payment) return null;

  const so = payment.sales_order || payment.salesOrder;
  const wo = payment.work_order || payment.workOrder;
  const sp = payment.spare_part_sale || payment.sparePartSale;
  const paymentNumber = payment.payment_number || payment.paymentNumber;
  const paymentType = payment.payment_type || payment.paymentType;
  const amount = Number(payment.amount) || 0;
  const cashNum = cashReceived === '' ? 0 : Number(cashReceived);
  const changeAmount = Math.max(0, cashNum - amount);
  const isCashInsufficient = Number.isNaN(cashNum) || cashNum < amount;

  const woParts = wo?.parts_used || wo?.partsUsed || [];

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto p-0 rounded-[14px] border border-border/80 bg-card shadow-xl">
        <DialogHeader className="p-5 pb-4 bg-muted/20 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-heading font-bold tracking-tight text-foreground">
                {wo ? 'Cocokkan Kertas & Verifikasi Bayar' : 'Verifikasi Pembayaran Kasir Showroom'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {wo
                  ? 'Cocokkan rincian item jasa & sparepart pada kertas yang dibawa customer dengan sistem sebelum menerima pembayaran.'
                  : 'Verifikasi mutasi rekening giro kasir resmi showroom dengan bukti transfer / EDC konsumen.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {/* Detail Informasi Transaksi & SPK */}
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/80 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. Transaksi Kasir:</span>
              <span className="font-bold text-foreground select-text">{paymentNumber}</span>
            </div>
            {so && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sales Order SPK:</span>
                  <span className="font-bold text-foreground select-text">{so.order_number || so.orderNumber || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pelanggan:</span>
                  <span className="font-bold text-foreground select-text">{so.customer?.fullName || so.customer?.full_name || '-'}</span>
                </div>
                {so.vehicle && (
                  <div className="pt-2 border-t border-border/60 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Unit Kendaraan:</span>
                      <span className="font-bold text-foreground select-text">
                        {so.vehicle.variant?.model?.brand?.name || ''} {so.vehicle.variant?.model?.name || ''} {so.vehicle.variant?.name || ''}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>Plat & VIN:</span>
                      <span className="font-mono select-text">{so.vehicle.plate_number || so.vehicle.plateNumber || '-'} &bull; {so.vehicle.vin || '-'}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Status Stok Inventaris:</span>
                      <span className="font-semibold text-emerald-600">
                        {so.vehicle.status === 'AVAILABLE' ? 'AVAILABLE (Auto-Kunci RESERVED)' : so.vehicle.status}
                      </span>
                    </div>
                  </div>
                )}
                <div className="pt-2 border-t border-border/60 space-y-1 text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Kanal Kedatangan:</span>
                    {so.channel_source === 'OFFLINE_WALKIN' ? (
                      <Badge className="bg-muted text-muted-foreground border-border text-[10px] font-medium gap-1 select-text rounded-md px-1.5 py-0.5">
                        <Store className="h-3 w-3" />
                        Walk-In (100% Offline)
                      </Badge>
                    ) : (
                      <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-medium gap-1 select-text rounded-md px-1.5 py-0.5">
                        <Globe className="h-3 w-3" />
                        Online Lead (Split 20/80)
                      </Badge>
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sales Pendamping:</span>
                    <span className="text-foreground font-medium select-text">
                      {so.offline_sales?.fullName || so.offline_sales?.full_name || so.sales?.fullName || so.sales?.full_name || 'Sales Showroom'}
                      {so.online_sales && ` • Online: ${so.online_sales.fullName || so.online_sales.full_name}`}
                    </span>
                  </div>
                </div>
              </>
            )}
            {wo && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SPK / Faktur Bengkel:</span>
                  <span className="font-bold text-foreground select-text">
                    {wo.order_number || wo.orderNumber} ({wo.invoice_number || '-'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pelanggan & Mobil:</span>
                  <span className="font-bold text-foreground select-text">
                    {wo.customer?.fullName || wo.customer?.full_name || '-'} • {wo.display_license_plate || '-'}
                  </span>
                </div>
              </>
            )}
            {sp && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nota Sparepart:</span>
                <span className="font-bold text-foreground select-text">{sp.receipt_number} ({sp.buyer_name})</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pos Pembayaran:</span>
              <span className="font-bold text-foreground select-text">{paymentType}</span>
            </div>

            {wo && (
              <div className="pt-2 border-t border-border/60 space-y-1">
                <div className="flex items-center gap-1 text-[11px] font-bold text-foreground">
                  <Wrench className="h-3.5 w-3.5 text-primary" />
                  <span>Rincian Kertas Servis (Untuk Dicocokkan):</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Biaya Jasa Mekanik:</span>
                  <span className="font-mono">{formatRupiah(Number(wo.labor_cost) || 0)}</span>
                </div>
                {woParts.map((wp: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-[11px]">
                    <span className="text-muted-foreground">
                      {wp.spare_part?.name || wp.sparePart?.name || 'Part'} ({wp.quantity}x)
                    </span>
                    <span className="font-mono">{formatRupiah(Number(wp.subtotal) || 0)}</span>
                  </div>
                ))}
                {Number(wo.warranty_discount_amount) > 0 && (
                  <div className="flex justify-between text-[11px] text-emerald-600">
                    <span>Subsidi Jasa Garansi:</span>
                    <span className="font-mono">- {formatRupiah(Number(wo.warranty_discount_amount))}</span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-between pt-2 border-t border-border/60 text-sm">
              <span className="font-bold text-foreground">Total Tagihan:</span>
              <span className="font-mono font-bold text-emerald-600 select-text">{formatRupiah(amount)}</span>
            </div>
          </div>

          {/* Form Pilihan Metode Bayar Aktual & Uang Kembalian (Kasir) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground">Metode Pembayaran *</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="h-9 rounded-lg text-xs border-border/80 bg-background">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-lg">
                  <SelectItem value="CASH" className="text-xs">Tunai Kasir Showroom</SelectItem>
                  <SelectItem value="QRIS" className="text-xs">QRIS Resmi Showroom</SelectItem>
                  <SelectItem value="BANK_TRANSFER" className="text-xs">Transfer BCA Giro Showroom</SelectItem>
                  <SelectItem value="DEBIT_CARD" className="text-xs">EDC Kartu Debit</SelectItem>
                  <SelectItem value="CREDIT_CARD" className="text-xs">EDC Kartu Kredit</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground">Nominal Diterima (Rp) *</Label>
              <Input
                type="number"
                min={0}
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                className={`h-9 rounded-lg text-xs font-mono font-bold bg-background ${
                  isCashInsufficient ? 'border-rose-400 focus-visible:ring-rose-500' : 'border-border/80'
                }`}
              />
              <div className={`text-[11px] font-mono font-semibold ${isCashInsufficient ? 'text-rose-600' : 'text-emerald-600'}`}>
                {isCashInsufficient
                  ? `Ditolak: kurang ${formatRupiah(amount - (Number.isNaN(cashNum) ? 0 : cashNum))}`
                  : paymentMethod === 'CASH'
                    ? `Kembalian: ${formatRupiah(changeAmount)}`
                    : 'Nominal sesuai tagihan'}
              </div>
            </div>

            {paymentMethod !== 'CASH' && (
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs font-semibold text-foreground">No. Referensi / Resi Transfer</Label>
                <Input
                  value={referenceProof}
                  onChange={(e) => setReferenceProof(e.target.value)}
                  placeholder="cth: BCA-REF-888123 / No. Struk EDC"
                  className="h-9 rounded-lg text-xs font-mono border-border/80 bg-background"
                />
              </div>
            )}
          </div>

          {referenceProof && referenceProof.startsWith('http') && (
            <div className="p-2.5 rounded-lg bg-muted/40 border border-border/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 truncate">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-mono truncate text-foreground select-text">{referenceProof}</span>
              </div>
              <a
                href={referenceProof}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline flex items-center gap-1 font-semibold shrink-0 ml-2"
              >
                <span>Lihat Resi</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Catatan Verifikasi Kasir</Label>
            <Textarea
              placeholder="cth: Mutasi rekening giro cocok, pelunasan SPK berhasil diverifikasi kasir..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-lg text-xs min-h-[60px] border-border/80 bg-background"
            />
          </div>

          <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg text-xs h-9 sm:mr-auto border-border/80 hover:bg-muted/40"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={verifyMutation.isPending}
              onClick={() => verifyMutation.mutate('REJECTED')}
              className="rounded-lg text-xs h-9 font-medium gap-1.5 text-rose-700 border-rose-200 hover:bg-rose-50"
            >
              <XCircle className="h-4 w-4" />
              <span>Tolak</span>
            </Button>
            <Button
              type="button"
              disabled={verifyMutation.isPending || isCashInsufficient}
              onClick={() => verifyMutation.mutate('VERIFIED')}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Verifikasi Lunas & Stempel</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
