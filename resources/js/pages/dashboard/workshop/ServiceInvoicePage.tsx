import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workshopApi } from '../../../services/api';
import { InvoicePrintData } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Printer, ArrowLeft, FileCheck } from 'lucide-react';

export const ServiceInvoicePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const workOrderId = Number(id);

  const { data: invoiceRes, isLoading, isError } = useQuery({
    queryKey: ['workshop-invoice', workOrderId],
    queryFn: () => workshopApi.getInvoice(workOrderId),
    enabled: !isNaN(workOrderId),
  });

  const invoice: InvoicePrintData | undefined = invoiceRes?.data;

  useEffect(() => {
    if (invoice?.invoiceNumber) {
      document.title = `${invoice.invoiceNumber} - AutoMobil Service`;
    }
  }, [invoice]);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number | null | undefined) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('id-ID', {
        dateStyle: 'long',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 font-sans text-xs text-zinc-500">
        Memuat dokumen Invoice Servis AutoMobil...
      </div>
    );
  }

  if (isError || !invoice) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-100 font-sans p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
          <FileCheck className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-zinc-900">Dokumen Invoice / Estimasi Tidak Ditemukan</h2>
        <p className="text-xs text-zinc-500 mt-1 max-w-md">
          Data SPK servis tidak ditemukan atau Anda tidak memiliki akses ke berkas ini.
        </p>
        <Button asChild variant="outline" className="mt-4 rounded-lg text-xs">
          <Link to="/dashboard/workshop/orders">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Kembali ke Operasional Bengkel
          </Link>
        </Button>
      </div>
    );
  }

  const stage = invoice.printStage || (invoice.isPaid ? 'PAID' : 'UNPAID_INVOICE');
  const isPaid = stage === 'PAID';
  const isEstimation = stage === 'ESTIMATION';

  const statusLabel = isPaid
    ? 'LUNAS'
    : isEstimation
      ? 'ESTIMASI (BELUM KONFIRMASI)'
      : 'MENUNGGU PEMBAYARAN KASIR';

  const headerTitle = isEstimation ? 'ESTIMASI BIAYA & INVOICE SERVIS' : 'INVOICE SERVIS BENGKEL';

  return (
    <div className="min-h-screen bg-zinc-200/80 py-6 px-4 font-sans text-zinc-900 print:min-h-0 print:bg-white print:p-0">
      {/* Toolbar Pratinjau (Disembunyikan saat Print / PDF) */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="rounded-lg text-xs bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50"
        >
          <Link to="/dashboard/workshop/orders">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Kembali ke Bengkel
          </Link>
        </Button>

        <Button
          onClick={handlePrint}
          size="sm"
          className="rounded-lg text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white shadow-sm"
        >
          <Printer className="w-4 h-4 mr-1.5" />
          {isEstimation ? 'Cetak Estimasi / Invoice' : 'Cetak Invoice / Simpan PDF'}
        </Button>
      </div>

      {/* Lembar Kertas Invoice Standar A4 */}
      <div
        id="workshop-invoice-sheet"
        className="max-w-[210mm] min-h-[260mm] mx-auto bg-white border border-zinc-300 shadow-lg px-6 py-5 sm:px-8 sm:py-6 print:max-w-none print:min-h-0 print:w-full print:border-none print:shadow-none print:p-0 flex flex-col justify-between text-[11px]"
      >
        <div className="space-y-3.5">
          {/* 1. Kop Surat & Identitas Invoice */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b-2 border-zinc-900 pb-3">
            <div>
              <div className="text-lg font-black tracking-tight text-zinc-950 uppercase leading-tight">
                {invoice.dealership.name}
              </div>
              <div className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">
                {invoice.dealership.division}
              </div>
              <div className="text-[10px] text-zinc-600 mt-0.5">
                {invoice.dealership.address}
              </div>
              <div className="text-[10px] text-zinc-600 font-mono">
                Telp: {invoice.dealership.phone} • {invoice.dealership.officialWebsite}
              </div>
            </div>

            <div className="sm:text-right w-full sm:w-auto">
              <div className="inline-block border-2 border-zinc-900 px-2.5 py-0.5 text-[11px] font-black tracking-wider uppercase text-zinc-950">
                {headerTitle}
              </div>
              <div className="mt-1.5 space-y-0.5 text-[10px] font-mono leading-snug">
                <div>
                  <span className="text-zinc-500">NO. DOKUMEN: </span>
                  <strong className="text-zinc-950 text-[11px]">{invoice.invoiceNumber}</strong>
                </div>
                <div>
                  <span className="text-zinc-500">NO. SPK / ANTREAN: </span>
                  <strong className="text-zinc-900">
                    {invoice.orderNumber} ({invoice.queueNumber || '-'})
                  </strong>
                </div>
                <div>
                  <span className="text-zinc-500">TANGGAL: </span>
                  <span className="text-zinc-800">{formatDate(invoice.transactionDate)}</span>
                </div>
                <div className="pt-0.5">
                  <span className="inline-block border border-zinc-800 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-zinc-950">
                    STATUS: {statusLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Informasi Pelanggan & Kendaraan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 border border-zinc-300 text-[10.5px] leading-snug">
            <div className="p-2.5 space-y-0.5 sm:border-r border-b sm:border-b-0 border-zinc-300">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-200 pb-0.5 mb-1">
                Ditagihkan Kepada (Pelanggan)
              </div>
              <div className="font-bold text-xs text-zinc-950">{invoice.customer.fullName}</div>
              <div className="text-zinc-700">
                Telp / WA: <span className="font-mono font-medium text-zinc-900">{invoice.customer.phone}</span>
              </div>
              <div className="text-zinc-600">Alamat: {invoice.customer.address || '-'}</div>
              {invoice.isAftersalesWarranty && (
                <div className="pt-0.5 text-[10px] font-bold text-zinc-900 uppercase">
                  * Klaim Garansi Showroom 1 Tahun (Subsidi Jasa)
                </div>
              )}
            </div>

            <div className="p-2.5 space-y-0.5">
              <div className="text-[9.5px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-200 pb-0.5 mb-1">
                Data Kendaraan & Pengerjaan
              </div>
              <div className="font-bold text-xs text-zinc-950">{invoice.vehicle.name}</div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-zinc-700">
                <span>
                  No. Polisi: <strong className="font-mono text-zinc-950">{invoice.vehicle.plateNumber}</strong>
                </span>
                <span>
                  Odometer: <strong className="font-mono text-zinc-950">{Number(invoice.vehicle.mileage || 0).toLocaleString('id-ID')} KM</strong>
                </span>
              </div>
              <div className="text-zinc-700">
                Mekanik: <strong className="text-zinc-900">{invoice.mechanic.name}</strong>{' '}
                <span className="font-mono text-[9.5px] text-zinc-500">({invoice.mechanic.code})</span>
              </div>
              {invoice.paymentMethod && invoice.paymentMethod !== 'BELUM DIBAYAR' && (
                <div className="text-zinc-700">
                  Metode Bayar: <strong className="font-mono text-zinc-950">{invoice.paymentMethod}</strong>
                </div>
              )}
            </div>
          </div>

          {/* 3. Keluhan & Hasil Pengecekan */}
          {(invoice.complaint || invoice.diagnosticResult || invoice.actionsTaken) && (
            <div className="border border-zinc-300 px-2.5 py-2 text-[10.5px] leading-snug space-y-0.5">
              {invoice.complaint && (
                <div>
                  <span className="font-bold text-zinc-800">Keluhan: </span>
                  <span className="text-zinc-700">{invoice.complaint}</span>
                </div>
              )}
              {invoice.diagnosticResult && (
                <div>
                  <span className="font-bold text-zinc-800">Hasil Pemeriksaan Mekanik: </span>
                  <span className="text-zinc-700">{invoice.diagnosticResult}</span>
                </div>
              )}
              {invoice.actionsTaken && (
                <div>
                  <span className="font-bold text-zinc-800">Tindakan Servis: </span>
                  <span className="text-zinc-700">{invoice.actionsTaken}</span>
                </div>
              )}
            </div>
          )}

          {/* 4. Tabel Rincian Invoice Jasa & Suku Cadang */}
          <div>
            <table className="w-full text-left border-collapse border border-zinc-800 text-[10.5px]">
              <thead>
                <tr className="bg-zinc-100 text-zinc-950 border-b border-zinc-800 font-bold uppercase text-[9.5px] tracking-wider">
                  <th className="py-1.5 px-2 border-r border-zinc-300 w-8 text-center">No</th>
                  <th className="py-1.5 px-2 border-r border-zinc-300 w-24">Kode Part</th>
                  <th className="py-1.5 px-2 border-r border-zinc-300">Uraian Jasa / Suku Cadang</th>
                  <th className="py-1.5 px-2 border-r border-zinc-300 w-20 text-center">Qty</th>
                  <th className="py-1.5 px-2 border-r border-zinc-300 w-24 text-right">Harga Satuan</th>
                  <th className="py-1.5 px-2 w-28 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-300">
                {invoice.services.map((svc, idx) => (
                  <tr key={`svc-${idx}`}>
                    <td className="py-1 px-2 border-r border-zinc-300 text-center font-mono">{idx + 1}</td>
                    <td className="py-1 px-2 border-r border-zinc-300 font-mono text-[10px] text-zinc-600">
                      JASA-SRV
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 font-medium text-zinc-950">
                      {svc.name}
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 text-center font-mono">1 Paket</td>
                    <td className="py-1 px-2 border-r border-zinc-300 text-right font-mono">
                      {formatCurrency(svc.cost)}
                    </td>
                    <td className="py-1 px-2 text-right font-mono font-semibold text-zinc-950">
                      {formatCurrency(svc.cost)}
                    </td>
                  </tr>
                ))}

                {invoice.parts.map((part, idx) => (
                  <tr key={`part-${idx}`}>
                    <td className="py-1 px-2 border-r border-zinc-300 text-center font-mono">
                      {invoice.services.length + idx + 1}
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 font-mono text-[10px] text-zinc-700">
                      {part.partNumber}
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 font-medium text-zinc-950">
                      {part.name}
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 text-center font-mono">
                      {part.quantity} {part.unitOfMeasure}
                    </td>
                    <td className="py-1 px-2 border-r border-zinc-300 text-right font-mono">
                      {formatCurrency(part.unitPrice)}
                    </td>
                    <td className="py-1 px-2 text-right font-mono font-semibold text-zinc-950">
                      {formatCurrency(part.subtotal)}
                    </td>
                  </tr>
                ))}

                {invoice.parts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-1.5 px-2 text-center text-zinc-500 italic">
                      Tidak ada penggantian suku cadang (hanya biaya jasa servis).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* 5. Catatan & Ringkasan Total Tagihan */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
            <div className="sm:col-span-7 text-[10px] text-zinc-600 space-y-0.5 border border-zinc-300 p-2.5 leading-snug">
              <div className="font-bold text-zinc-900 uppercase text-[9.5px] tracking-wider">
                Keterangan & Instruksi Pembayaran
              </div>
              {isEstimation ? (
                <>
                  <p>1. Berkas ini adalah estimasi biaya awal sebelum konfirmasi pengerjaan. Item yang dibatalkan saat negosiasi dapat dicoret langsung pada lembar ini.</p>
                  <p>2. Simpan lembar ini untuk dicocokkan kembali di loket Kasir setelah servis selesai.</p>
                </>
              ) : (
                <>
                  <p>1. Pembayaran dilakukan di loket Kasir dengan membawa lembar Invoice ini.</p>
                  <p>2. Pembayaran transfer hanya melalui Rekening Resmi BCA 888-091-2345 a/n PT AutoMobil.</p>
                  <p>3. Garansi pemasangan suku cadang berlaku 30 hari sejak tanggal transaksi.</p>
                </>
              )}
            </div>

            <div className="sm:col-span-5 border border-zinc-800 text-[10.5px]">
              <div className="p-2.5 space-y-1">
                <div className="flex justify-between">
                  <span className="text-zinc-600">Biaya Jasa</span>
                  <span className="font-mono font-medium">{formatCurrency(invoice.financial.laborCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600">Total Suku Cadang</span>
                  <span className="font-mono font-medium">{formatCurrency(invoice.financial.partsCost)}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-200 pt-1">
                  <span className="text-zinc-600">Subtotal</span>
                  <span className="font-mono font-semibold">{formatCurrency(invoice.financial.grossTotal)}</span>
                </div>

                {invoice.financial.warrantyDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-zinc-900">
                    <span>Subsidi Jasa Garansi</span>
                    <span className="font-mono">- {formatCurrency(invoice.financial.warrantyDiscount)}</span>
                  </div>
                )}
              </div>

              <div className="bg-zinc-100 border-t border-zinc-800 px-2.5 py-1.5 flex justify-between items-center">
                <span className="font-black text-zinc-950 uppercase text-[10.5px]">
                  {isEstimation ? 'ESTIMASI TOTAL' : 'TOTAL TAGIHAN'}
                </span>
                <span className="font-mono font-black text-sm text-zinc-950">
                  {formatCurrency(invoice.financial.grandTotal)}
                </span>
              </div>

              {invoice.financial.cashReceived !== null && invoice.financial.cashReceived !== undefined && (
                <div className="border-t border-zinc-300 px-2.5 py-1.5 space-y-0.5 text-[10px] font-mono">
                  <div className="flex justify-between text-zinc-600">
                    <span>Uang Diterima:</span>
                    <span>{formatCurrency(invoice.financial.cashReceived)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-zinc-950">
                    <span>Kembalian:</span>
                    <span>{formatCurrency(invoice.financial.changeAmount)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 6. Kolom Pengesahan / Tanda Tangan */}
        <div className="pt-4 mt-4 border-t border-zinc-300 grid grid-cols-3 gap-5 text-center text-[10.5px] break-inside-avoid">
          <div className="space-y-11">
            <div className="font-semibold text-zinc-800">Pelanggan / Pemilik</div>
            <div className="border-t border-zinc-500 pt-1 text-zinc-700 font-medium">
              {invoice.customer.fullName}
            </div>
          </div>

          <div className="space-y-11">
            <div className="font-semibold text-zinc-800">Service Advisor (SA)</div>
            <div className="border-t border-zinc-500 pt-1 text-zinc-700 font-medium">
              Bengkel AutoMobil
            </div>
          </div>

          <div className="space-y-11">
            <div className="font-semibold text-zinc-800">Kasir</div>
            <div>
              <div className="border-t border-zinc-500 pt-1 text-zinc-700 font-medium">
                {invoice.verifiedBy?.fullName || 'Kasir'}
              </div>
              <div className="text-[9.5px] italic text-zinc-600 mt-0.5">
                *Harus ditanda tangan dan stempel
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceInvoicePage;
