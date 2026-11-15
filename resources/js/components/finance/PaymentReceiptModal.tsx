import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi } from '../../services/api';
import { terbilang } from '../../lib/terbilang';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Printer, ShieldCheck, CheckCircle2, Building, Car, FileText } from 'lucide-react';

interface PaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentId: number | null;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  isOpen,
  onClose,
  paymentId,
}) => {
  const { data: receiptData, isLoading } = useQuery({
    queryKey: ['payment-receipt', paymentId],
    queryFn: () => paymentsApi.getPaymentReceipt(paymentId!),
    enabled: isOpen && !!paymentId,
  });

  if (!isOpen || !paymentId) return null;

  const data = receiptData?.data;
  const customer = data?.customer;
  const order = data?.order;
  const workOrder = data?.workOrder;
  const sparePartSale = data?.sparePartSale;
  const verifiedBy = data?.verifiedBy;
  const bank = data?.dealerBankAccount;

  const handlePrint = () => {
    window.print();
  };

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPaymentTypeName = (type?: string) => {
    switch (type) {
      case 'BOOKING_FEE':
        return 'Tanda Jadi Pemesanan (Booking Fee)';
      case 'DOWN_PAYMENT':
        return 'Uang Muka Pembelian Unit (Down Payment)';
      case 'SETTLEMENT':
        return 'Pelunasan Sisa Tagihan Kendaraan';
      case 'SERVICE_FEE':
        return 'Pembayaran Jasa & Suku Cadang Bengkel';
      case 'SPARE_PART_SALE':
        return 'Pembelian Langsung Suku Cadang (Kasir Sparepart)';
      default:
        return type || 'Pembayaran Transaksi Showroom';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-xl print:shadow-none print:border-none print:max-w-none print:w-full print:rounded-none">
        <DialogHeader className="p-5 pb-4 bg-muted/20 border-b border-border/80 flex flex-row items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 border border-border/80 flex items-center justify-center text-primary shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-heading font-bold tracking-tight text-foreground">
                Kwitansi Pembayaran Sah
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official Dealership Payment Receipt & Mutasi Giro Rekonsiliasi
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="rounded-lg h-9 text-xs font-semibold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / PDF</span>
            </Button>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="p-12 text-center text-muted-foreground font-mono text-xs">
            Memuat data kwitansi sah...
          </div>
        ) : !data ? (
          <div className="p-8 text-center text-rose-600 text-xs font-medium">
            Gagal memuat rincian kwitansi pembayaran.
          </div>
        ) : (
          <div className="p-6 sm:p-8 space-y-6 print:p-0 max-h-[80vh] overflow-y-auto" id="official-receipt-print">
            {/* Kop Showroom Dealer */}
            <div className="flex justify-between items-start border-b-2 border-border/80 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-emerald-600" />
                  <h2 className="text-base font-heading font-bold tracking-tight text-foreground uppercase">
                    PT AutoMobil
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Integrated Dealer Management System (IMS) &bull; Showroom & Service Center
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Jl. Boulevard Otomotif Raya No. 88, Jakarta Selatan &bull; Hotline: (021) 8899-2345
                </p>
              </div>
              <div className="text-right">
                <span className="px-2.5 py-1 rounded-md bg-muted text-foreground font-mono text-xs font-semibold inline-block border border-border/80 select-text">
                  KWITANSI RESMI
                </span>
                <p className="text-xs font-mono font-bold mt-1 text-foreground select-text">
                  {data.receiptNumber}
                </p>
                <p className="text-[11px] font-mono text-muted-foreground">
                  {formatDate(data.paidAt)}
                </p>
              </div>
            </div>

            {/* Rekening Tujuan Resmi Showroom Notice */}
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-emerald-950">
              <div className="flex items-center gap-2.5">
                <Building className="h-4 w-4 text-emerald-700 shrink-0" />
                <div>
                  <span className="text-[10px] font-mono text-emerald-700 uppercase font-bold block">
                    Rekening Giro Resmi Showroom (Verified Bank Account):
                  </span>
                  <span className="font-mono font-bold text-foreground select-text">
                    {bank?.bankName} {bank?.accountType} - No. {bank?.accountNumber}
                  </span>
                  <span className="text-xs text-muted-foreground ml-1.5 font-medium">
                    a/n {bank?.accountHolder}
                  </span>
                </div>
              </div>
              <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-mono text-[10px] font-semibold select-text rounded-md px-2 py-0.5">
                {data.status === 'VERIFIED' ? 'DANA KLIRING' : data.status}
              </Badge>
            </div>

            {/* Rincian Kwitansi Tabel Utama */}
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Telah Diterima Dari:</span>
                <span className="sm:col-span-2 font-semibold text-foreground select-text">
                  {customer?.fullName || '-'} {customer?.phone ? `(${customer.phone})` : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Nominal Pembayaran:</span>
                <div className="sm:col-span-2 space-y-1">
                  <span className="text-base font-bold font-mono text-emerald-600 select-text">
                    {formatRupiah(data.amount)}
                  </span>
                  <p className="text-[11px] italic text-muted-foreground font-serif bg-muted/40 p-2.5 rounded-lg border border-border/60 select-text">
                    &ldquo;{terbilang(data.amount)}&rdquo;
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Untuk Keperluan:</span>
                <div className="sm:col-span-2 space-y-1.5">
                  <span className="font-semibold text-foreground block">
                    {getPaymentTypeName(data.paymentType)}
                  </span>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/60 font-mono text-[11px] space-y-1">
                    {order ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Surat Pesanan Kendaraan:</span>
                          <span className="font-semibold text-foreground select-text">{order.orderNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Unit Kendaraan:</span>
                          <span className="font-medium text-foreground select-text">{order.vehicleName}</span>
                        </div>
                        {order.vin && (
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Nomor Rangka (VIN):</span>
                            <span className="text-foreground select-text">{order.vin}</span>
                          </div>
                        )}
                        <div className="flex justify-between pt-1 border-t border-border/60">
                          <span className="text-muted-foreground">Total Nilai SPK:</span>
                          <span className="font-semibold text-foreground select-text">{formatRupiah(order.totalOrderPrice)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sisa Piutang Berjalan:</span>
                          <span className="font-bold text-amber-600 select-text">
                            {formatRupiah(order.outstandingBalance)}
                          </span>
                        </div>
                      </>
                    ) : workOrder ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Nomor Perintah Kerja:</span>
                          <span className="font-semibold text-foreground select-text">{workOrder.orderNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Keluhan Konsumen:</span>
                          <span className="text-foreground">{workOrder.customerComplaint || '-'}</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-border/60">
                          <span className="text-muted-foreground">Total Tagihan Jasa & Part:</span>
                          <span className="font-semibold text-foreground select-text">{formatRupiah(workOrder.totalCost)}</span>
                        </div>
                      </>
                    ) : sparePartSale ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Nomor Nota Sparepart:</span>
                          <span className="font-semibold text-foreground select-text">{sparePartSale.receiptNumber}</span>
                        </div>
                        {(sparePartSale.items || []).map((it: any, idx: number) => (
                          <div key={idx} className="flex justify-between text-[10px] text-muted-foreground">
                            <span>{it.name} ({it.quantity} {it.unitOfMeasure})</span>
                            <span className="font-mono">{formatRupiah(it.subtotal)}</span>
                          </div>
                        ))}
                        <div className="flex justify-between pt-1 border-t border-border/60">
                          <span className="text-muted-foreground">Total Pembelian Part:</span>
                          <span className="font-semibold text-foreground select-text">{formatRupiah(sparePartSale.totalAmount)}</span>
                        </div>
                      </>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 border-b border-border/60">
                <span className="text-muted-foreground font-medium">Metode & Referensi:</span>
                <span className="sm:col-span-2 font-mono text-xs">
                  <strong className="text-foreground">{data.paymentMethod}</strong>
                  {data.referenceProof ? ` (Ref: ${data.referenceProof})` : ''}
                </span>
              </div>
            </div>

            {/* Tanda Tangan & Stempel Kasir */}
            <div className="pt-4 flex justify-between items-end border-t border-border/80">
              <div className="space-y-1">
                <p className="text-[10px] text-muted-foreground font-mono">
                  * Dokumen ini sah dan diakui sebagai bukti transaksi resmi AutoMobil IMS.
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  Dicetak secara otomatis oleh sistem akuntansi dealer terintegrasi.
                </p>
              </div>

              <div className="text-center w-52 space-y-1">
                <p className="text-[10px] text-muted-foreground font-mono">
                  Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                <p className="text-xs font-semibold text-foreground uppercase font-heading">
                  Kasir Keuangan Dealer
                </p>
                <div className="h-16 flex items-center justify-center my-1 relative">
                  <div className="border-2 border-emerald-600/40 bg-emerald-50 text-emerald-700 rounded-full px-4 py-1.5 text-[11px] font-mono font-bold rotate-[-6deg] tracking-wider uppercase flex items-center gap-1.5 shadow-xs select-text">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>LUNAS &bull; VERIFIED</span>
                  </div>
                </div>
                <p className="text-xs font-mono font-semibold text-foreground underline select-text">
                  {verifiedBy?.fullName || 'Staf Kasir Finansial'}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  ID: {verifiedBy?.id ? `USR-${verifiedBy.id}` : 'FIN-CASHIER'} &bull; Showroom Staff
                </p>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
