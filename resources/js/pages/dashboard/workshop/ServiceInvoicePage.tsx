import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileCheck, Loader2, Printer } from 'lucide-react';
import { workshopApi } from '../../../services/api';
import { InvoicePrintData } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';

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

  const formatCurrency = (val: number | null | undefined) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 bg-stone-100 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
        <span>Memuat dokumen Invoice Servis AutoMobil...</span>
      </div>
    );
  }

  if (isError || !invoice) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-100 p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center">
          <FileCheck className="w-6 h-6" strokeWidth={1.75} />
        </div>
        <h2 className="text-base font-semibold text-foreground">Dokumen Invoice Tidak Ditemukan</h2>
        <p className="text-xs text-muted-foreground max-w-md">
          Data SPK servis tidak ditemukan atau Anda tidak memiliki akses ke berkas ini.
        </p>
        <Button asChild variant="outline">
          <Link to="/dashboard/workshop/orders">
            <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Kembali ke Operasional Bengkel
          </Link>
        </Button>
      </div>
    );
  }

  const stage = invoice.printStage || (invoice.isPaid ? 'PAID' : 'UNPAID_INVOICE');
  const isPaid = stage === 'PAID';
  const isEstimation = stage === 'ESTIMATION';
  const headerTitle = isEstimation ? 'ESTIMASI SERVIS BENGKEL' : 'INVOICE SERVIS BENGKEL';

  return (
    <div className="min-h-screen bg-stone-100 py-6 px-4 text-stone-900 print:min-h-0 print:bg-white print:p-0">
      {/* Toolbar Pratinjau (Disembunyikan saat Print / PDF) */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link to="/dashboard/workshop/orders">
            <ArrowLeft className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
            Kembali ke Bengkel
          </Link>
        </Button>

        <Button type="button" size="sm" onClick={handlePrint}>
          <Printer className="w-4 h-4 mr-1.5" strokeWidth={1.75} />
          {isEstimation ? 'Cetak Estimasi' : 'Cetak Invoice'}
        </Button>
      </div>

      {/* Lembar Kertas Invoice Lancip A4 */}
      <div
        id="workshop-invoice-sheet"
        className="max-w-[210mm] mx-auto bg-white border border-stone-400 rounded-none shadow-none p-4 print:max-w-none print:w-full print:border-none print:shadow-none print:p-0 space-y-3 text-xs"
      >
        {/* 1. Kop & Identitas Invoice */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b-2 border-stone-900 pb-3 rounded-none shadow-none">
          <div>
            <div className="text-base font-semibold tracking-tight text-stone-900 uppercase">
              {invoice.dealership.name}
            </div>
            <div className="text-xs font-medium text-stone-700 uppercase">
              {invoice.dealership.division}
            </div>
            <div className="text-xs text-stone-600">{invoice.dealership.address}</div>
            <div className="text-xs text-stone-600 font-mono">
              Telp: {invoice.dealership.phone} &bull; {invoice.dealership.officialWebsite}
            </div>
          </div>

          <div className="sm:text-right w-full sm:w-auto space-y-1">
            <div className="inline-block border border-stone-900 px-2.5 py-0.5 text-xs font-semibold uppercase rounded-none shadow-none">
              {headerTitle}
            </div>
            <div className="font-mono text-xs space-y-0.5">
              <div>
                <span className="text-stone-500">NO. DOKUMEN: </span>
                <span className="font-semibold text-stone-900">{invoice.invoiceNumber}</span>
              </div>
              <div>
                <span className="text-stone-500">NO. SPK: </span>
                <span className="font-semibold text-stone-900">
                  {invoice.orderNumber} ({invoice.queueNumber || '-'})
                </span>
              </div>
              <div>
                <span className="text-stone-500">TANGGAL: </span>
                <span className="text-stone-800">{formatDate(invoice.transactionDate)}</span>
              </div>
              {isPaid && (
                <div className="print:hidden pt-0.5">
                  <span className="inline-block border border-emerald-700 bg-emerald-50 text-emerald-800 px-2 py-0.5 text-xs font-semibold uppercase rounded-none">
                    LUNAS
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Data Pelanggan & Kendaraan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 border border-stone-400 rounded-none shadow-none">
          <div className="p-2.5 space-y-0.5 sm:border-r border-b sm:border-b-0 border-stone-400 rounded-none">
            <div className="text-xs font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
              Pelanggan
            </div>
            <div className="font-semibold text-stone-900">{invoice.customer.fullName}</div>
            <div className="text-stone-700">
              Telp / WA: <span className="font-mono">{invoice.customer.phone}</span>
            </div>
            <div className="text-stone-600">Alamat: {invoice.customer.address || '-'}</div>
          </div>

          <div className="p-2.5 space-y-0.5 rounded-none">
            <div className="text-xs font-semibold uppercase text-stone-600 border-b border-stone-200 pb-0.5 mb-1">
              Kendaraan &amp; Mekanik
            </div>
            <div className="font-semibold text-stone-900">{invoice.vehicle.name}</div>
            <div className="flex flex-wrap gap-x-3 text-stone-700">
              <span>
                No. Polisi: <span className="font-mono font-semibold">{invoice.vehicle.plateNumber}</span>
              </span>
              <span>
                Odometer:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {Number(invoice.vehicle.mileage || 0).toLocaleString('id-ID')} KM
                </span>
              </span>
            </div>
            <div className="text-stone-700">
              Mekanik: <span className="font-semibold">{invoice.mechanic.name}</span> ({invoice.mechanic.code})
            </div>
          </div>
        </div>

        {/* 3. Tabel Rincian Jasa & Suku Cadang */}
        <table className="w-full text-left border-collapse border border-stone-800 text-xs rounded-none shadow-none">
          <thead>
            <tr className="bg-stone-100 text-stone-900 border-b border-stone-800 font-semibold uppercase">
              <th className="py-1.5 px-2 border-r border-stone-300 w-8 text-center">No</th>
              <th className="py-1.5 px-2 border-r border-stone-300 w-24">Kode</th>
              <th className="py-1.5 px-2 border-r border-stone-300">Uraian Jasa / Suku Cadang</th>
              <th className="py-1.5 px-2 border-r border-stone-300 w-20 text-center">Qty</th>
              <th className="py-1.5 px-2 border-r border-stone-300 w-24 text-right">Harga</th>
              <th className="py-1.5 px-2 w-28 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-300">
            {invoice.services.map((svc, idx) => (
              <tr key={`svc-${idx}`}>
                <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                  {idx + 1}
                </td>
                <td className="py-1 px-2 border-r border-stone-300 font-mono text-stone-600">JASA-SRV</td>
                <td className="py-1 px-2 border-r border-stone-300 font-medium text-stone-900">{svc.name}</td>
                <td className="py-1 px-2 border-r border-stone-300 text-center font-mono">1 Paket</td>
                <td className="py-1 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                  {formatCurrency(svc.cost)}
                </td>
                <td className="py-1 px-2 text-right font-mono font-semibold tabular-nums">
                  {formatCurrency(svc.cost)}
                </td>
              </tr>
            ))}

            {invoice.parts.map((part, idx) => (
              <tr key={`part-${idx}`}>
                <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                  {invoice.services.length + idx + 1}
                </td>
                <td className="py-1 px-2 border-r border-stone-300 font-mono text-stone-700">
                  {part.partNumber}
                </td>
                <td className="py-1 px-2 border-r border-stone-300 font-medium text-stone-900">{part.name}</td>
                <td className="py-1 px-2 border-r border-stone-300 text-center font-mono tabular-nums">
                  {part.quantity} {part.unitOfMeasure}
                </td>
                <td className="py-1 px-2 border-r border-stone-300 text-right font-mono tabular-nums">
                  {formatCurrency(part.unitPrice)}
                </td>
                <td className="py-1 px-2 text-right font-mono font-semibold tabular-nums">
                  {formatCurrency(part.subtotal)}
                </td>
              </tr>
            ))}

            {invoice.parts.length === 0 && (
              <tr>
                <td colSpan={6} className="py-1.5 px-2 text-center text-stone-500 italic">
                  Tidak ada penggantian suku cadang.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* 4. Catatan 1 Baris & Ringkasan Biaya */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
          <div className="sm:col-span-7 border border-stone-400 p-2.5 rounded-none shadow-none">
            <p className="text-xs font-medium text-stone-800">
              Pembayaran sah jika disertai stempel dan tanda tangan kasir.
            </p>
          </div>

          <div className="sm:col-span-5 border border-stone-800 rounded-none shadow-none">
            <div className="p-2.5 space-y-1">
              <div className="flex justify-between">
                <span className="text-stone-600">Biaya Jasa</span>
                <span className="font-mono tabular-nums">{formatCurrency(invoice.financial.laborCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-600">Biaya Suku Cadang</span>
                <span className="font-mono tabular-nums">{formatCurrency(invoice.financial.partsCost)}</span>
              </div>
              {invoice.financial.warrantyDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Diskon Garansi</span>
                  <span className="font-mono tabular-nums">
                    - {formatCurrency(invoice.financial.warrantyDiscount)}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-stone-100 border-t border-stone-800 px-2.5 py-1.5 flex justify-between items-center">
              <span className="font-semibold text-stone-900 uppercase">
                {isEstimation ? 'ESTIMASI TOTAL' : 'TOTAL TAGIHAN'}
              </span>
              <span className="font-mono font-semibold text-sm tabular-nums text-stone-900">
                {formatCurrency(invoice.financial.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Blok Tanda Tangan & Stempel Kasir */}
        <div className="pt-3 border-t border-stone-400 grid grid-cols-3 gap-4 text-center break-inside-avoid">
          <div className="border border-stone-300 p-2 rounded-none shadow-none space-y-12">
            <div className="font-semibold text-stone-800">Pelanggan</div>
            <div className="border-t border-stone-500 pt-1 text-stone-700">{invoice.customer.fullName}</div>
          </div>

          <div className="border border-stone-300 p-2 rounded-none shadow-none space-y-12">
            <div className="font-semibold text-stone-800">Service Advisor (SA)</div>
            <div className="border-t border-stone-500 pt-1 text-stone-700">Bengkel AutoMobil</div>
          </div>

          <div className="border border-stone-400 p-2 rounded-none shadow-none space-y-12">
            <div className="font-semibold text-stone-800">Stempel &amp; Tanda Tangan Kasir</div>
            <div className="border-t border-stone-500 pt-1 text-stone-700">
              {invoice.verifiedBy?.fullName || 'Kasir Workshop'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceInvoicePage;
