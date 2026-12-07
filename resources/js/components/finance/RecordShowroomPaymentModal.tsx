import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, ImagePlus, Landmark, Loader2, X } from 'lucide-react';
import { paymentsApi, salesApi } from '../../services/api';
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

interface RecordShowroomPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSalesOrderId?: number;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export const RecordShowroomPaymentModal: React.FC<RecordShowroomPaymentModalProps> = ({
  isOpen,
  onClose,
  defaultSalesOrderId,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>(defaultSalesOrderId);
  const [amountStr, setAmountStr] = useState<string>('');
  const [paymentType, setPaymentType] = useState<'BOOKING_FEE' | 'DOWN_PAYMENT' | 'SETTLEMENT'>('DOWN_PAYMENT');
  const [referenceProof, setReferenceProof] = useState<string>('');
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string>('');

  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ cashierStatus: 'OUTSTANDING', limit: 100 }),
    enabled: isOpen,
  });

  const salesOrders: any[] = (soData?.data || []).filter(
    (so: any) => so.status !== 'CANCELLED' && Number(so.outstandingBalance ?? so.outstanding_balance ?? 0) > 0
  );

  useEffect(() => {
    if (isOpen) {
      setSalesOrderId(defaultSalesOrderId);
      setAmountStr('');
      setPaymentType('DOWN_PAYMENT');
      setReferenceProof('');
      setProofImage(null);
      setPreviewUrl(null);
      setFileError('');
    }
  }, [isOpen, defaultSalesOrderId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const selectedOrder = salesOrders.find((s: any) => s.id === salesOrderId);
  const outstandingBalance = Number(selectedOrder?.outstandingBalance ?? selectedOrder?.outstanding_balance ?? 0);
  const amount = Number(amountStr) || 0;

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

  const recordMutation = useMutation({
    mutationFn: () =>
      paymentsApi.recordPayment({
        salesOrderId,
        transactionCategory: 'SALES',
        amount,
        paymentType,
        paymentMethod: 'BANK_TRANSFER',
        referenceProof: referenceProof.trim() || undefined,
        proofImage,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-master'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(res?.message || 'Pembayaran berhasil dicatat dan masuk antrean verifikasi kasir.');
      onClose();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal mencatat transfer masuk.');
    },
  });

  const isFormInvalid =
    !salesOrderId ||
    amount < 1 ||
    (selectedOrder && amount > outstandingBalance) ||
    !referenceProof.trim() ||
    Boolean(fileError) ||
    recordMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFormInvalid) return;
    recordMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[88vh] overflow-y-auto border bg-card">
        <DialogHeader className="p-5 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
            <CreditCard className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Catat Transfer Masuk Showroom</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pencatatan mutasi transfer masuk ke rekening giro resmi PT AutoMobil.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl border border-flush-orange-200 bg-flush-orange-50/60 space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-flush-orange-800">
              <Landmark className="h-4 w-4" strokeWidth={1.75} />
              <span>Rekening Giro Resmi Showroom (Transfer Bank Tunggal)</span>
            </div>
            <p className="font-mono text-xs font-semibold text-foreground select-text">
              BANK BCA 888-091-2345 a/n PT AutoMobil
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Sales Order (SPK) *</Label>
            <Select
              value={salesOrderId ? String(salesOrderId) : ''}
              onValueChange={(val) => {
                const id = Number(val);
                setSalesOrderId(id);
                const found = salesOrders.find((s: any) => s.id === id);
                if (found && !amountStr) {
                  setAmountStr(String(Math.round(Number(found.outstandingBalance ?? found.outstanding_balance ?? 0))));
                }
              }}
            >
              <SelectTrigger className="w-full rounded-lg text-xs bg-background border-border">
                <SelectValue placeholder="-- Pilih SPK dengan piutang aktif --" />
              </SelectTrigger>
              <SelectContent className="rounded-lg">
                {salesOrders.map((so: any) => (
                  <SelectItem key={so.id} value={String(so.id)} className="text-xs">
                    {so.orderNumber || so.order_number} — {so.customer?.fullName || so.customer?.full_name} (Sisa: Rp{' '}
                    {Number(so.outstandingBalance ?? so.outstanding_balance ?? 0).toLocaleString('id-ID')})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedOrder && (
              <p className="text-xs text-muted-foreground font-mono tabular-nums">
                Sisa tagihan SPK: Rp {outstandingBalance.toLocaleString('id-ID')}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Jenis Pembayaran *</Label>
            <Select value={paymentType} onValueChange={(v: any) => setPaymentType(v)}>
              <SelectTrigger className="w-full rounded-lg text-xs bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-lg">
                <SelectItem value="BOOKING_FEE">Booking Fee</SelectItem>
                <SelectItem value="DOWN_PAYMENT">Uang Muka (DP)</SelectItem>
                <SelectItem value="SETTLEMENT">Pelunasan (Settlement)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">Nominal Transfer (Rp) *</Label>
            <NumericInput
              value={amountStr}
              onValueChange={setAmountStr}
              placeholder="Contoh: 15000000"
              className="h-9 text-xs rounded-lg bg-background border-border"
            />
            {selectedOrder && amount > outstandingBalance && (
              <p className="text-xs text-rose-600">Nominal melebihi sisa tagihan SPK.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">No. Referensi / Catatan Mutasi Bank *</Label>
            <Input
              value={referenceProof}
              onChange={(e) => setReferenceProof(e.target.value)}
              placeholder="Contoh: TRF-BCA-20261203-01"
              className="h-9 text-xs rounded-lg bg-background border-border"
              maxLength={255}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              Foto Bukti Transfer (JPG/PNG/WEBP, maks 5 MB)
            </Label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-stone-50 px-4 py-3 text-xs text-muted-foreground hover:border-flush-orange-300 cursor-pointer">
              <ImagePlus className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span>{proofImage ? proofImage.name : 'Pilih foto struk / screenshot transfer...'}</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleFileChange} />
            </label>
            {fileError && <p className="text-xs text-rose-600">{fileError}</p>}
            {previewUrl && (
              <div className="relative inline-block mt-2">
                <img
                  src={previewUrl}
                  alt="Preview bukti transfer"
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
            <Button type="submit" disabled={isFormInvalid} className="rounded-lg">
              {recordMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
                  Menyimpan...
                </>
              ) : (
                'Simpan Pembayaran'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
