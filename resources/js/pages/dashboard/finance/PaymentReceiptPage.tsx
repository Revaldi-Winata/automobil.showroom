import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi } from '../../../services/api';
import { terbilang } from '../../../lib/terbilang';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Printer, ArrowLeft, ShieldCheck, Building, FileText, CheckCircle2 } from 'lucide-react';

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
      document.title = `Kwitansi ${data.receiptNumber} - PT AutoMobil`;
    }
  }, [data]);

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
        return type || 'Pembayaran Transaksi Kasir';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 font-sans text-xs text-zinc-500 font-mono">
        Memuat berkas kwitansi resmi PT AutoMobil...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-100 font-sans p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
          <FileText className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-zinc-900">Kwitansi Pembayaran Tidak Ditemukan</h2>
        <p className="text-xs text-zinc-500 mt-1 max-w-md">
          Data kwitansi kasir tidak ditemukan atau pembayaran belum diverifikasi lunas.
        </p>
        <Button asChild variant="outline" className="mt-4 rounded-lg text-xs">
          <Link to="/dashboard/finance/logs">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Kembali ke Log Transaksi Kasir
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 py-6 px-4 font-sans text-zinc-900 print:min-h-0 print:bg-white print:p-0">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-lg text-xs bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50 shadow-xs"
          >
            <Link to="/dashboard/finance/logs">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Log Kasir
            </Link>
          </Button>
          <span className="text-xs text-zinc-500 font-mono">
            {data.receiptNumber}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={handlePrint}
            className="rounded-lg text-xs font-semibold gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white shadow-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / Simpan PDF</span>
          </Button>
        </div>
      </div>

      {/* Official Printable Sheet Container */}
      <div className="max-w-[210mm] mx-auto bg-white border border-zinc-200/90 shadow-lg rounded-2xl p-8 sm:p-10 space-y-6 print:border-none print:shadow-none print:p-0 print:max-w-none print:rounded-none">
        {/* Kop Showroom Dealer */}
        <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-full bg-emerald-600 inline-block" />
              <h1 className="text-xl font-heading font-black tracking-tight text-zinc-900 uppercase">
                PT AutoMobil
              </h1>
            </div>
            <p className="text-xs text-zinc-600 font-medium mt-0.5">
              Integrated Dealership Management System &bull; Showroom, Service & Spare Parts
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Jl. Boulevard Otomotif Raya No. 88, Jakarta Selatan &bull; Hotline: (021) 8899-2345
            </p>
          </div>
          <div className="text-right">
            <span className="px-3 py-1 rounded-md bg-zinc-900 text-white font-mono text-xs font-bold inline-block select-text">
              KWITANSI RESMI
            </span>
            <p className="text-xs font-mono font-bold mt-1.5 text-zinc-900 select-text">
              {data.receiptNumber}
            </p>
            <p className="text-[11px] font-mono text-zinc-500">
              {formatDate(data.paidAt)}
            </p>
          </div>
        </div>

        {/* Rekening Tujuan Kliring Dealer */}
        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-emerald-950">
          <div className="flex items-center gap-2.5">
            <Building className="h-4 w-4 text-emerald-700 shrink-0" />
            <div>
              <span className="text-[10px] font-mono text-emerald-800 uppercase font-bold block">
                Rekening Kliring Resmi Showroom (Verified Bank Account):
              </span>
              <span className="font-mono font-bold text-zinc-900 select-text">
                {bank?.bankName || 'BANK BCA'} {bank?.accountType || 'Giro Bisnis'} - No. {bank?.accountNumber || '888-091-2345'}
              </span>
              <span className="text-xs text-zinc-600 ml-1.5 font-medium">
                a/n {bank?.accountHolder || 'PT AutoMobil'}
              </span>
            </div>
          </div>
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 font-mono text-[10px] font-bold select-text rounded-md px-2 py-0.5">
            {data.status === 'VERIFIED' ? 'DANA TERVERIFIKASI' : data.status}
          </Badge>
        </div>

        {/* Rincian Kwitansi Tabel Utama */}
        <div className="space-y-3.5 text-xs text-zinc-800">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 border-b border-zinc-100">
            <span className="text-zinc-500 font-medium">Telah Diterima Dari:</span>
            <span className="sm:col-span-2 font-bold text-zinc-900 select-text text-sm">
              {customer?.fullName || '-'} {customer?.phone ? `(${customer.phone})` : ''}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 border-b border-zinc-100">
            <span className="text-zinc-500 font-medium">Nominal Pembayaran:</span>
            <div className="sm:col-span-2 space-y-1.5">
              <span className="text-xl font-black font-mono text-emerald-700 select-text block">
                {formatRupiah(data.amount)}
              </span>
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/80 font-serif italic text-zinc-700 text-xs leading-relaxed select-text">
                &ldquo;{terbilang(data.amount)}&rdquo;
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 border-b border-zinc-100">
            <span className="text-zinc-500 font-medium">Untuk Keperluan:</span>
            <div className="sm:col-span-2 space-y-2">
              <span className="font-bold text-zinc-900 text-sm block">
                {getPaymentTypeName(data.paymentType)}
              </span>
              <div className="p-3.5 rounded-xl bg-zinc-50/80 border border-zinc-200/80 font-mono text-xs space-y-1.5">
                {order ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Nomor SPK:</span>
                      <span className="font-bold text-zinc-900 select-text">{order.orderNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Unit Kendaraan:</span>
                      <span className="font-medium text-zinc-800 select-text">{order.vehicleName}</span>
                    </div>
                    {order.vin && (
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Nomor Rangka (VIN):</span>
                        <span className="text-zinc-800 select-text">{order.vin}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1.5 border-t border-zinc-200">
                      <span className="text-zinc-500">Total Harga SPK:</span>
                      <span className="font-bold text-zinc-900 select-text">{formatRupiah(order.totalOrderPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Sisa Piutang Berjalan:</span>
                      <span className="font-bold text-amber-700 select-text">
                        {formatRupiah(order.outstandingBalance)}
                      </span>
                    </div>
                  </>
                ) : workOrder ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Nomor Perintah Kerja (SPK Servis):</span>
                      <span className="font-bold text-zinc-900 select-text">{workOrder.orderNumber}</span>
                    </div>
                    {workOrder.invoiceNumber && (
                      <div className="flex justify-between">
                        <span className="text-zinc-500">Nomor Invoice:</span>
                        <span className="font-medium text-zinc-800 select-text">{workOrder.invoiceNumber}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Keluhan Pelanggan:</span>
                      <span className="text-zinc-800">{workOrder.customerComplaint || '-'}</span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-zinc-200">
                      <span className="text-zinc-500">Total Tagihan Jasa & Part:</span>
                      <span className="font-bold text-zinc-900 select-text">{formatRupiah(workOrder.totalCost)}</span>
                    </div>
                  </>
                ) : sparePartSale ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Nomor Nota Kasir Sparepart:</span>
                      <span className="font-bold text-zinc-900 select-text">{sparePartSale.receiptNumber}</span>
                    </div>
                    <div className="space-y-1 pt-1">
                      {(sparePartSale.items || []).map((it: any, idx: number) => (
                        <div key={idx} className="flex justify-between text-[11px] text-zinc-600">
                          <span>{it.name} ({it.quantity} {it.unitOfMeasure})</span>
                          <span className="font-mono">{formatRupiah(it.subtotal)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-zinc-200">
                      <span className="text-zinc-500">Total Pembelian Suku Cadang:</span>
                      <span className="font-bold text-zinc-900 select-text">{formatRupiah(sparePartSale.totalAmount)}</span>
                    </div>
                  </>
                ) : (
                  <span className="text-zinc-400">-</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 border-b border-zinc-100">
            <span className="text-zinc-500 font-medium">Metode Pembayaran:</span>
            <span className="sm:col-span-2 font-mono text-xs">
              <strong className="text-zinc-900">{data.paymentMethod}</strong>
              {data.referenceProof ? ` (Ref: ${data.referenceProof})` : ''}
            </span>
          </div>
        </div>

        {/* Tanda Tangan & Stempel Kasir Resmi */}
        <div className="pt-6 flex justify-between items-end border-t border-zinc-200">
          <div className="space-y-1">
            <p className="text-[11px] text-zinc-500 font-mono">
              * Dokumen ini sah dan diakui sebagai bukti transaksi resmi AutoMobil IMS.
            </p>
            <p className="text-[11px] text-zinc-500 font-mono">
              Dicetak secara digital oleh sistem akuntansi kasir dealer resmi.
            </p>
          </div>

          <div className="text-center w-56 space-y-1">
            <p className="text-[11px] text-zinc-500 font-mono">
              Jakarta, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p className="text-xs font-semibold text-zinc-800 uppercase font-heading">
              Kasir Keuangan Dealer
            </p>
            <div className="h-16 flex items-center justify-center my-1 relative">
              <div className="border-2 border-emerald-600/40 bg-emerald-50 text-emerald-800 rounded-full px-4 py-1.5 text-[11px] font-mono font-bold rotate-[-5deg] tracking-wider uppercase flex items-center gap-1.5 shadow-xs select-text">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>LUNAS &bull; VERIFIED</span>
              </div>
            </div>
            <p className="text-xs font-mono font-bold text-zinc-900 underline select-text">
              {verifiedBy?.fullName || 'Staf Kasir Finansial'}
            </p>
            <p className="text-[10px] text-zinc-500 font-mono">
              ID: {verifiedBy?.id ? `USR-${verifiedBy.id}` : 'FIN-CASHIER'} &bull; Cashier Officer
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptPage;
