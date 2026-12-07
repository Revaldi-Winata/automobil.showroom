import React, { useEffect, useState } from 'react';
import { ImageOff, Receipt } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Separator } from '../ui/separator';
import { canPrintReceipt, canPrintWorkshopInvoice } from './CashierLogsTable';

interface CashierLogDetailModalProps {
  payment: any | null;
  onClose: () => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
};

export const CashierLogDetailModal: React.FC<CashierLogDetailModalProps> = ({
  payment,
  onClose,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [payment?.id]);

  if (!payment) {
    return (
      <Dialog open={false} onOpenChange={() => onClose()}>
        <DialogContent className="sm:max-w-lg" />
      </Dialog>
    );
  }

  const so = payment.sales_order || payment.salesOrder;
  const wo = payment.work_order || payment.workOrder;
  const sp = payment.spare_part_sale || payment.sparePartSale;
  const tradeIn = so?.trade_in_record || so?.tradeInRecord;
  const verifiedBy = payment.verified_by || payment.verifiedBy;
  const refund = payment.refund;
  const showReceipt = canPrintReceipt(payment);
  const showInvoice = canPrintWorkshopInvoice(payment);

  const customerName =
    so?.customer?.full_name ||
    wo?.customer?.full_name ||
    sp?.buyer_name ||
    'Pelanggan Umum';

  const orderRef =
    so?.order_number || wo?.invoice_number || wo?.order_number || sp?.receipt_number || '-';

  return (
    <Dialog open={Boolean(payment)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            Detail Transaksi Kasir
          </DialogTitle>
          <DialogDescription>
            Arsip audit transaksi read-only ({payment.payment_number}).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-stone-50 border border-stone-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                {payment.payment_number}
              </span>
              <div className="flex items-center gap-1.5">
                {payment.status === 'VERIFIED' && <Badge variant="success">Terverifikasi</Badge>}
                {payment.status === 'REFUNDED' && <Badge variant="warning">Direfund</Badge>}
                {payment.status === 'REJECTED' && <Badge variant="destructive">Ditolak</Badge>}
                {payment.status === 'PENDING_VERIFICATION' && (
                  <Badge variant="info">Menunggu</Badge>
                )}
                {payment.is_active === false && <Badge variant="outline">Nonaktif</Badge>}
              </div>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
              {formatRupiah(payment.amount)}
            </div>
            <div className="text-xs text-muted-foreground">
              Waktu: {formatDate(payment.paid_at || payment.created_at)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground block">Pelanggan</span>
              <span className="font-medium text-foreground">{customerName}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Referensi Order</span>
              <span className="font-mono text-foreground">{orderRef}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Metode Pembayaran</span>
              <span className="font-mono text-foreground">{payment.payment_method}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Verifikator</span>
              <span className="font-medium text-foreground">{verifiedBy?.full_name || '-'}</span>
            </div>
            <div className="col-span-2">
              <span className="text-muted-foreground block">No. Referensi Mutasi</span>
              <span className="font-mono text-foreground">{payment.reference_proof || '-'}</span>
            </div>
          </div>

          {tradeIn && (
            <div className="rounded-lg border border-stone-200 p-3 text-xs space-y-1">
              <span className="font-semibold text-foreground">Tukar Tambah (Trade-In)</span>
              <p className="text-muted-foreground">
                {tradeIn.vehicle_brand} {tradeIn.vehicle_model} ({tradeIn.manufacture_year}) •{' '}
                {tradeIn.license_plate}
              </p>
            </div>
          )}

          {payment.is_active === false && payment.deactivated_reason && (
            <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs space-y-1">
              <span className="font-semibold text-foreground">Alasan Nonaktif</span>
              <p className="text-muted-foreground">{payment.deactivated_reason}</p>
            </div>
          )}

          {payment.status === 'REFUNDED' && refund && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs space-y-1">
              <span className="font-semibold text-amber-900">Informasi Refund</span>
              <p className="font-mono tabular-nums text-amber-900">
                Nominal Refund: {formatRupiah(refund.refund_amount)}
              </p>
              <p className="text-amber-800">Alasan: {refund.reason}</p>
            </div>
          )}

          <Separator />

          <div className="space-y-2">
            <span className="text-xs font-medium text-muted-foreground block">
              Bukti Pembayaran
            </span>
            {payment.proof_image_url && !imgError ? (
              <img
                src={payment.proof_image_url}
                alt={`Bukti ${payment.payment_number}`}
                onError={() => setImgError(true)}
                className="w-full max-h-56 object-contain rounded-lg border border-stone-200 bg-stone-50"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 py-6 text-xs text-muted-foreground">
                <ImageOff className="h-5 w-5" strokeWidth={1.75} />
                <span>Bukti pembayaran tidak tersedia</span>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Tutup
          </Button>
          {showInvoice && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                window.open(
                  `/dashboard/workshop/invoices/${wo.id}`,
                  '_blank',
                  'noopener,noreferrer'
                )
              }
            >
              Cetak Invoice
            </Button>
          )}
          {showReceipt && (
            <Button
              type="button"
              onClick={() =>
                window.open(
                  `/dashboard/finance/payments/${payment.id}/receipt`,
                  '_blank',
                  'noopener,noreferrer'
                )
              }
            >
              Cetak Kuitansi
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
