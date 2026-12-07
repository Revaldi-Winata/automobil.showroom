import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { LeadLostReason } from '../../types/crm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { AlertTriangle, Loader2 } from 'lucide-react';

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
  const [reason, setReason] = useState<LeadLostReason | ''>('');
  const [details, setDetails] = useState('');

  const handleConfirm = () => {
    if (!reason) return;
    onConfirm(reason as LeadLostReason, details.trim() || undefined);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-destructive" strokeWidth={1.75} />
            <span>Evaluasi Pembatalan Prospek</span>
          </DialogTitle>
          <DialogDescription>
            Wajib memilih alasan pembatalan untuk bahan evaluasi manajerial.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>
              Kategori Alasan Pembatalan <span className="text-destructive">*</span>
            </Label>
            <Select value={reason} onValueChange={(val) => setReason(val as LeadLostReason)}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih Alasan Pembatalan..." />
              </SelectTrigger>
              <SelectContent>
                {LOST_REASONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {language === 'id' ? r.labelId : r.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="lost-details">Rincian Penjelasan (Opsional)</Label>
            <Textarea
              id="lost-details"
              rows={3}
              placeholder="Jelaskan detail pertimbangan konsumen atau kendala yang dihadapi..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={!reason || isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                Menyimpan...
              </>
            ) : (
              'Simpan Pembatalan'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
