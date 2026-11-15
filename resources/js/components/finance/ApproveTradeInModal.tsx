import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { tradeInApi } from '../../services/api';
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
import { ShieldCheck, CheckCircle2, XCircle, AlertCircle, ArrowRight, Car } from 'lucide-react';

interface ApproveTradeInModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeIn: any;
}

export const ApproveTradeInModal: React.FC<ApproveTradeInModalProps> = ({
  isOpen,
  onClose,
  tradeIn,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');

  const approveMutation = useMutation({
    mutationFn: (approved: boolean) =>
      tradeInApi.approveAppraisal(tradeIn.id, {
        approved,
        notes: notes || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['trade-in-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['inbound-procurements'] });
      toast.success(
        res.message || 'Status trade-in telah diperbarui.',
        'Appraisal Berhasil Diproses'
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Memproses Appraisal'
      );
    },
  });

  if (!tradeIn) return null;

  const so = tradeIn.salesOrder || tradeIn.sales_order;
  const appraisedVal = Number(tradeIn.appraisedValue ?? tradeIn.appraised_value ?? 0);
  const currentOutstanding = Number(so?.outstandingBalance ?? so?.outstanding_balance ?? 0);
  const projectedOutstanding = Math.max(0, currentOutstanding - appraisedVal);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px] p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-muted/30 border-b border-border/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold tracking-tight text-foreground font-heading">
                Persetujuan Nilai Appraisal Trade-In
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Otorisasi manajerial penetapan nilai taksiran dan pemotongan tagihan SPK.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Ringkasan Mobil Lama */}
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Unit Tukar Tambah:</span>
              <span className="font-semibold text-zinc-900">
                {tradeIn.vehicleBrand} {tradeIn.vehicleModel} ({tradeIn.manufactureYear})
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">No. Plat & Odometer:</span>
              <span className="font-mono font-medium text-zinc-900">
                {tradeIn.licensePlate} &bull; {Number(tradeIn.odometerReading).toLocaleString('id-ID')} KM
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500">Target SPK / Pelanggan:</span>
              <span className="font-mono font-semibold text-zinc-900">
                {so?.orderNumber} &bull; {so?.customer?.fullName}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-zinc-200 text-sm">
              <span className="font-medium text-zinc-700">Taksiran Nilai Appraisal:</span>
              <span className="font-bold font-mono text-emerald-700">
                Rp {appraisedVal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {/* Simulasi Rekonsiliasi Finansial */}
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-950 space-y-2">
            <span className="font-semibold block text-emerald-900">
              Simulasi Rekonsiliasi Tagihan SPK #{so?.orderNumber}:
            </span>
            <div className="grid grid-cols-3 items-center text-center gap-1 font-mono">
              <div className="bg-white p-2 rounded border border-emerald-100">
                <span className="text-[10px] text-zinc-500 block">Sisa Saldo Awal</span>
                <span className="font-semibold text-zinc-800 text-[11px]">
                  Rp {currentOutstanding.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-center text-emerald-600">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="bg-white p-2 rounded border border-emerald-200">
                <span className="text-[10px] text-emerald-700 block font-sans font-medium">Sisa Setelah Kredit</span>
                <span className="font-bold text-emerald-700 text-[11px]">
                  Rp {projectedOutstanding.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Alert Bridging Modul 01 */}
          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/60 flex items-start gap-2.5 text-xs text-blue-900">
            <Car className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Persetujuan ini secara otomatis akan menerbitkan tiket pengadaan inbound di <strong>Modul 01 (Inventaris Mobil)</strong> berkategori <strong>USED_TRADE_IN</strong> agar unit dapat segera dijadwalkan masuk salon poles dan rekondisi bengkel.
            </div>
          </div>

          {/* Catatan Manager */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Catatan Otorisasi Manager</Label>
            <Textarea
              placeholder="e.g. Disetujui sesuai inspeksi teknis lapangan dan kelengkapan dokumen BPKB/STNK asli..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-lg border-zinc-200 text-xs min-h-[64px] bg-white"
            />
          </div>

          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border/80 shrink-0 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg text-xs h-9 font-medium border-border text-foreground hover:bg-muted/50 sm:mr-auto"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(false)}
              className="rounded-lg text-xs h-9 font-medium bg-rose-600 hover:bg-rose-700 text-white gap-1.5"
            >
              <XCircle className="h-4 w-4" />
              <span>Tolak Appraisal</span>
            </Button>
            <Button
              type="button"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(true)}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Setujui & Terbitkan Tiket Modul 01</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
