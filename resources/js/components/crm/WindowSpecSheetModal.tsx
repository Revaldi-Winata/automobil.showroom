import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Lead } from '../../types/crm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Printer, Car, ShieldCheck, CheckCircle2, QrCode } from 'lucide-react';

interface WindowSpecSheetModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

export const WindowSpecSheetModal: React.FC<WindowSpecSheetModalProps> = ({
  lead,
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();

  if (!lead) return null;

  const vehicle = lead.interestedVehicle;
  const brandName = vehicle?.variant?.model?.brand?.name || 'AUTOMOBIL';
  const modelName = vehicle?.variant?.model?.name || 'PREMIUM VEHICLE';
  const variantName = vehicle?.variant?.name || 'Exclusive Edition';
  const manufactureYear = vehicle?.manufactureYear || 2023;
  const priceFormatted = vehicle?.price
    ? `Rp ${Number(vehicle.price).toLocaleString('id-ID')}`
    : 'Rp 500.000.000';

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl rounded-[24px] p-6 border-border/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Car className="h-5 w-5 text-primary" />
              <DialogTitle className="text-base font-bold text-foreground">
                {t('crm.enablement.specSheetTitle') || 'Lembar Spek Kaca Mobil Resmi (Window Spec Sheet)'}
              </DialogTitle>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="rounded-[10px] text-xs flex items-center gap-1.5"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / PDF</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Printable Showroom Window Spec Sheet (A4 Proportion) */}
        <div className="rounded-[18px] border-2 border-border bg-[#FDFDFE] p-6 shadow-sm space-y-5 text-zinc-900 print:border-none print:shadow-none">
          {/* Top Brand Header */}
          <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-zinc-500 font-bold font-mono">AUTOMOBIL CERTIFIED VEHICLE</p>
              <h2 className="text-2xl font-black tracking-tight text-zinc-950 uppercase mt-0.5">
                {brandName} {modelName}
              </h2>
              <p className="text-sm font-semibold text-zinc-700">{variantName} • Tahun {manufactureYear}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-mono text-zinc-500 block uppercase">Harga OTR Showroom</span>
              <span className="text-2xl font-black text-zinc-950 font-mono tracking-tight">{priceFormatted}</span>
              <span className="text-[10px] text-emerald-700 font-medium block">Nego Ramah di Tempat</span>
            </div>
          </div>

          {/* Technical Specs Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-[10px] bg-zinc-100/70 p-2.5">
              <span className="text-zinc-500 text-[10px] uppercase font-mono block">Warna Eksterior</span>
              <span className="font-bold text-zinc-900 capitalize">{vehicle?.color || 'Hitam Metalik'}</span>
            </div>
            <div className="rounded-[10px] bg-zinc-100/70 p-2.5">
              <span className="text-zinc-500 text-[10px] uppercase font-mono block">Kebijakan Plat Nomor</span>
              <span className="font-bold text-zinc-900">{vehicle?.platePolicy ? `Plat ${vehicle.platePolicy}` : 'Plat Ganjil'}</span>
            </div>
            <div className="rounded-[10px] bg-zinc-100/70 p-2.5">
              <span className="text-zinc-500 text-[10px] uppercase font-mono block">Status Pajak PKB</span>
              <span className="font-bold text-zinc-900">Pajak Hidup & Berkas Lengkap</span>
            </div>
            <div className="rounded-[10px] bg-zinc-100/70 p-2.5">
              <span className="text-zinc-500 text-[10px] uppercase font-mono block">Legalitas BPKB</span>
              <span className="font-bold text-zinc-900">On-Hand Ready (Siap Balik Nama)</span>
            </div>
          </div>

          {/* 150-Point Certification Stamp */}
          <div className="rounded-[14px] border-2 border-emerald-600/30 bg-emerald-50/50 p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="text-xs font-black uppercase text-emerald-950 flex items-center gap-1.5">
                  Lolos Uji Fisik 150-Titik Showroom
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </h4>
                <p className="text-[11px] text-emerald-900">
                  Jaminan 100% bebas banjir besar, bebas tabrakan struktural rangka, dan transmisi terverifikasi.
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs px-2.5 py-1">
              GRADE A
            </Badge>
          </div>

          {/* Footer QR Code & Dealer Signature */}
          <div className="flex items-center justify-between border-t border-zinc-200 pt-3 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <div className="h-12 w-12 border border-zinc-300 rounded-[8px] flex items-center justify-center bg-white">
                <QrCode className="h-9 w-9 text-zinc-800" />
              </div>
              <div className="text-[10px] leading-tight">
                <span className="font-bold block text-zinc-900">Scan untuk Spesifikasi Lengkap</span>
                <span>automobil.id/catalog/unit-{vehicle?.id || 1}</span>
              </div>
            </div>

            <div className="text-right text-[10px]">
              <span className="font-bold block text-zinc-900">AutoMobil Dealer Experience</span>
              <span className="text-zinc-500">Konsultan Sales: {lead.assignedSales?.fullName || 'Sales Counter'}</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" size="sm" onClick={onClose} className="rounded-[12px] text-xs">
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
