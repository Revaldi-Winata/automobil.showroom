import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Lead } from '../../types/crm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { useToast } from '../../context/ToastContext';
import { MessageSquare, Copy, ExternalLink, Check, Car, ShieldCheck } from 'lucide-react';

interface WhatsAppShareModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({ lead, isOpen, onClose }) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  if (!lead) return null;

  const vehicle = lead.interestedVehicle;
  const vehicleName = vehicle?.variant
    ? `${vehicle.variant.model?.brand?.name || ''} ${vehicle.variant.model?.name || ''} ${vehicle.variant.name} (${vehicle.manufactureYear})`
    : 'Unit Pilihan Showroom';

  const priceFormatted = vehicle?.price
    ? `Rp ${Number(vehicle.price).toLocaleString('id-ID')}`
    : lead.budgetRange
      ? `Rp ${Number(lead.budgetRange).toLocaleString('id-ID')}`
      : 'Hubungi Sales';

  const platePolicy = vehicle?.platePolicy ? `Plat ${vehicle.platePolicy}` : 'Plat Bebas';
  const taxInfo = vehicle?.taxAnnualExpiryDate
    ? `Pajak PKB Aktif s/d ${new Date(vehicle.taxAnnualExpiryDate).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`
    : 'Pajak Hidup & Siap Jalan';

  const defaultMessage = `Halo Bapak/Ibu ${lead.customer?.fullName || 'Pelanggan'}, terima kasih telah menghubungi AutoMobil Showroom.

Berikut rincian informasi kendaraan yang Bapak/Ibu minati:
- Unit: ${vehicleName}
- Harga Penawaran: ${priceFormatted} (Tersedia opsi negosiasi showroom)
- Kebijakan Plat: ${platePolicy}
- Legalitas & Pajak: ${taxInfo}
- Jaminan Inspeksi: Lolos Sertifikasi 150 Titik (Bebas Banjir & Bebas Benturan Berat)

Kapan Bapak/Ibu berkenan untuk kami jadwalkan sesi tinjauan unit dan test drive di showroom?

Salam hormat,
${lead.assignedSales?.fullName || 'Tim Konsultan'} - AutoMobil Showroom
Alamat: Jl. Otomotif Raya No. 1, Jakarta`;

  const [messageText, setMessageText] = useState(defaultMessage);

  const handleCopy = () => {
    navigator.clipboard.writeText(messageText);
    setCopied(true);
    toast.success(language === 'id' ? 'Teks WhatsApp berhasil disalin!' : 'WhatsApp text copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenWhatsApp = () => {
    const rawPhone = lead.customer?.phone || '';
    let cleanPhone = rawPhone.replace(/\D/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }
    const encoded = encodeURIComponent(messageText);
    window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg rounded-[24px] p-6 border-border/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[12px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                {t('crm.enablement.waShareTitle') || 'Bagikan Rincian Unit via WhatsApp'}
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                {t('crm.enablement.waShareSubtitle') || 'Draf pesan resmi dealer siap kirim ke nomor calon pembeli'}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Highlight Banner */}
        <div className="rounded-[14px] bg-muted/40 border border-border/60 p-3 flex items-center gap-3">
          <Car className="h-6 w-6 text-primary shrink-0" />
          <div className="text-xs min-w-0 flex-1">
            <p className="font-semibold text-foreground truncate">{vehicleName}</p>
            <div className="flex items-center gap-2 text-muted-foreground mt-0.5">
              <span>{priceFormatted}</span>
              <span>•</span>
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <ShieldCheck className="h-3.5 w-3.5" /> 150-Titik Certified
              </span>
            </div>
          </div>
        </div>

        {/* Text Area */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-foreground">
            {t('crm.enablement.messagePreview') || 'Pratinjau Pesan (Dapat Disesuaikan):'}
          </label>
          <Textarea
            rows={8}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="rounded-[12px] font-sans text-xs leading-relaxed border-border/70"
          />
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 pt-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="rounded-[12px] text-xs flex items-center gap-1.5"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin Teks'}</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-[12px] text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleOpenWhatsApp}
              className="rounded-[12px] text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka WhatsApp</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
