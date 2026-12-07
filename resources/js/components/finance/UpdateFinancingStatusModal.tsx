import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRightCircle, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { financingApi } from '../../services/api';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Textarea } from '../ui/textarea';

interface UpdateFinancingStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: any;
}

const STATUS_OPTIONS: Record<string, Array<{ value: string; label: string }>> = {
  SUBMITTED: [
    { value: 'SURVEY_IN_PROGRESS', label: 'Survei - Analisis Kredit & Survei Lapangan' },
    { value: 'APPROVED', label: 'Disetujui - Purchase Order Leasing Terbit' },
    { value: 'REJECTED', label: 'Ditolak - Pengajuan Kredit Ditolak' },
  ],
  SURVEY_IN_PROGRESS: [
    { value: 'APPROVED', label: 'Disetujui - Purchase Order Leasing Terbit' },
    { value: 'REJECTED', label: 'Ditolak - Pengajuan Kredit Ditolak' },
  ],
  APPROVED: [
    { value: 'DISBURSED', label: 'Dana Cair - Kliring ke Rekening Giro Dealer' },
    { value: 'REJECTED', label: 'Ditolak - Pembatalan PO Leasing' },
  ],
};

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

export const UpdateFinancingStatusModal: React.FC<UpdateFinancingStatusModalProps> = ({
  isOpen,
  onClose,
  application,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const currentStatus =
    application?.status === 'UNDER_REVIEW' ? 'SURVEY_IN_PROGRESS' : application?.status || 'SUBMITTED';

  const allowedTargets = useMemo(() => STATUS_OPTIONS[currentStatus] || [], [currentStatus]);
  const isTerminal = allowedTargets.length === 0;

  const [status, setStatus] = useState<string>(currentStatus);
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  const [autoRecordDisbursement, setAutoRecordDisbursement] = useState<boolean>(true);

  useEffect(() => {
    if (application) {
      const normalized =
        application.status === 'UNDER_REVIEW' ? 'SURVEY_IN_PROGRESS' : application.status;
      setStatus(normalized || 'SUBMITTED');
      setApprovalNotes(application.approvalNotes || '');
      setAutoRecordDisbursement(true);
    }
  }, [application]);

  const updateMutation = useMutation({
    mutationFn: () =>
      financingApi.updateStatus(application.id, {
        status,
        approvalNotes: approvalNotes.trim() || undefined,
        autoRecordDisbursement: status === 'DISBURSED' ? autoRecordDisbursement : false,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['financing-applications'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      toast.success(
        res.message || 'Status aplikasi leasing berhasil diperbarui.',
        'Pembaruan Berhasil'
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Gagal memperbarui status pembiayaan.',
        'Pembaruan Gagal'
      );
    },
  });

  if (!application) return null;

  const so = application.salesOrder;
  const hasStatusChanged = status !== currentStatus && !isTerminal;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!hasStatusChanged || updateMutation.isPending) return;
    updateMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg overflow-hidden border bg-card flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
            <ArrowRightCircle className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Perbarui Status Aplikasi Leasing</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kelola tahapan siklus kredit pembiayaan dari Purchase Order hingga pencairan dana.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="p-4 rounded-xl bg-stone-50 border border-border text-xs font-mono space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Lembaga Pembiayaan:</span>
                <span className="font-semibold text-foreground">{application.leasingProviderName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Target Sales Order:</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {so?.orderNumber || `#SO-${application.salesOrderId}`}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Pelanggan:</span>
                <span className="font-semibold text-foreground">{so?.customer?.fullName || '-'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Pokok Dibiayai:</span>
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {formatRupiah(application.financedAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Tenor / Cicilan:</span>
                <span className="text-foreground tabular-nums">
                  {application.tenorMonths} Bulan &bull; {formatRupiah(application.estimatedMonthlyCost)}/bln
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Status Tahapan Leasing</Label>
              <Select
                disabled={isTerminal || updateMutation.isPending}
                value={status}
                onValueChange={setStatus}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih Status Tujuan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={currentStatus} disabled className="text-xs">
                    Status Saat Ini: {currentStatus}
                  </SelectItem>
                  {allowedTargets.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {status === 'DISBURSED' && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={autoRecordDisbursement}
                    onCheckedChange={(checked) => setAutoRecordDisbursement(Boolean(checked))}
                    className="mt-0.5"
                    disabled={updateMutation.isPending}
                  />
                  <div className="space-y-0.5">
                    <span className="font-semibold text-foreground block">
                      Otomatis Catat Setoran LEASING_DISBURSEMENT
                    </span>
                    <span className="text-xs text-muted-foreground block">
                      Sistem langsung mencatat transaksi kas masuk terverifikasi senilai{' '}
                      <strong className="text-foreground tabular-nums">
                        {formatRupiah(application.financedAmount)}
                      </strong>{' '}
                      ke rekening giro dealer secara atomik.
                    </span>
                  </div>
                </label>
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Nomor PO Leasing &amp; Catatan Tambahan
              </Label>
              <Textarea
                placeholder="Mis. PO BCA Finance terbit No: PO-BCAF-998231..."
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="min-h-[75px]"
                disabled={isTerminal || updateMutation.isPending}
              />
            </div>
          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={updateMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={updateMutation.isPending || !hasStatusChanged}>
              {updateMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              )}
              <span>{updateMutation.isPending ? 'Menyimpan...' : 'Simpan Status'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
