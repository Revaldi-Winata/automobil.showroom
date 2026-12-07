import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { CrmFollowUp } from '../../types/crm';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

interface CompleteActivityDialogProps {
  activity: CrmFollowUp | null;
  isPending: boolean;
  onClose: () => void;
  onConfirm: (id: number, outcomeNotes: string) => void;
}

export const CompleteActivityDialog: React.FC<CompleteActivityDialogProps> = ({
  activity,
  isPending,
  onClose,
  onConfirm,
}) => {
  const [outcomeNotes, setOutcomeNotes] = useState('');

  useEffect(() => {
    if (activity) {
      setOutcomeNotes('');
    }
  }, [activity]);

  const trimmed = outcomeNotes.trim();
  const isValid = trimmed.length >= 3 && trimmed.length <= 1000;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity || !isValid || isPending) return;
    onConfirm(activity.id, trimmed);
  };

  return (
    <Dialog open={Boolean(activity)} onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Selesaikan Jadwal Kontak</span>
          </DialogTitle>
          <DialogDescription>
            Catat hasil tindak lanjut bersama{' '}
            {activity?.lead?.customer?.fullName || 'Tamu Showroom'}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="complete-outcome-notes">
              Hasil / Respon Konsumen <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="complete-outcome-notes"
              rows={4}
              maxLength={1000}
              value={outcomeNotes}
              onChange={(e) => setOutcomeNotes(e.target.value)}
              placeholder="Contoh: Konsumen setuju test drive hari Sabtu pukul 10:00 WIB..."
            />
            <p className="text-xs text-muted-foreground">
              Minimal 3 karakter ({trimmed.length}/1000).
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isPending || !isValid}>
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Menyimpan...
                </>
              ) : (
                'Simpan'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
