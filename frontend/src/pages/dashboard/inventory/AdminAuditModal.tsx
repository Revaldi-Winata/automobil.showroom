import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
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

  const [result, setResult] = useState<AdminCheckResult>('PASSED');
  const [notes, setNotes] = useState(
    stage === 'STAGE_1_PRE_ARRIVAL'
      ? 'Faktur asli, BPKB fisik, dan nomor identitas kendaraan terverifikasi cocok terhadap database Samsat & Kepolisian tanpa riwayat pidana.'
      : 'Fisik nomor rangka pada apron mesin dan plat kaleng STNK telah dicocokkan langsung saat mobil turun di bay.'
  );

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
      queryClient.invalidateQueries({ queryKey: ['procurement-detail', procurement?.id] });
      onOpenChange(false);
      alert('Audit administrasi dokumen berhasil diserahkan!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal menyimpan hasil audit dokumen.');
    },
  });

  if (!procurement) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[20px] p-6 shadow-xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-[10px] uppercase">
              {stage === 'STAGE_1_PRE_ARRIVAL' ? 'Audit Dokumen Tahap 1 (Pra-Kedatangan)' : 'Audit Dokumen Tahap 2 (Pasca-Tiba)'}
            </Badge>
          </div>
          <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <FileCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Verifikasi Dokumen #{procurement.ticketNumber}
          </DialogTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
              <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-white dark:bg-zinc-900">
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
              className="text-xs rounded-[10px] mt-1 bg-white dark:bg-zinc-900"
              placeholder="Jelaskan kondisi berkas, status BPKB, masa pajak, dan keabsahan identitas..."
              required
            />
          </div>

          <div className="p-3 rounded-[12px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Pencatatan ini terekam permanen dalam audit trail Two-Man Rule sistem dengan identitas akun Anda sebagai verifikator kantor.
            </span>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[12px] h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[12px] h-9 text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
            >
              {mutation.isPending ? 'Menyimpan...' : 'Simpan Hasil Audit'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
