import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { SalesOrderItem } from '../../types/sales';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Printer, Download, X } from 'lucide-react';

interface PrintSalesOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: SalesOrderItem | null;
}

export const PrintSalesOrderModal: React.FC<PrintSalesOrderModalProps> = ({
  open,
  onOpenChange,
  order,
}) => {
  const { language } = useLanguage();

  if (!order) return null;

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleDateString(
        language === 'id' ? 'id-ID' : 'en-US',
        { dateStyle: 'long' }
      );
    } catch {
      return isoString;
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-white text-zinc-900 border-zinc-200 rounded-[24px] shadow-2xl p-8 max-h-[95vh] overflow-y-auto print:p-0 print:m-0 print:border-none print:shadow-none print:max-w-full">
        <DialogHeader className="print:hidden pb-4 border-b">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg font-bold text-zinc-900">
                Pratinjau Cetak Berkas SPK Resmi
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-500">
                Format standar perdata Surat Pesanan Kendaraan AutoMobil IMS
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={handlePrint}
                className="bg-zinc-900 text-white hover:bg-zinc-800 rounded-[12px] text-xs font-semibold"
              >
                <Printer className="h-4 w-4 mr-1.5" />
                Cetak Dokumen
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* ================= AREA CETAK DOKUMEN RESMI SPK ================= */}
        <div id="spk-printable-area" className="p-4 print:p-6 space-y-6 text-xs text-zinc-800 font-sans">
          {/* 1. KOP SURAT DEALERSHIP */}
          <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-4">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-zinc-900 uppercase">
                AutoMobil Dealer IMS
              </h1>
              <p className="text-[11px] text-zinc-600 font-medium">
                PT AutoMobil Pratama Indonesia • Authorized Integrated Automotive Dealership
              </p>
              <p className="text-[10px] text-zinc-500">
                Jl. Sudirman Boulevard No. 88, Menara AutoMobil, Lantai Ground, Jakarta Pusat 10220
              </p>
              <p className="text-[10px] text-zinc-500 font-mono">
                Telp: (021) 555-8899 • WhatsApp: 0812-9900-8800 • Email: spk-center@automobil.co.id
              </p>
            </div>
            <div className="text-right">
              <div className="inline-block border-2 border-zinc-900 px-3 py-1 font-mono font-black text-sm uppercase tracking-wider">
                SURAT PESANAN KENDARAAN (SPK)
              </div>
              <p className="font-mono font-bold text-xs mt-1 text-zinc-900">
                NO: {order.orderNumber}
              </p>
              <p className="text-[10px] text-zinc-500 font-mono">
                TGL: {formatDate(order.orderDate || order.createdAt)}
              </p>
            </div>
          </div>

          {/* 2. DATA PEMESAN & DATA KENDARAAN */}
          <div className="grid grid-cols-2 gap-4">
            {/* Kolom Kiri: Identitas Konsumen */}
            <div className="border border-zinc-300 rounded-[8px] p-3 space-y-1.5">
              <h3 className="font-bold text-[11px] uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1">
                I. Data Identitas Pemesan
              </h3>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Nama Lengkap:</span>
                <span className="col-span-2 font-bold text-zinc-900">{order.customer?.fullName}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">No. KTP / NIK:</span>
                <span className="col-span-2 font-mono text-zinc-900">{order.customer?.identityNumber || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">No. HP / WA:</span>
                <span className="col-span-2 font-mono text-zinc-900">{order.customer?.phone}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Email:</span>
                <span className="col-span-2 text-zinc-900">{order.customer?.email || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Alamat Domisili:</span>
                <span className="col-span-2 text-zinc-900">{order.customer?.address || order.customer?.city || '-'}</span>
              </div>
            </div>

            {/* Kolom Kanan: Identitas Unit Kendaraan */}
            <div className="border border-zinc-300 rounded-[8px] p-3 space-y-1.5">
              <h3 className="font-bold text-[11px] uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1">
                II. Data Spesifikasi Kendaraan
              </h3>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Merek & Model:</span>
                <span className="col-span-2 font-bold text-zinc-900">
                  {order.vehicle?.brand} {order.vehicle?.model}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Varian / Tipe:</span>
                <span className="col-span-2 font-medium text-zinc-900">{order.vehicle?.variant || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Tahun Pembuatan:</span>
                <span className="col-span-2 font-mono text-zinc-900">{order.vehicle?.manufactureYear || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">Warna Fisik:</span>
                <span className="col-span-2 text-zinc-900">{order.vehicle?.color || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">No. Rangka / VIN:</span>
                <span className="col-span-2 font-mono font-bold text-zinc-900">{order.vehicle?.vin || 'VIN-TERJAMIN-RESMI'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <span className="text-zinc-500">No. Mesin:</span>
                <span className="col-span-2 font-mono text-zinc-900">{order.vehicle?.engineNumber || 'ENG-TERINSPEKSI'}</span>
              </div>
            </div>
          </div>

          {/* 3. RINCIAN HARGA & STRUKTUR FINANSIAL */}
          <div className="border border-zinc-300 rounded-[8px] p-3 space-y-2">
            <h3 className="font-bold text-[11px] uppercase tracking-wider text-zinc-900 border-b border-zinc-200 pb-1">
              III. Perhitungan Harga & Rekonsiliasi Finansial
            </h3>
            <table className="w-full text-left font-mono">
              <tbody>
                <tr className="border-b border-zinc-100">
                  <td className="py-1 text-zinc-600 font-sans">1. Harga Dasar Kendaraan On The Road (OTR)</td>
                  <td className="py-1 text-right font-bold">{formatCurrency(order.vehiclePrice)}</td>
                </tr>
                {Number(order.discountApplied) > 0 && (
                  <tr className="border-b border-zinc-100 text-amber-700">
                    <td className="py-1 font-sans">2. Potongan Diskon Khusus Dealer</td>
                    <td className="py-1 text-right font-bold">- {formatCurrency(order.discountApplied)}</td>
                  </tr>
                )}
                {Number(order.tradeInAllowance) > 0 && (
                  <tr className="border-b border-zinc-100 text-emerald-700">
                    <td className="py-1 font-sans">3. Subsidi Penaksiran Mobil Lama (Trade-In Allowance)</td>
                    <td className="py-1 text-right font-bold">- {formatCurrency(order.tradeInAllowance)}</td>
                  </tr>
                )}
                {Number(order.bookingFeeCredit) > 0 && (
                  <tr className="border-b border-zinc-100 text-blue-700">
                    <td className="py-1 font-sans">4. Kredit Uang Tanda Jadi (Booking Fee Terverifikasi)</td>
                    <td className="py-1 text-right font-bold">- {formatCurrency(order.bookingFeeCredit)}</td>
                  </tr>
                )}
                {Number(order.additionalCosts) > 0 && (
                  <tr className="border-b border-zinc-100">
                    <td className="py-1 text-zinc-600 font-sans">5. Biaya Tambahan (Aksesoris / Administrasi Silang)</td>
                    <td className="py-1 text-right font-bold">+ {formatCurrency(order.additionalCosts)}</td>
                  </tr>
                )}
                <tr className="border-t-2 border-zinc-800 text-sm">
                  <td className="py-1.5 font-bold font-sans text-zinc-900">TOTAL NILAI TRANSAKSI SPK (OTR Netto)</td>
                  <td className="py-1.5 text-right font-black text-zinc-900">{formatCurrency(order.totalOrderPrice)}</td>
                </tr>
                <tr className="border-b border-dashed border-zinc-300">
                  <td className="py-1 font-sans text-zinc-600">Total Dana Diterima Dealer Saat Ini</td>
                  <td className="py-1 text-right text-emerald-700 font-bold">{formatCurrency(order.totalPaidAmount)}</td>
                </tr>
                <tr className="bg-zinc-100 font-bold">
                  <td className="py-1.5 px-2 font-sans text-zinc-900">SISA TAGIHAN PELUNASAN / PO LEASING (OUTSTANDING)</td>
                  <td className="py-1.5 px-2 text-right text-zinc-900 text-sm">{formatCurrency(order.outstandingBalance || 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4. SYARAT & KETENTUAN HUKUM SPK */}
          <div className="border border-zinc-300 rounded-[8px] p-3 text-[10px] text-zinc-600 space-y-1">
            <h4 className="font-bold uppercase tracking-wider text-zinc-900 text-[10px]">
              IV. Syarat & Ketentuan Perikatan Surat Pesanan Kendaraan
            </h4>
            <ol className="list-decimal pl-4 space-y-0.5 leading-relaxed">
              <li>Pemesanan ini mengikat secara hukum bagi kedua belah pihak sejak diterbitkannya nomor registrasi SPK dan diverifikasinya setoran tanda jadi.</li>
              <li>Unit kendaraan fisik dikunci dengan status RESERVED dan tidak dapat ditawarkan kepada pihak ketiga selama masa berlaku SPK aktif.</li>
              <li>Pelunasan penuh untuk pembelian tunai atau penerbitan Purchase Order (PO) resmi dari lembaga leasing pembiayaan wajib diselesaikan selambat-lambatnya 7 (tujuh) hari kerja sebelum jadwal pengiriman kendaraan.</li>
              <li>Penyerahan unit fisik kendaraan wajib dituangkan dalam Berita Acara Serah Terima Kendaraan (BASTK) yang ditandatangani oleh pemesan dan staf dealer resmi.</li>
            </ol>
          </div>

          {/* 5. EMPAT KOLOM TANDA TANGAN PENGESAHAN */}
          <div className="pt-2">
            <p className="text-[10px] text-zinc-500 mb-2">
              Dokumen ini dicetak secara sah melalui sistem terintegrasi AutoMobil IMS pada {new Date().toLocaleString('id-ID')}.
            </p>
            <div className="grid grid-cols-4 gap-4 text-center text-[10px]">
              {/* Pemesan */}
              <div className="border border-zinc-300 rounded-[8px] p-2 flex flex-col justify-between h-28">
                <span className="font-bold text-zinc-700">PEMESAN / KONSUMEN</span>
                <span className="border-t border-zinc-400 pt-1 font-semibold text-zinc-900">
                  {order.customer?.fullName}
                </span>
              </div>

              {/* Sales Representative */}
              <div className="border border-zinc-300 rounded-[8px] p-2 flex flex-col justify-between h-28">
                <span className="font-bold text-zinc-700">SALES EXECUTIVE</span>
                <span className="border-t border-zinc-400 pt-1 font-semibold text-zinc-900">
                  {order.sales?.fullName || 'Sales Showroom'}
                </span>
              </div>

              {/* Sales Manager */}
              <div className="border border-zinc-300 rounded-[8px] p-2 flex flex-col justify-between h-28">
                <span className="font-bold text-zinc-700">SALES MANAGER</span>
                <span className="border-t border-zinc-400 pt-1 font-semibold text-zinc-900">
                  Budi Santoso, S.E.
                </span>
              </div>

              {/* Finance / Kasir */}
              <div className="border border-zinc-300 rounded-[8px] p-2 flex flex-col justify-between h-28">
                <span className="font-bold text-zinc-700">KEUANGAN & KASIR</span>
                <span className="border-t border-zinc-400 pt-1 font-semibold text-zinc-900">
                  Kasir Showroom
                </span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="print:hidden pt-4 border-t flex justify-between items-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[12px] text-xs"
          >
            Tutup
          </Button>

          <Button
            type="button"
            onClick={handlePrint}
            className="rounded-[12px] text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 text-white shadow"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak Berkas SPK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
