import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Landmark, Loader2, ShieldCheck } from 'lucide-react';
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
import { Textarea } from '../ui/textarea';

interface VerifyShowroomPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
  onSuccess?: (payment: any) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export const VerifyShowroomPaymentModal: React.FC<VerifyShowroomPaymentModalProps> = ({
  isOpen,
  onClose,
  payment,
  onSuccess,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [referenceProof, setReferenceProof] = useState('');
  const [notes, setNotes] = useState('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');

  useEffect(() => {
    if (payment && isOpen) {
      setReferenceProof(payment.reference_proof || payment.referenceProof || '');
      setNotes('');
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

  const verifyMutation = useMutation({
    mutationFn: (decision: 'VERIFIED' | 'REJECTED') =>
      paymentsApi.verifyPayment(payment.id, {
        status: decision,
        paymentMethod: 'BANK_TRANSFER',
        referenceProof: referenceProof.trim() || undefined,
        proofImage,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (res: any, decision: 'VERIFIED' | 'REJECTED') => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-master'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['commissions-list'] });
      toast.success(res?.message || 'Status mutasi pembayaran berhasil diperbarui.');
      onClose();
      if (decision === 'VERIFIED' && onSuccess) {
        onSuccess(res?.data || payment);
      }
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Verifikasi mutasi gagal.');
    },
  });

  if (!payment) return null;

  const so = payment.sales_order || payment.salesOrder;
  const existingProofUrl = payment.proof_image_url || (payment.proof_image_path ? `/storage/${payment.proof_image_path}` : null);
  const hasAnyProofImage = Boolean(existingProofUrl || proofImage);
  const vehicle = so?.vehicle;
  const vehicleName = vehicle
    ? `${vehicle.variant?.model?.brand?.name || ''} ${vehicle.variant?.model?.name || ''} ${vehicle.variant?.name || ''}`.trim()
    : 'Unit Kendaraan';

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

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-y-auto border bg-card">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            <span>Verifikasi Mutasi Transfer Showroom</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Cocokkan mutasi masuk pada rekening giro BCA PT AutoMobil sebelum mengesahkan pembayaran.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-stone-50 border border-border space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. Transaksi:</span>
              <span className="font-mono font-semibold tabular-nums select-text">
                {payment.payment_number || payment.paymentNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. SPK:</span>
              <span className="font-mono font-semibold tabular-nums select-text">
                {so?.order_number || so?.orderNumber || '-'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pelanggan:</span>
              <span className="font-medium select-text">{so?.customer?.full_name || so?.customer?.fullName || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Unit Kendaraan:</span>
              <span className="font-medium select-text">{vehicleName}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border">
              <span className="text-muted-foreground">Nominal Tagihan:</span>
              <span className="font-mono font-semibold text-flush-orange-700 tabular-nums select-text">
                Rp {(Number(payment.amount) || 0).toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-flush-orange-200 bg-flush-orange-50/60 flex items-center gap-2.5 text-xs">
            <Landmark className="h-4 w-4 text-flush-orange-700 shrink-0" strokeWidth={1.75} />
            <span className="font-medium text-foreground">Transfer Bank — BANK BCA 888-091-2345</span>
          </div>

          {(previewUrl || existingProofUrl) && (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Pratinjau Bukti Transfer</Label>
              <a href={previewUrl || existingProofUrl} target="_blank" rel="noreferrer" className="block">
                <img
                  src={previewUrl || existingProofUrl}
                  alt="Bukti transfer customer"
                  className="max-h-44 w-auto rounded-lg border border-border object-contain bg-stone-50"
                />
              </a>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">No. Referensi / Catatan Mutasi Bank</Label>
            <Input
              value={referenceProof}
              onChange={(e) => setReferenceProof(e.target.value)}
              placeholder="Contoh: TRF-BCA-KLIRING-001"
              className="h-9 text-xs rounded-lg bg-background border-border"
              maxLength={255}
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Unggah / Perbarui Foto Bukti Transfer {!hasAnyProofImage && <span className="text-rose-600">*</span>}
            </Label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-stone-50 px-4 py-3 text-xs text-muted-foreground hover:border-flush-orange-300 cursor-pointer">
              <ImagePlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>{proofImage ? proofImage.name : 'Pilih foto bukti transfer (JPG/PNG/WEBP maks 5 MB)'}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
            </label>
            {fileError && <p className="text-xs text-rose-600">{fileError}</p>}
            {!hasAnyProofImage && (
              <p className="text-xs text-amber-700">
                Foto bukti transfer wajib tersedia sebelum tombol Verifikasi Lunas dapat diaktifkan.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan Verifikasi</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan hasil pengecekan mutasi rekening giro BCA..."
              className="text-xs rounded-lg min-h-[72px] bg-background border-border"
            />
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={verifyMutation.isPending} className="rounded-lg">
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={verifyMutation.isPending || Boolean(fileError)}
            onClick={() => verifyMutation.mutate('REJECTED')}
            className="rounded-lg"
          >
            Tolak Mutasi
          </Button>
          <Button
            type="button"
            disabled={verifyMutation.isPending || !hasAnyProofImage || Boolean(fileError)}
            onClick={() => verifyMutation.mutate('VERIFIED')}
            className="rounded-lg"
          >
            {verifyMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                Memproses...
              </>
            ) : (
              'Verifikasi Lunas'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
