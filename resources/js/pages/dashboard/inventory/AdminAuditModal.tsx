import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { AdminCheckStage, AdminCheckResult, VehicleProcurementItem } from '../../../types/vehicle';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Button } from '../../../components/ui/button';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Badge } from '../../../components/ui/badge';
import { FileCheck, ShieldCheck } from 'lucide-react';

interface AdminAuditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  procurement: VehicleProcurementItem | null;
  stage: AdminCheckStage;
}

export const AdminAuditModal: React.FC<AdminAuditModalProps> = ({
  open,
  onOpenChange,
  procurement,
  stage,
}) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const defaultNotes =
    stage === 'STAGE_1_PRE_ARRIVAL'
      ? 'Faktur asli, BPKB fisik, dan nomor identitas kendaraan terverifikasi cocok terhadap database Samsat & Kepolisian tanpa riwayat pidana.'
      : 'Fisik nomor rangka pada apron mesin dan plat kaleng STNK telah dicocokkan langsung saat mobil turun di bay.';

  const [result, setResult] = useState<AdminCheckResult>('PASSED');
  const [notes, setNotes] = useState(defaultNotes);

  const isFormDirty = notes.trim() !== defaultNotes.trim() || result !== 'PASSED';

  const handleModalCloseAttempt = (nextOpen: boolean) => {
    if (!nextOpen && isFormDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onOpenChange(nextOpen);
  };

  const mutation = useMutation({
    mutationFn: () => {
      if (!procurement) throw new Error('No procurement selected');
      return procurementApi.submitAdminAudit(procurement.id, {
        checkStage: stage,
        result,
        notes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['approvals-list'] });
      queryClient.invalidateQueries({ queryKey: ['procurement-detail', procurement?.id] });
      onOpenChange(false);
      toast.success('Verifikasi administrasi dokumen berhasil disimpan!');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menyimpan hasil audit dokumen.');
    },
  });

  if (!procurement) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleModalCloseAttempt}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto bg-white border-border/80 rounded-[14px] p-5 shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-[10px] uppercase select-text">
              Verifikasi Berkas Administrasi
            </Badge>
          </div>
          <DialogTitle className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-emerald-600" />
            Verifikasi Dokumen #{procurement.ticketNumber}
          </DialogTitle>
          <p className="text-xs text-zinc-500">
            Unit: {procurement.brandName} {procurement.modelName} ({procurement.vin})
          </p>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-4 pt-2"
        >
          <div>
            <Label className="text-xs">Hasil Verifikasi Administrasi</Label>
            <Select
              value={result}
              onValueChange={(val) => setResult(val as AdminCheckResult)}
            >
              <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-white dark:bg-zinc-900">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PASSED">Lolos Verifikasi (PASSED)</SelectItem>
                <SelectItem value="CONDITIONAL_HOLD">Tahan Sementara (Ada Berkas Kurang)</SelectItem>
                <SelectItem value="FAILED_REJECTED">Tolak / Gagal (Dokumen Bermasalah)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Rincian Catatan Verifikasi Auditor</Label>
            <Textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-xs rounded-[8px] mt-1 bg-white dark:bg-zinc-900"
              placeholder="Jelaskan kondisi berkas, status BPKB, masa pajak, dan keabsahan identitas..."
              required
            />
          </div>

          <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Pencatatan ini terekam permanen dalam audit trail verifikasi sistem dengan identitas akun Anda sebagai verifikator kantor.
            </span>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleModalCloseAttempt(false)}
              className="rounded-lg h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg h-9 text-xs font-semibold bg-primary text-primary-foreground"
            >
              {mutation.isPending ? 'Menyimpan...' : 'Simpan Hasil Audit'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
      <DialogContent className="max-w-sm bg-white border border-border/80 rounded-[14px] p-5 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-zinc-900">Batalkan Verifikasi Berkas?</DialogTitle>
          <p className="text-xs text-muted-foreground pt-1">
            Anda sudah mengubah catatan atau hasil verifikasi. Yakin ingin menutup tanpa menyimpan?
          </p>
        </DialogHeader>
        <DialogFooter className="gap-2 pt-3">
          <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDiscardOpen(false)} className="rounded-lg h-8 text-xs">
            Lanjut Edit
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setConfirmDiscardOpen(false);
              setNotes(defaultNotes);
              setResult('PASSED');
              onOpenChange(false);
            }}
            className="rounded-lg h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
          >
            Ya, Buang Perubahan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};
