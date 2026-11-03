import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LeadLostReason } from '../../types/crm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { AlertTriangle } from 'lucide-react';

interface LostReasonModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: LeadLostReason, details?: string) => void;
  isPending?: boolean;
}

const LOST_REASONS: { value: LeadLostReason; labelId: string; labelEn: string }[] = [
  { value: 'PRICE_TOO_HIGH', labelId: 'Harga Kemahalan / Nego Diskon Mentok', labelEn: 'Price Too High' },
  { value: 'BOUGHT_OTHER_DEALER', labelId: 'Membeli di Showroom / Dealer Lain', labelEn: 'Bought at Other Dealer' },
  { value: 'LEASING_REJECTED', labelId: 'Pengajuan Kredit Leasing Ditolak', labelEn: 'Leasing Rejected' },
  { value: 'UNRESPONSIVE_COLD', labelId: 'Dihubungi Berkali-kali Tidak Membalas', labelEn: 'Unresponsive / Cold' },
  { value: 'POSTPONED_PURCHASE', labelId: 'Menunda Rencana Pembelian Mobil', labelEn: 'Postponed Purchase' },
  { value: 'DESIRED_UNIT_SOLD_OUT', labelId: 'Unit Mobil Incaran Keburu Terjual', labelEn: 'Desired Unit Sold Out' },
  { value: 'OTHER', labelId: 'Alasan Lainnya', labelEn: 'Other Reasons' },
];

export const LostReasonModal: React.FC<LostReasonModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isPending,
}) => {
  const { language } = useLanguage();
  const [reason, setReason] = useState<LeadLostReason>('PRICE_TOO_HIGH');
  const [details, setDetails] = useState('');

  const handleConfirm = () => {
    onConfirm(reason, details.trim() || undefined);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-[24px] p-6 border-border/80 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-[12px] bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Evaluasi Pembatalan Prospek (Closing Lost)
              </DialogTitle>
              <p className="text-xs text-muted-foreground">
                Wajib memilih alasan pembatalan untuk bahan evaluasi manajerial
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-3.5 pt-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Kategori Alasan Pembatalan *</label>
            <Select value={reason} onValueChange={(val) => setReason(val as LeadLostReason)}>
              <SelectTrigger className="rounded-[12px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[14px]">
                {LOST_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value} className="text-xs">
                    {language === 'id' ? r.labelId : r.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Rincian Penjelasan (Opsional):</label>
            <Textarea
              rows={3}
              placeholder="Jelaskan detail pertimbangan konsumen atau kendala yang dihadapi..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="rounded-[12px] text-xs resize-none"
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="rounded-[12px] text-xs">
            Batal
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            disabled={isPending}
            className="rounded-[12px] text-xs bg-rose-600 hover:bg-rose-700 text-white"
          >
            {isPending ? 'Menyimpan...' : 'Konfirmasi Batal (Lost)'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
