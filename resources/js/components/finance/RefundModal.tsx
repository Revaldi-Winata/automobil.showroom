import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ImagePlus, Loader2, RotateCcw, X } from 'lucide-react';
import { paymentsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import { Textarea } from '../ui/textarea';

interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export const RefundModal: React.FC<RefundModalProps> = ({ isOpen, onClose, payment }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const maxAmount = payment ? Number(payment.amount) : 0;
  const [refundAmountStr, setRefundAmountStr] = useState<string>(String(Math.round(maxAmount)));
  const [reason, setReason] = useState<string>('');
  const [referenceProof, setReferenceProof] = useState<string>('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string>('');

  useEffect(() => {
    if (payment && isOpen) {
      setRefundAmountStr(String(Math.round(Number(payment.amount) || 0)));
      setReason('');
      setReferenceProof('');
      setProofImage(null);
      setPreviewUrl(null);
      setFileError('');
    }
  }, [payment, isOpen]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const refundAmount = Number(refundAmountStr) || 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type) || file.size > MAX_FILE_BYTES) {
      setFileError('Foto bukti transfer harus berformat JPG/PNG/WEBP dan maksimal 5 MB.');
      setProofImage(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      return;
    }
    setFileError('');
    setProofImage(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const refundMutation = useMutation({
    mutationFn: () =>
      paymentsApi.refundPayment(payment.id, {
        refundAmount,
        reason: reason.trim(),
        referenceProof: referenceProof.trim() || undefined,
        proofImage,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-master'] });
      toast.success(res?.message || 'Pengembalian dana (Refund) berhasil diproses.');
      onClose();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Terjadi kesalahan sistem saat memproses refund.');
    },
  });

  if (!payment) return null;

  const isFormInvalid =
    refundAmount <= 0 ||
    refundAmount > maxAmount ||
    reason.trim().length < 5 ||
    Boolean(fileError) ||
    refundMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFormInvalid) return;
    refundMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-y-auto border bg-card">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <RotateCcw className="h-4 w-4 text-amber-600" strokeWidth={1.75} />
            <span>Proses Refund Pembayaran Transfer</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pengembalian dana transfer langsung oleh Finance tanpa persetujuan berjenjang.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" strokeWidth={1.75} />
              <span>Penyesuaian Saldo SPK</span>
            </div>
            <p className="text-xs leading-relaxed">
              Status pembayaran akan berubah menjadi <strong>REFUNDED</strong> dan sisa tagihan SPK akan bertambah
              kembali sesuai nominal pembayaran yang dibatalkan.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Nominal Refund (Maks: Rp {maxAmount.toLocaleString('id-ID')}) *
            </Label>
            <NumericInput
              value={refundAmountStr}
              onValueChange={setRefundAmountStr}
              className="h-9 text-xs rounded-lg bg-background border-border"
            />
            {refundAmount > maxAmount && (
              <p className="text-xs text-rose-600">Nominal refund melebihi nominal pembayaran terverifikasi.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Alasan Refund (min. 5 karakter) *</Label>
            <Textarea
              placeholder="Contoh: Pembatalan unit oleh customer karena pengajuan kredit ditolak..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-lg text-xs min-h-[75px] border-border bg-background"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">No. Referensi Mutasi Refund</Label>
            <Input
              value={referenceProof}
              onChange={(e) => setReferenceProof(e.target.value)}
              placeholder="Contoh: REF-BCA-20261203-01"
              className="h-9 text-xs rounded-lg bg-background border-border"
              maxLength={255}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Foto Bukti Transfer Refund (JPG/PNG/WEBP, maks 5 MB)
            </Label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-stone-50 px-4 py-3 text-xs text-muted-foreground hover:border-flush-orange-300 cursor-pointer">
              <ImagePlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>{proofImage ? proofImage.name : 'Pilih foto bukti transfer keluar...'}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
            </label>
            {fileError && <p className="text-xs text-rose-600">{fileError}</p>}
            {previewUrl && (
              <div className="relative inline-block mt-2">
                <img
                  src={previewUrl}
                  alt="Preview bukti refund"
                  className="h-24 w-auto rounded-lg border border-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    setProofImage(null);
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }}
                  className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-stone-900 text-white flex items-center justify-center"
                  aria-label="Hapus foto"
                >
                  <X className="h-3 w-3" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>

          <DialogFooter className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-lg">
              Batal
            </Button>
            <Button type="submit" disabled={isFormInvalid} variant="destructive" className="rounded-lg">
              {refundMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Memproses...
                </>
              ) : (
                'Proses Refund'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
