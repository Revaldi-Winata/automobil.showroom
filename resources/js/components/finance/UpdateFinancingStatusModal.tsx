import React, { useState, useEffect } from 'react';
import { useToast } from '../../context/ToastContext';
import { financingApi } from '../../services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import { Checkbox } from '../ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Building2, ArrowRightCircle } from 'lucide-react';

interface UpdateFinancingStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: any;
}

export const UpdateFinancingStatusModal: React.FC<UpdateFinancingStatusModalProps> = ({
  isOpen,
  onClose,
  application,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<string>('SURVEY_IN_PROGRESS');
  const [approvalNotes, setApprovalNotes] = useState<string>('');
  const [autoRecordDisbursement, setAutoRecordDisbursement] = useState<boolean>(true);

  useEffect(() => {
    if (application) {
      setStatus(application.status || 'SURVEY_IN_PROGRESS');
      setApprovalNotes(application.approvalNotes || '');
    }
  }, [application]);

  const updateMutation = useMutation({
    mutationFn: () =>
      financingApi.updateStatus(application.id, {
        status,
        approvalNotes: approvalNotes || undefined,
        autoRecordDisbursement: status === 'DISBURSED' ? autoRecordDisbursement : false,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['financing-applications'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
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

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateMutation.mutate();
  };

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-muted/30 border-b border-border/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center text-foreground shrink-0">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold tracking-tight text-foreground font-heading">
                Perbarui Status Aplikasi Leasing
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Kelola tahapan siklus kredit pembiayaan dari Purchase Order hingga pencairan dana.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Ringkasan Aplikasi */}
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono space-y-2">
            <div className="flex justify-between">
              <span className="text-zinc-500">Lembaga Pembiayaan:</span>
              <span className="font-bold text-zinc-900">{application.leasingProviderName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Target Sales Order:</span>
              <span className="font-bold text-zinc-900">
                {so?.orderNumber || `#SO-${application.salesOrderId}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Pelanggan:</span>
              <span className="font-bold text-zinc-900">{so?.customer?.fullName || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Pokok Dibiayai:</span>
              <span className="font-bold text-emerald-700">
                {formatRupiah(application.financedAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Tenor / Cicilan:</span>
              <span className="text-zinc-800">
                {application.tenorMonths} Bulan &bull; {formatRupiah(application.estimatedMonthlyCost)}/bln
              </span>
            </div>
          </div>

          {/* Pilihan Status Pipeline */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Status Tahapan Leasing</Label>
            <Select value={status} onValueChange={(val) => setStatus(val)}>
              <SelectTrigger className="w-full h-10 rounded-lg text-xs border-zinc-200 bg-white">
                <SelectValue placeholder="Pilih Status Leasing" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SUBMITTED" className="text-xs">
                  SUBMITTED - Berkas Diajukan ke Leasing
                </SelectItem>
                <SelectItem value="SURVEY_IN_PROGRESS" className="text-xs">
                  SURVEY_IN_PROGRESS - Analisis Kredit & Survei Lapangan
                </SelectItem>
                <SelectItem value="APPROVED" className="text-xs">
                  APPROVED - Disetujui (Purchase Order Leasing Terbit)
                </SelectItem>
                <SelectItem value="REJECTED" className="text-xs">
                  REJECTED - Pengajuan Kredit Ditolak
                </SelectItem>
                <SelectItem value="DISBURSED" className="text-xs">
                  DISBURSED - Dana Pokok Cair ke Rekening Giro Dealer
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Opsi Otomasi Pencatatan Kas Masuk saat DISBURSED */}
          {status === 'DISBURSED' && (
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2 text-xs">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <Checkbox
                  checked={autoRecordDisbursement}
                  onCheckedChange={(checked) => setAutoRecordDisbursement(Boolean(checked))}
                  className="mt-0.5"
                />
                <div>
                  <span className="font-bold text-zinc-900 block">
                    Otomatis Catat Setoran LEASING_DISBURSEMENT
                  </span>
                  <span className="text-[11px] text-zinc-600 block">
                    Sistem akan langsung membuat transaksi kas masuk terverifikasi senilai{' '}
                    <strong>{formatRupiah(application.financedAmount)}</strong> ke rekening giro dealer untuk
                    mengurangi sisa tagihan SPK secara atomik.
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Catatan Verifikator */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Nomor PO Leasing & Catatan Tambahan</Label>
            <Textarea
              placeholder="e.g. PO BCA Finance terbit No: PO-BCAF-998231. Tim analis telah konfirmasi kliring dana..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              className="rounded-lg text-xs min-h-[75px] border-zinc-200 bg-white"
            />
          </div>

          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border/80 shrink-0 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg text-xs h-9 border-border"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
            >
              <ArrowRightCircle className="h-4 w-4" />
              <span>Simpan Status</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
