import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Printer, Download, X, Wrench, FileText } from 'lucide-react';

interface MechanicSopPrintTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Optional prefilled data if opened from a specific SPK
  prefill?: {
    orderNumber?: string;
    queueNumber?: string;
    licensePlate?: string;
    vehicleName?: string;
    customerName?: string;
    currentMileage?: number;
    mechanicName?: string;
  };
}

export const MechanicSopPrintTemplateModal: React.FC<MechanicSopPrintTemplateModalProps> = ({
  isOpen,
  onClose,
  prefill,
}) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[82vh] overflow-y-auto rounded-[14px] p-5 font-sans">
        {/* Modal Controls Header (Hidden on Print) */}
        <div className="print:hidden flex items-center justify-between pb-3 border-b border-border/70">
          <div>
            <div className="flex items-center gap-1.5 text-primary">
              <Download className="w-4 h-4 text-primary" />
              <DialogTitle className="text-base font-bold tracking-tight">
                Template SOP Pemeriksaan Fisik & Lembar Kerja Mekanik
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Format lembar kertas kerja standar bengkel untuk dicetak. Diberikan ke mekanik saat mulai pemeriksaan mobil, checklist di lapangan, dan dicatat tulisan tangan.
            </DialogDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handlePrint}
              className="rounded-[8px] text-xs h-8 bg-primary text-primary-foreground font-semibold shadow-xs"
            >
              <Printer className="w-3.5 h-3.5 mr-1.5" />
              Cetak Format A4 (Print)
            </Button>
          </div>
        </div>

        {/* ================= PRINTABLE SOP SHEET (A4) ================= */}
        <div className="print-sheet bg-white text-black p-6 rounded-[10px] border border-neutral-300 shadow-xs print:border-none print:shadow-none print:p-0 print:m-0 font-sans text-xs">
          <style>{`
            @media print {
              body * {
                visibility: hidden;
              }
              .print-sheet, .print-sheet * {
                visibility: visible;
              }
              .print-sheet {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
                margin: 0;
                padding: 10mm;
                background: white !important;
                color: black !important;
              }
            }
          `}</style>

          {/* 1. Kop Dealer & Dokumen */}
          <div className="flex justify-between items-start border-b-2 border-black pb-3">
            <div>
              <h1 className="text-lg font-black tracking-tight text-neutral-900 uppercase">
                AutoMobil Service Center
              </h1>
              <p className="text-[10px] text-neutral-600">
                Divisi Bengkel Resmi & Layanan Purnajual Terpadu • Telp: (021) 8899-2345
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block border border-black font-mono font-bold text-[10px] px-2 py-0.5 uppercase tracking-wider">
                FORMULIR SOP MEKANIK
              </span>
              <p className="text-[9px] font-mono text-neutral-600 mt-1">
                No. Dok: SOP-WRK-2026/REV-01
              </p>
            </div>
          </div>

          {/* 2. Informasi Kendaraan & Penugasan */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 py-3 border-b border-black text-[11px]">
            <div className="flex">
              <span className="w-32 font-semibold">No. SPK / Antrean:</span>
              <span className="font-mono font-bold underline">
                {prefill?.orderNumber ? `${prefill.orderNumber} (${prefill.queueNumber || '-'})` : 'WO-..................... (A-....)'}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 font-semibold">Tanggal / Jam:</span>
              <span>{new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })} / ............. WIB</span>
            </div>
            <div className="flex">
              <span className="w-32 font-semibold">No. Polisi (Nopol):</span>
              <span className="font-mono font-bold text-sm underline">
                {prefill?.licensePlate || '........................'}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 font-semibold">Tipe / Model Mobil:</span>
              <span className="underline">{prefill?.vehicleName || '................................................'}</span>
            </div>
            <div className="flex">
              <span className="w-32 font-semibold">Odometer / KM Masuk:</span>
              <span className="underline">
                {prefill?.currentMileage ? `${Number(prefill.currentMileage).toLocaleString()} KM` : '.............................. KM'}
              </span>
            </div>
            <div className="flex">
              <span className="w-32 font-semibold">Nama Mekanik:</span>
              <span className="underline font-semibold">{prefill?.mechanicName || '................................................'}</span>
            </div>
          </div>

          {/* 3. Tabel Checklist 15 Poin Standar Pemeriksaan SOP */}
          <div className="mt-3">
            <h2 className="font-bold text-[11px] uppercase tracking-wide bg-neutral-100 p-1 border border-black text-center">
              A. CHECKLIST STANDAR PEMERIKSAAN AWAL (SOP FISIK KENDARAAN)
            </h2>
            <table className="w-full border-collapse border border-black text-[10px] mt-1">
              <thead>
                <tr className="bg-neutral-100 border-b border-black text-center font-bold">
                  <th className="border border-black p-1 w-6">No</th>
                  <th className="border border-black p-1 text-left w-56">Komponen Pemeriksaan</th>
                  <th className="border border-black p-1 w-12">[ ✓ ] Baik</th>
                  <th className="border border-black p-1 w-12">[ ✓ ] Servis</th>
                  <th className="border border-black p-1 w-12">[ ✓ ] Ganti</th>
                  <th className="border border-black p-1 text-left">Catatan / Temuan Mekanik</th>
                </tr>
              </thead>
              <tbody>
                {/* Mesin */}
                <tr className="bg-neutral-50 font-bold border-b border-black">
                  <td colSpan={6} className="p-1 pl-2">1. Mesin & Ruang Bakar</td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">1</td>
                  <td className="border border-black p-1">Ketinggian & Kualitas Oli Mesin</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">2</td>
                  <td className="border border-black p-1">Filter Oli Mesin</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">3</td>
                  <td className="border border-black p-1">Busi Pengapian & Coil</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">4</td>
                  <td className="border border-black p-1">Air Radiator & Reservoir Coolant</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">5</td>
                  <td className="border border-black p-1">Drive Belt / Tali Kipas</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>

                {/* Rem */}
                <tr className="bg-neutral-50 font-bold border-b border-black">
                  <td colSpan={6} className="p-1 pl-2">2. Sistem Pengereman</td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">6</td>
                  <td className="border border-black p-1">Kampas Rem Depan (Front Brake Pad)</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">7</td>
                  <td className="border border-black p-1">Kampas Rem Belakang (Rear Pad/Shoe)</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">8</td>
                  <td className="border border-black p-1">Minyak Rem & Kebocoran Selang</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>

                {/* Kaki-kaki */}
                <tr className="bg-neutral-50 font-bold border-b border-black">
                  <td colSpan={6} className="p-1 pl-2">3. Kaki-kaki & Suspensi</td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">9</td>
                  <td className="border border-black p-1">Shock Absorber Depan & Belakang</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">10</td>
                  <td className="border border-black p-1">Tie Rod End & Rack End Kemudi</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>

                {/* Kelistrikan & Ban */}
                <tr className="bg-neutral-50 font-bold border-b border-black">
                  <td colSpan={6} className="p-1 pl-2">4. Kelistrikan & Roda/Ban</td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">11</td>
                  <td className="border border-black p-1">Tegangan Aki & Terminal Pengisian</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">12</td>
                  <td className="border border-black p-1">Lampu Utama, Senja, Sein & Rem</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
                <tr>
                  <td className="border border-black text-center p-1">13</td>
                  <td className="border border-black p-1">Tekanan Angin & Alur 4 Roda</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black text-center p-1">[ &nbsp; ]</td>
                  <td className="border border-black p-1"></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 4. Tabel Tulisan Tangan Rekomendasi Suku Cadang & Bahan */}
          <div className="mt-3">
            <h2 className="font-bold text-[11px] uppercase tracking-wide bg-neutral-100 p-1 border border-black text-center">
              B. REKOMENDASI PENGGANTIAN SUKU CADANG / BAHAN (TULISAN TANGAN MEKANIK)
            </h2>
            <table className="w-full border-collapse border border-black text-[10px] mt-1">
              <thead>
                <tr className="bg-neutral-100 border-b border-black text-center font-bold">
                  <th className="border border-black p-1 w-8">No</th>
                  <th className="border border-black p-1 text-left">Nama Suku Cadang / Pelumas yang Dibutuhkan</th>
                  <th className="border border-black p-1 w-16">Jumlah (Qty)</th>
                  <th className="border border-black p-1 w-32">Keterangan / Kondisi Part</th>
                  <th className="border border-black p-1 w-24">Setuju Pelanggan</th>
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((row) => (
                  <tr key={row} className="h-6">
                    <td className="border border-black text-center p-1">{row}</td>
                    <td className="border border-black p-1"></td>
                    <td className="border border-black p-1 text-center"></td>
                    <td className="border border-black p-1"></td>
                    <td className="border border-black p-1 text-center">[ &nbsp; ] Ya &nbsp; [ &nbsp; ] Tdk</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 5. Catatan Singkat Tindakan & Diagnosa */}
          <div className="mt-3 border border-black p-2">
            <span className="font-bold text-[10px] uppercase block mb-1">
              C. CATATAN AKHIR PENGERJAAN / TINDAKAN SELESAI MEKANIK:
            </span>
            <div className="h-10 border-b border-dotted border-neutral-400"></div>
          </div>

          {/* 6. Lembar Tanda Tangan & Konfirmasi */}
          <div className="grid grid-cols-3 gap-6 text-center mt-5 text-[10px]">
            <div className="flex flex-col justify-between items-center h-28">
              <span className="font-semibold block">Mekanik Pemeriksa / Pelaksana</span>
              <div className="w-full">
                <div className="font-medium tracking-wide">
                  (&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
                </div>
                <span className="text-[9px] text-neutral-500 block mt-1">Tanda Tangan & Nama Terang</span>
              </div>
            </div>

            <div className="flex flex-col justify-between items-center h-28">
              <span className="font-semibold block">Service Advisor (SA)</span>
              <div className="w-full">
                <div className="font-medium tracking-wide">
                  (&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
                </div>
                <span className="text-[9px] text-neutral-500 block mt-1">Tanda Tangan & Nama Terang</span>
              </div>
            </div>

            <div className="flex flex-col justify-between items-center h-28">
              <span className="font-semibold block">Persetujuan Pelanggan (Customer)</span>
              <div className="w-full">
                <div className="font-medium tracking-wide">
                  (&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
                </div>
                <span className="text-[9px] text-neutral-500 block mt-1">Tanda Tangan & Nama Terang</span>
              </div>
            </div>
          </div>

          <div className="text-[9px] text-neutral-500 text-center mt-3 border-t border-neutral-300 pt-1">
            * Kertas lembar kerja ini diisi oleh teknisi mekanik, diserahkan ke Service Advisor untuk konfirmasi biaya ke pelanggan, lalu diarsipkan.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

