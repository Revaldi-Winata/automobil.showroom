import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, Loader2, Printer } from 'lucide-react';
import { paymentsApi } from '../../../services/api';
import { terbilang } from '../../../lib/terbilang';
import { Button } from '../../../components/ui/button';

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

export const PaymentReceiptPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const paymentId = Number(id);

  const { data: receiptRes, isLoading, isError } = useQuery({
    queryKey: ['payment-receipt', paymentId],
    queryFn: () => paymentsApi.getPaymentReceipt(paymentId),
    enabled: !isNaN(paymentId) && paymentId > 0,
  });

  const data = receiptRes?.data;
  const customer = data?.customer;
  const order = data?.order;
  const workOrder = data?.workOrder;
  const sparePartSale = data?.sparePartSale;
  const verifiedBy = data?.verifiedBy;
  const bank = data?.dealerBankAccount;

  useEffect(() => {
    if (data?.receiptNumber) {
      document.title = `Kuitansi ${data.receiptNumber} - PT AutoMobil`;
    }
  }, [data]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 bg-stone-100 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
        <span>Memuat berkas kuitansi resmi PT AutoMobil...</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-100 p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <FileText className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="text-base font-semibold text-foreground">Kuitansi Pembayaran Tidak Ditemukan</h2>
        <p className="text-xs text-muted-foreground max-w-md">
          Data kuitansi kasir tidak ditemukan, belum diverifikasi, atau Anda tidak memiliki akses ke kategori transaksi ini.
        </p>
        <Button asChild variant="outline">
          <Link to="/dashboard/finance/logs">
            <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Kembali ke Log Transaksi Kasir
          </Link>
        </Button>
      </div>
    );
  }

  const isVerified = data.status === 'VERIFIED';

  return (
    <div className="min-h-screen bg-stone-100 py-6 px-4 text-stone-900 print:min-h-0 print:bg-white print:p-0">
      {/* Toolbar Pratinjau (Disembunyikan saat Print / PDF) */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/finance/logs">
              <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
              Log Kasir
            </Link>
          </Button>
          <span className="text-xs font-mono text-stone-600">{data.receiptNumber}</span>
        </div>

        <Button type="button" size="sm" onClick={handlePrint}>
          <Printer className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
          Cetak Kuitansi
        </Button>
      </div>

      {/* Lembar Kuitansi Resmi Lancip A4 */}
      <div
        id="official-receipt-sheet"
        className="max-w-[210mm] mx-auto bg-white border border-stone-400 rounded-none shadow-none p-4 print:max-w-none print:w-full print:border-none print:shadow-none print:p-0 space-y-3 text-xs"
      >
        {/* 1. Kop & Identitas Kuitansi */}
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
            <div className="text-xs text-stone-600">
              Jl. Boulevard Otomotif Raya No. 88, Jakarta Selatan
            </div>
            <div className="text-xs text-stone-600 font-mono">
              Telp: (021) 8899-2345 &bull; www.automobil.co.id
            </div>
          </div>

          <div className="sm:text-right w-full sm:w-auto space-y-1">
            <div className="inline-block border border-stone-900 px-2.5 py-0.5 text-xs font-semibold uppercase rounded-none shadow-none">
              KUITANSI PEMBAYARAN RESMI
            </div>
            <div className="font-mono text-xs space-y-0.5">
              <div>
                <span className="text-stone-500">NO. KUITANSI: </span>
                <span className="font-semibold text-stone-900 select-text">{data.receiptNumber}</span>
              </div>
              <div>
                <span className="text-stone-500">TANGGAL: </span>
                <span className="text-stone-800">{formatDate(data.paidAt)}</span>
              </div>
              {isVerified && (
                <div className="print:hidden pt-0.5">
                  <span className="inline-block border border-emerald-700 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-xs font-semibold uppercase rounded-none">
                    LUNAS
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Informasi Pembayar & Metode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 border border-stone-400 rounded-none shadow-none">
          <div className="p-2.5 space-y-0.5 sm:border-r border-b sm:border-b-0 border-stone-400 rounded-none">
            <div className="text-xs font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
              Telah Diterima Dari
            </div>
            <div className="font-semibold text-stone-900 select-text">{customer?.fullName || '-'}</div>
            <div className="text-stone-700">
              Telp / WA: <span className="font-mono">{customer?.phone || '-'}</span>
            </div>
            {customer?.address && <div className="text-stone-600">Alamat: {customer.address}</div>}
          </div>

          <div className="p-2.5 space-y-0.5 rounded-none">
            <div className="text-xs font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
              Keperluan &amp; Metode Pembayaran
            </div>
            <div className="font-semibold text-stone-900">{getPaymentTypeName(data.paymentType)}</div>
            <div className="text-stone-700">
              Metode: <span className="font-mono font-semibold">{data.paymentMethod}</span>
              {data.referenceProof ? ` (Ref: ${data.referenceProof})` : ''}
            </div>
            <div className="text-stone-600 font-mono">
              Rekening Resmi: {bank?.bankName || 'BANK BCA'} {bank?.accountNumber || '888-091-2345'} a/n{' '}
              {bank?.accountHolder || 'PT AutoMobil'}
            </div>
          </div>
        </div>

        {/* 3. Rincian Transaksi Sesuai Kategori (SALES / WORKSHOP / SPARE_PARTS) */}
        {order && (
          <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none shadow-none">
            <thead>
              <tr className="bg-stone-100 text-stone-900 border-b border-stone-800 font-semibold uppercase">
                <th className="py-1.5 px-2 border-r border-stone-300">No. SPK</th>
                <th className="py-1.5 px-2 border-r border-stone-300">Unit Kendaraan &amp; VIN</th>
                <th className="py-1.5 px-2 border-r border-stone-300 text-right">Total Harga SPK</th>
                <th className="py-1.5 px-2 text-right">Sisa Piutang</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-1.5 px-2 border-r border-stone-300 font-mono font-semibold">
                  {order.orderNumber}
                </td>
                <td className="py-1.5 px-2 border-r border-stone-300">
                  <div className="font-medium text-stone-900">{order.vehicleName}</div>
                  {order.vin && <div className="font-mono text-stone-600">VIN: {order.vin}</div>}
                </td>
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
          <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none shadow-none">
            <thead>
              <tr className="bg-stone-100 text-stone-900 border-b border-stone-800 font-semibold uppercase">
                <th className="py-1.5 px-2 border-r border-stone-300">SPK / Invoice Servis</th>
                <th className="py-1.5 px-2 border-r border-stone-300">Kendaraan</th>
                <th className="py-1.5 px-2 border-r border-stone-300 text-right">Jasa</th>
                <th className="py-1.5 px-2 border-r border-stone-300 text-right">Sparepart</th>
                <th className="py-1.5 px-2 text-right">Total Tagihan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-1.5 px-2 border-r border-stone-300 font-mono">
                  <div className="font-semibold text-stone-900">{workOrder.orderNumber}</div>
                  {workOrder.invoiceNumber && (
                    <div className="text-stone-600">{workOrder.invoiceNumber}</div>
                  )}
                </td>
                <td className="py-1.5 px-2 border-r border-stone-300">
                  <div className="font-medium text-stone-900">{workOrder.vehicleName}</div>
                  <div className="font-mono text-stone-600">{workOrder.plateNumber}</div>
                </td>
                <td className="py-1.5 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                  {formatRupiah(workOrder.laborCost)}
                </td>
                <td className="py-1.5 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                  {formatRupiah(workOrder.partsCost)}
                </td>
                <td className="py-1.5 px-2 text-right font-mono font-semibold tabular-nums">
                  {formatRupiah(workOrder.totalCost)}
                </td>
              </tr>
            </tbody>
          </table>
        )}

        {sparePartSale && (
          <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none shadow-none">
            <thead>
              <tr className="bg-stone-100 text-stone-900 border-b border-stone-800 font-semibold uppercase">
                <th className="py-1.5 px-2 border-r border-stone-300 w-8 text-center">No</th>
                <th className="py-1.5 px-2 border-r border-stone-300 w-24">Kode Part</th>
                <th className="py-1.5 px-2 border-r border-stone-300">Nama Suku Cadang ({sparePartSale.receiptNumber})</th>
                <th className="py-1.5 px-2 border-r border-stone-300 w-20 text-center">Qty</th>
                <th className="py-1.5 px-2 border-r border-stone-300 w-24 text-right">Harga</th>
                <th className="py-1.5 px-2 w-28 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-300">
              {(sparePartSale.items || []).map((it: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-1 px-2 border-r border-stone-300 font-mono text-stone-700">
                    {it.partNumber}
                  </td>
                  <td className="py-1 px-2 border-r border-stone-300 font-medium text-stone-900">
                    {it.name}
                  </td>
                  <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                    {it.quantity} {it.unitOfMeasure}
                  </td>
                  <td className="py-1 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                    {formatRupiah(it.unitPrice)}
                  </td>
                  <td className="py-1 px-2 text-right font-mono font-semibold tabular-nums">
                    {formatRupiah(it.subtotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* 4. Terbilang, Catatan 1 Baris & Ringkasan Nominal */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
          <div className="sm:col-span-7 border border-stone-400 p-2.5 rounded-none shadow-none space-y-1.5">
            <div className="text-xs font-semibold uppercase text-stone-600">Terbilang</div>
            <p className="font-serif italic text-stone-800 select-text">
              &ldquo;{terbilang(data.amount)}&rdquo;
            </p>
            <p className="text-xs font-medium text-stone-700 pt-1 border-t border-stone-200">
              Pembayaran sah jika disertai stempel dan tanda tangan kasir.
            </p>
          </div>

          <div className="sm:col-span-5 border border-stone-800 rounded-none shadow-none">
            <div className="bg-stone-100 px-2.5 py-1.5 flex justify-between items-center border-b border-stone-800">
              <span className="font-semibold text-stone-900 uppercase">TOTAL DIBAYAR</span>
              <span className="font-mono font-semibold text-sm tabular-nums text-stone-900 select-text">
                {formatRupiah(data.amount)}
              </span>
            </div>
            {data.cashReceived !== null && data.cashReceived !== undefined && (
              <div className="p-2.5 space-y-1 font-mono">
                <div className="flex justify-between text-stone-600">
                  <span>Uang Diterima</span>
                  <span className="tabular-nums">{formatRupiah(data.cashReceived)}</span>
                </div>
                <div className="flex justify-between font-semibold text-stone-900">
                  <span>Kembalian</span>
                  <span className="tabular-nums">{formatRupiah(data.changeAmount || 0)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 5. Blok Tanda Tangan & Stempel Kasir */}
        <div className="pt-3 border-t border-stone-400 grid grid-cols-2 gap-6 text-center break-inside-avoid">
          <div className="border border-stone-300 p-2 rounded-none shadow-none space-y-12">
            <div className="font-semibold text-stone-800">Penyetor / Pelanggan</div>
            <div className="border-t border-stone-500 pt-1 text-stone-700">
              {customer?.fullName || 'Pelanggan'}
            </div>
          </div>

          <div className="border border-stone-400 p-2 rounded-none shadow-none space-y-12">
            <div className="font-semibold text-stone-800">Stempel &amp; Tanda Tangan Kasir</div>
            <div className="border-t border-stone-500 pt-1 text-stone-700">
              {verifiedBy?.fullName || 'Kasir Keuangan Dealer'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptPage;
