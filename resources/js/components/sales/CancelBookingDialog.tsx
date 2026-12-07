import React, { useState, useEffect } from 'react';
import { BookingItem } from '../../types/sales';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Loader2, XCircle } from 'lucide-react';

interface CancelBookingDialogProps {
  booking: BookingItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onConfirm: (bookingId: number, reason?: string) => void;
}

export const CancelBookingDialog: React.FC<CancelBookingDialogProps> = ({
  booking,
  open,
  onOpenChange,
  isPending,
  onConfirm,
}) => {
  const [reason, setReason] = useState<string>('');

  useEffect(() => {
    if (!open) {
      setReason('');
    }
  }, [open]);

  const handleConfirm = () => {
    if (!booking) return;
    onConfirm(booking.id, reason.trim() || undefined);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-destructive" strokeWidth={1.75} />
            <span>Konfirmasi Pembatalan</span>
          </DialogTitle>
          <DialogDescription>
            Batalkan booking <span className="font-mono font-semibold">{booking?.bookingNumber}</span> dan kembalikan status unit ke tersedia?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <Label htmlFor="cancel-reason">Alasan Pembatalan (Opsional)</Label>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Masukkan alasan pembatalan (maks 500 karakter)..."
            maxLength={500}
            rows={3}
            disabled={isPending}
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />}
            Konfirmasi Batalkan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
