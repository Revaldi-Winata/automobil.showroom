import React, { useState } from 'react';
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
import { ArrowRight, Car, Loader2, ShieldCheck } from 'lucide-react';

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
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');

  const approveMutation = useMutation({
    mutationFn: (approved: boolean) =>
      tradeInApi.approveAppraisal(tradeIn.id, {
        approved,
        notes: notes.trim() || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['trade-in-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-master'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['inbound-procurements'] });
      toast.success(res.message || 'Status taksiran tukar tambah berhasil diperbarui.', 'Appraisal Diproses');
      onClose();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Terjadi kesalahan sistem.', 'Gagal Memproses Appraisal');
    },
  });

  if (!tradeIn) return null;

  const so = tradeIn.salesOrder || tradeIn.sales_order;
  const brand = tradeIn.vehicleBrand || tradeIn.vehicle_brand || '';
  const model = tradeIn.vehicleModel || tradeIn.vehicle_model || '';
  const year = tradeIn.manufactureYear || tradeIn.manufacture_year || '';
  const plate = tradeIn.licensePlate || tradeIn.license_plate || '-';
  const odometer = Number(tradeIn.odometerReading ?? tradeIn.odometer_reading ?? 0);
  const appraisedVal = Number(tradeIn.appraisedValue ?? tradeIn.appraised_value ?? 0);
  const currentOutstanding = Number(so?.outstandingBalance ?? so?.outstanding_balance ?? 0);
  const projectedOutstanding = Math.max(0, currentOutstanding - appraisedVal);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px] overflow-hidden border border-border bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
            <span>Persetujuan Nilai Appraisal Trade-In</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Otorisasi manajerial penetapan nilai taksiran dan pemotongan saldo tagihan SPK.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="p-4 rounded-xl bg-stone-50 border border-border space-y-2 text-xs">
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Unit Tukar Tambah:</span>
                <span className="font-semibold text-foreground">
                  {brand} {model} ({year})
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">No. Polisi &amp; Odometer:</span>
                <span className="font-mono font-medium tabular-nums text-foreground">
                  {plate} &bull; {odometer.toLocaleString('id-ID')} KM
                </span>
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-muted-foreground">Target SPK / Pelanggan:</span>
                <span className="font-mono font-semibold text-foreground">
                  {so?.orderNumber || so?.order_number || '-'} &bull;{' '}
                  {so?.customer?.fullName || so?.customer?.full_name || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border text-sm">
                <span className="font-medium text-foreground">Nilai Taksiran Appraisal:</span>
                <span className="font-semibold font-mono tabular-nums text-emerald-700">
                  Rp {appraisedVal.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-2">
              <span className="font-semibold block text-emerald-900">
                Simulasi Pemotongan Tagihan SPK #{so?.orderNumber || so?.order_number || '-'}:
              </span>
              <div className="grid grid-cols-3 items-center text-center gap-1 font-mono tabular-nums">
                <div className="bg-card p-2 rounded-lg border border-emerald-100">
                  <span className="text-[10px] text-muted-foreground block font-sans">Sisa Saldo Awal</span>
                  <span className="font-semibold text-foreground text-[11px]">
                    Rp {currentOutstanding.toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-center text-emerald-600">
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div className="bg-card p-2 rounded-lg border border-emerald-200">
                  <span className="text-[10px] text-emerald-700 block font-sans font-medium">Sisa Setelah Kredit</span>
                  <span className="font-semibold text-emerald-700 text-[11px]">
                    Rp {projectedOutstanding.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-2.5 text-xs text-blue-900">
              <Car className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="leading-relaxed">
                Persetujuan ini otomatis menerbitkan tiket pengadaan inbound di <strong>Modul 01 (Pengadaan Unit)</strong>{' '}
                berkategori <strong>USED_TRADE_IN</strong> secara atomik.
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Catatan Otorisasi Manajer (Opsional)</Label>
              <Textarea
                placeholder="cth. Disetujui sesuai inspeksi teknis lapangan dan kelengkapan dokumen BPKB/STNK asli..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-lg border-border text-xs min-h-[64px] bg-background"
              />
            </div>
          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg sm:mr-auto"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(false)}
              className="rounded-lg"
            >
              {approveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />}
              <span>Tolak Taksiran</span>
            </Button>
            <Button
              type="button"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate(true)}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {approveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />}
              <span>Setujui &amp; Potong SPK</span>
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
