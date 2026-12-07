import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Loader2, Printer } from 'lucide-react';
import { paymentsApi } from '../../services/api';
import { terbilang } from '../../lib/terbilang';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface PaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentId: number | null;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return dateStr;
  }
};

const getPaymentTypeName = (type?: string) => {
  switch (type) {
    case 'BOOKING_FEE':
      return 'Tanda Jadi Pemesanan Unit (Booking Fee)';
    case 'DOWN_PAYMENT':
      return 'Uang Muka Pembelian Unit (Down Payment)';
    case 'SETTLEMENT':
      return 'Pelunasan Sisa Tagihan Kendaraan';
    case 'SERVICE_FEE':
      return 'Pembayaran Jasa & Suku Cadang Bengkel';
    case 'SPARE_PART_SALE':
      return 'Pembelian Suku Cadang OTC (Kasir Workshop)';
    default:
      return type || 'Pembayaran Transaksi Dealer';
  }
};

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

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[740px] overflow-hidden border bg-card print:shadow-none print:border-none print:max-w-none print:w-full print:rounded-none">
        <DialogHeader className="p-4 border-b border-border flex flex-row items-center justify-between print:hidden">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <FileText className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Kuitansi Pembayaran Resmi</span>
          </DialogTitle>
          <Button type="button" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Cetak / PDF
          </Button>
        </DialogHeader>

        {isLoading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
            <span>Memuat data kuitansi resmi...</span>
          </div>
        ) : !data ? (
          <div className="p-8 text-center text-xs text-rose-600">
            Gagal memuat rincian kuitansi pembayaran.
          </div>
        ) : (
          <div
            id="official-receipt-print"
            className="p-4 max-h-[80vh] overflow-y-auto bg-white text-stone-900 rounded-none shadow-none space-y-3 text-xs print:max-h-none print:overflow-visible print:p-0"
          >
            {/* Kop & Identitas */}
            <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b-2 border-stone-900 pb-3 rounded-none shadow-none">
              <div>
                <div className="text-base font-semibold tracking-tight text-stone-900 uppercase">
                  PT AutoMobil
                </div>
                <div className="text-xs font-medium text-stone-700 uppercase">
                  {order
                    ? 'Kasir Showroom & Penjualan Unit'
                    : workOrder
                    ? 'Kasir Workshop — Servis Bengkel'
                    : 'Kasir Workshop — Suku Cadang OTC'}
                </div>
                <div className="text-xs text-stone-600 font-mono">
                  Jl. Boulevard Otomotif Raya No. 88, Jakarta Selatan &bull; (021) 8899-2345
                </div>
              </div>

              <div className="sm:text-right space-y-1">
                <div className="inline-block border border-stone-900 px-2.5 py-0.5 text-xs font-semibold uppercase rounded-none">
                  KUITANSI PEMBAYARAN RESMI
                </div>
                <div className="font-mono space-y-0.5">
                  <div>
                    <span className="text-stone-500">NO. KUITANSI: </span>
                    <span className="font-semibold text-stone-900">{data.receiptNumber}</span>
                  </div>
                  <div>
                    <span className="text-stone-500">TANGGAL: </span>
                    <span className="text-stone-800">{formatDate(data.paidAt)}</span>
                  </div>
                  {data.status === 'VERIFIED' && (
                    <div className="print:hidden pt-0.5">
                      <span className="inline-block border border-emerald-700 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-xs font-semibold uppercase rounded-none">
                        LUNAS
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Pembayar & Metode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 border border-stone-400 rounded-none">
              <div className="p-2.5 space-y-0.5 sm:border-r border-b sm:border-b-0 border-stone-400">
                <div className="font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
                  Telah Diterima Dari
                </div>
                <div className="font-semibold text-stone-900">{customer?.fullName || '-'}</div>
                <div className="text-stone-700 font-mono">{customer?.phone || '-'}</div>
              </div>
              <div className="p-2.5 space-y-0.5">
                <div className="font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
                  Keperluan &amp; Metode
                </div>
                <div className="font-semibold text-stone-900">{getPaymentTypeName(data.paymentType)}</div>
                <div className="font-mono text-stone-700">
                  {data.paymentMethod}
                  {data.referenceProof ? ` (Ref: ${data.referenceProof})` : ''}
                </div>
                <div className="font-mono text-stone-600">
                  {bank?.bankName || 'BANK BCA'} {bank?.accountNumber || '888-091-2345'} a/n{' '}
                  {bank?.accountHolder || 'PT AutoMobil'}
                </div>
              </div>
            </div>

            {/* Rincian Kategori */}
            {order && (
              <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none">
                <thead>
                  <tr className="bg-stone-100 border-b border-stone-800 font-semibold uppercase">
                    <th className="py-1.5 px-2 border-r border-stone-300">No. SPK</th>
                    <th className="py-1.5 px-2 border-r border-stone-300">Unit Kendaraan</th>
                    <th className="py-1.5 px-2 border-r border-stone-300 text-right">Total SPK</th>
                    <th className="py-1.5 px-2 text-right">Sisa Piutang</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-1.5 px-2 border-r border-stone-300 font-mono font-semibold">
                      {order.orderNumber}
                    </td>
                    <td className="py-1.5 px-2 border-r border-stone-300">{order.vehicleName}</td>
                    <td className="py-1.5 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                      {formatRupiah(order.totalOrderPrice)}
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold tabular-nums">
                      {formatRupiah(order.outstandingBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            {workOrder && (
              <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none">
                <thead>
                  <tr className="bg-stone-100 border-b border-stone-800 font-semibold uppercase">
                    <th className="py-1.5 px-2 border-r border-stone-300">No. SPK</th>
                    <th className="py-1.5 px-2 border-r border-stone-300">Kendaraan</th>
                    <th className="py-1.5 px-2 text-right">Total Tagihan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-1.5 px-2 border-r border-stone-300 font-mono font-semibold">
                      {workOrder.orderNumber}
                    </td>
                    <td className="py-1.5 px-2 border-r border-stone-300">{workOrder.vehicleName}</td>
                    <td className="py-1.5 px-2 text-right font-mono font-semibold tabular-nums">
                      {formatRupiah(workOrder.totalCost)}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}

            {sparePartSale && (
              <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none">
                <thead>
                  <tr className="bg-stone-100 border-b border-stone-800 font-semibold uppercase">
                    <th className="py-1.5 px-2 border-r border-stone-300">Item ({sparePartSale.receiptNumber})</th>
                    <th className="py-1.5 px-2 border-r border-stone-300 text-center">Qty</th>
                    <th className="py-1.5 px-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-300">
                  {(sparePartSale.items || []).map((it: any, idx: number) => (
                    <tr key={idx}>
                      <td className="py-1 px-2 border-r border-stone-300">{it.name}</td>
                      <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                        {it.quantity} {it.unitOfMeasure}
                      </td>
                      <td className="py-1 px-2 text-right font-mono font-semibold tabular-nums">
                        {formatRupiah(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Terbilang & Total */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-7 border border-stone-400 p-2.5 rounded-none space-y-1">
                <div className="font-semibold uppercase text-stone-600">Terbilang</div>
                <p className="font-serif italic text-stone-800">&ldquo;{terbilang(data.amount)}&rdquo;</p>
                <p className="font-medium text-stone-700 pt-1 border-t border-stone-200">
                  Pembayaran sah jika disertai stempel dan tanda tangan kasir.
                </p>
              </div>

              <div className="sm:col-span-5 border border-stone-800 rounded-none">
                <div className="bg-stone-100 px-2.5 py-1.5 flex justify-between items-center">
                  <span className="font-semibold uppercase text-stone-900">TOTAL DIBAYAR</span>
                  <span className="font-mono font-semibold text-sm tabular-nums text-stone-900">
                    {formatRupiah(data.amount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Tanda Tangan */}
            <div className="pt-3 border-t border-stone-400 grid grid-cols-2 gap-4 text-center">
              <div className="border border-stone-300 p-2 rounded-none space-y-10">
                <div className="font-semibold text-stone-800">Penyetor / Pelanggan</div>
                <div className="border-t border-stone-500 pt-1 text-stone-700">
                  {customer?.fullName || 'Pelanggan'}
                </div>
              </div>
              <div className="border border-stone-400 p-2 rounded-none space-y-10">
                <div className="font-semibold text-stone-800">Stempel &amp; Tanda Tangan Kasir</div>
                <div className="border-t border-stone-500 pt-1 text-stone-700">
                  {verifiedBy?.fullName || 'Kasir Keuangan Dealer'}
                </div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
