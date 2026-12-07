import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, ShieldCheck, Wrench, X } from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';

interface VerifyWorkshopPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: any;
  onSuccess?: (payment: any) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

const formatRupiah = (val: number) => `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const VerifyWorkshopPaymentModal: React.FC<VerifyWorkshopPaymentModalProps> = ({
  isOpen,
  onClose,
  payment,
  onSuccess,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS' | 'BANK_TRANSFER'>('CASH');
  const [cashReceivedStr, setCashReceivedStr] = useState('');
  const [referenceProof, setReferenceProof] = useState('');
  const [notes, setNotes] = useState('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const [refError, setRefError] = useState('');

  useEffect(() => {
    if (payment && isOpen) {
      const existing = payment.payment_method || payment.paymentMethod || 'CASH';
      const normalized =
        existing === 'QRIS' || existing === 'BANK_TRANSFER' ? existing : 'CASH';
      setPaymentMethod(normalized);
      setCashReceivedStr(String(Math.round(Number(payment.amount) || 0)));
      setReferenceProof(payment.reference_proof || payment.referenceProof || '');
      setNotes('');
      setProofImage(null);
      setPreviewUrl(null);
      setFileError('');
      setRefError('');
    }
  }, [payment, isOpen]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const amount = Number(payment?.amount) || 0;
  const cashNum = cashReceivedStr === '' ? 0 : Number(cashReceivedStr);
  const changeAmount = Math.max(0, cashNum - amount);
  const isCashInsufficient = cashNum < amount;
  const requiresRef = paymentMethod === 'BANK_TRANSFER' || paymentMethod === 'QRIS';
  const isRefInvalid = requiresRef && referenceProof.trim().length < 4;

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

  const verifyMutation = useMutation({
    mutationFn: (decision: 'VERIFIED' | 'REJECTED') => {
      if (decision === 'VERIFIED') {
        if (isCashInsufficient) {
          throw new Error('Uang diterima kurang dari total tagihan.');
        }
        if (isRefInvalid) {
          throw new Error(
            'Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.'
          );
        }
      }

      return paymentsApi.verifyPayment(payment.id, {
        status: decision,
        notes: notes.trim() || undefined,
        paymentMethod: decision === 'VERIFIED' ? paymentMethod : undefined,
        cashReceived: decision === 'VERIFIED' ? cashNum : undefined,
        referenceProof: referenceProof.trim() || undefined,
        proofImage: proofImage || undefined,
      });
    },
    onSuccess: (res: any, decision: 'VERIFIED' | 'REJECTED') => {
      queryClient.invalidateQueries({ queryKey: ['workshop-payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-logs-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      queryClient.invalidateQueries({ queryKey: ['workshop-service-logs'] });

      toast.success(
        res?.message || 'Status pembayaran bengkel telah diperbarui.',
        'Verifikasi Berhasil'
      );
      onClose();
      if (decision === 'VERIFIED' && onSuccess) {
        onSuccess(res?.data || payment);
      }
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || err?.message || 'Gagal memproses verifikasi.',
        'Verifikasi Gagal'
      );
    },
  });

  if (!payment) return null;

  const wo = payment.work_order || payment.workOrder;
  const woParts = wo?.parts_used || wo?.partsUsed || [];
  const paymentNumber = payment.payment_number || payment.paymentNumber;

  const handleVerify = () => {
    if (isCashInsufficient) return;
    if (isRefInvalid) {
      setRefError('Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.');
      return;
    }
    setRefError('');
    verifyMutation.mutate('VERIFIED');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-y-auto border bg-card">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
            <span>Terima &amp; Verifikasi Tagihan Servis</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Cocokkan invoice fisik dari Kasir-Front dengan rincian SPK sebelum memverifikasi pelunasan.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-stone-50 border border-border space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-muted-foreground">No. Pembayaran:</span>
              <span className="font-semibold text-foreground select-text">{paymentNumber}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-muted-foreground">SPK / Faktur:</span>
              <span className="font-semibold text-foreground select-text">
                {wo?.order_number || '-'} ({wo?.invoice_number || '-'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pelanggan &amp; Plat:</span>
              <span className="font-medium text-foreground select-text">
                {wo?.customer?.fullName || wo?.customer?.full_name || 'Pelanggan Umum'} &bull;{' '}
                {wo?.display_license_plate || '-'}
              </span>
            </div>

            <div className="pt-2 border-t border-border space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-foreground">
                <Wrench className="h-3.5 w-3.5 text-flush-orange-600" strokeWidth={1.75} />
                <span>Rincian Jasa &amp; Suku Cadang</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Biaya Jasa Mekanik</span>
                <span className="font-mono tabular-nums text-foreground">
                  {formatRupiah(Number(wo?.labor_cost) || 0)}
                </span>
              </div>
              {woParts.map((wp: any, idx: number) => (
                <div key={idx} className="flex justify-between text-muted-foreground">
                  <span>
                    {wp.spare_part?.name || wp.sparePart?.name || 'Suku Cadang'} ({wp.quantity}x)
                  </span>
                  <span className="font-mono tabular-nums text-foreground">
                    {formatRupiah(Number(wp.subtotal) || 0)}
                  </span>
                </div>
              ))}
              {Number(wo?.warranty_discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Subsidi Garansi</span>
                  <span className="font-mono tabular-nums">
                    - {formatRupiah(Number(wo.warranty_discount_amount))}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between pt-2 border-t border-border text-sm">
              <span className="font-semibold text-foreground">Total Tagihan</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatRupiah(amount)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Metode Pembayaran *</Label>
              <Select
                value={paymentMethod}
                onValueChange={(val) => {
                  const m = val as 'CASH' | 'QRIS' | 'BANK_TRANSFER';
                  setPaymentMethod(m);
                  setRefError('');
                  if (m !== 'CASH') {
                    setCashReceivedStr(String(Math.round(amount)));
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Tunai (Cash)</SelectItem>
                  <SelectItem value="QRIS">QRIS Resmi Showroom</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Transfer BCA 888-091-2345</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Uang Diterima (Rp) *</Label>
              <NumericInput value={cashReceivedStr} onValueChange={setCashReceivedStr} placeholder="0" />
              {isCashInsufficient ? (
                <p className="text-xs text-rose-600">Uang diterima kurang dari total tagihan.</p>
              ) : (
                <p className="text-xs font-mono tabular-nums text-emerald-700">
                  {paymentMethod === 'CASH'
                    ? `Kembalian: ${formatRupiah(changeAmount)}`
                    : 'Nominal sesuai tagihan'}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-medium text-foreground">
                Nomor Referensi {requiresRef ? '*' : '(Opsional)'}
              </Label>
              <Input
                value={referenceProof}
                onChange={(e) => {
                  setReferenceProof(e.target.value);
                  setRefError('');
                }}
                placeholder={
                  requiresRef ? 'Min. 4 karakter (cth: BCA-88123 / QRIS-0921)' : 'Opsional untuk pembayaran tunai'
                }
              />
              {(refError || (requiresRef && referenceProof.length > 0 && isRefInvalid)) && (
                <p className="text-xs text-rose-600">
                  {refError ||
                    'Nomor referensi transaksi wajib diisi minimal 4 karakter untuk QRIS/Transfer Bank.'}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Foto Bukti Transfer (Opsional, JPG/PNG/WEBP maks 5 MB)
            </Label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-stone-50 px-4 py-2.5 text-xs text-muted-foreground hover:border-flush-orange-300 cursor-pointer">
              <ImagePlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>{proofImage ? proofImage.name : 'Unggah foto bukti pembayaran...'}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
            </label>
            {fileError && <p className="text-xs text-rose-600">{fileError}</p>}
            {previewUrl && (
              <div className="relative inline-block mt-1">
                <img
                  src={previewUrl}
                  alt="Pratinjau bukti bayar"
                  className="h-20 w-auto rounded-lg border border-border object-cover"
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

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Catatan Verifikasi (Opsional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan kasir..."
              className="min-h-[60px]"
            />
          </div>

          <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={verifyMutation.isPending}
              className="sm:mr-auto"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => verifyMutation.mutate('REJECTED')}
              disabled={verifyMutation.isPending}
            >
              {verifyMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Memproses...
                </>
              ) : (
                'Tolak Pembayaran'
              )}
            </Button>
            <Button
              type="button"
              onClick={handleVerify}
              disabled={isCashInsufficient || isRefInvalid || Boolean(fileError) || verifyMutation.isPending}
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
        </div>
      </DialogContent>
    </Dialog>
  );
};
