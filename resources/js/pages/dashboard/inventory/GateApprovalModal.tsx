import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleProcurementItem, VehicleStatus } from '../../../types/vehicle';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Badge } from '../../../components/ui/badge';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';

interface GateApprovalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  procurement: VehicleProcurementItem | null;
}

export const GateApprovalModal: React.FC<GateApprovalModalProps> = ({
  open,
  onOpenChange,
  procurement,
}) => {
  const queryClient = useQueryClient();

  const [sellingPrice, setSellingPrice] = useState<number>(procurement?.targetSellingPrice || 0);
  const [yardSlotLocation, setYardSlotLocation] = useState<string>('Hall Utama - Display Slot A1');
  const [initialStatus, setInitialStatus] = useState<VehicleStatus>('AVAILABLE');
  const [approvalNotes, setApprovalNotes] = useState<string>(
    'Persetujuan disahkan: Dokumen administrasi lengkap, lolos uji fisik 150-titik, unit resmi diterbitkan ke katalog showroom.'
  );

  const [isRejectMode, setIsRejectMode] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');

  React.useEffect(() => {
    if (procurement) {
      setSellingPrice(Number(procurement.targetSellingPrice));
    }
  }, [procurement]);

  const approveMutation = useMutation({
    mutationFn: () => {
      if (!procurement) throw new Error('No procurement selected');
      return procurementApi.approveProcurement(procurement.id, {
        sellingPrice: Number(sellingPrice),
        yardSlotLocation,
        status: initialStatus,
        approvalNotes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      onOpenChange(false);
      alert('PENGESAHAN SUKSES: Unit kendaraan resmi diterbitkan ke tabel katalog inventaris showroom!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal mengesahkan pengadaan unit.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (!procurement) throw new Error('No procurement selected');
      return procurementApi.rejectProcurement(procurement.id, {
        rejectionReason,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      onOpenChange(false);
      alert('Pengadaan unit berhasil ditolak.');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal menolak pengadaan.');
    },
  });

  if (!procurement) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[20px] p-6 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            Persetujuan Masuk Inventaris Showroom
          </DialogTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Tiket #{procurement.ticketNumber} – {procurement.brandName} {procurement.modelName} ({procurement.vin})
          </p>
        </DialogHeader>

        {isRejectMode ? (
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-[10px] text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>Anda akan menolak pengadaan unit ini. Berkas akan ditandai REJECTED dan tidak diterbitkan ke inventaris showroom.</span>
            </div>

            <div>
              <Label className="text-xs">Alasan Penolakan Manajerial</Label>
              <Textarea
                rows={3}
                placeholder="Jelaskan alasan penolakan (misal: cacat sasis tidak sesuai standar, indikasi BPKB sengketa, dsb)..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="text-xs rounded-[8px] mt-1 bg-background border-border/80"
                required
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRejectMode(false)}
                className="rounded-[8px] h-9 text-xs"
              >
                Kembali ke Form Persetujuan
              </Button>
              <Button
                type="button"
                onClick={() => rejectMutation.mutate()}
                disabled={rejectMutation.isPending || !rejectionReason.trim()}
                className="rounded-[8px] h-9 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {rejectMutation.isPending ? 'Memproses...' : 'Konfirmasi Tolak Pengadaan'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (Number(sellingPrice) < Number(procurement.purchaseCost)) {
                alert('Harga penawaran tidak boleh lebih rendah dari modal beli riil (HPP)!');
                return;
              }
              approveMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            {/* Quick Audit Summary Card */}
            <div className="p-3 bg-background/80 border border-border/80 rounded-[12px] text-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                <span>Modal Beli Riil (HPP):</span>
                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  Rp {Number(procurement.purchaseCost || 0).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                <span>Estimasi Biaya Rekondisi:</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100">
                  Rp {Number(procurement.estimatedRepairCost || 0).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                <span>Predikat Uji Fisik Lapangan:</span>
                <Badge variant="outline" className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400 rounded-[4px]">
                  {procurement.latestInspectionGrade || 'LULUS UJI'}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Harga Penawaran Resmi OTR (IDR)</Label>
                <Input
                  type="number"
                  min={Number(procurement.purchaseCost || 0)}
                  step="1000000"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(Number(e.target.value))}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/80 font-mono font-bold"
                  required
                />
                {Number(sellingPrice) < Number(procurement.purchaseCost) && (
                  <p className="text-[11px] text-rose-500 font-medium mt-1">
                    Harga penawaran di bawah HPP (Rp {Number(procurement.purchaseCost).toLocaleString('id-ID')}).
                  </p>
                )}
              </div>

              <div>
                <Label className="text-xs">Status Fisik Awal</Label>
                <Select
                  value={initialStatus}
                  onValueChange={(val) => setInitialStatus(val as VehicleStatus)}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/80">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AVAILABLE">AVAILABLE (Langsung Siap Pajang / Jual)</SelectItem>
                    <SelectItem value="INACTIVE">INACTIVE (Masuk Bengkel Rekondisi Dulu)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-xs">Lokasi Slot Parkir Display Showroom</Label>
              <Input
                placeholder="Contoh: Hall Utama - Slot Display B2"
                value={yardSlotLocation}
                onChange={(e) => setYardSlotLocation(e.target.value)}
                className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/80"
                required
              />
            </div>

            <div>
              <Label className="text-xs">Catatan Keputusan Pimpinan</Label>
              <Textarea
                rows={2}
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="text-xs rounded-[8px] mt-1 bg-background border-border/80"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsRejectMode(true)}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-[8px]"
              >
                Tolak Pengadaan Unit
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="rounded-[8px] h-9 text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={approveMutation.isPending || Number(sellingPrice) < Number(procurement.purchaseCost)}
                  className="rounded-[8px] h-9 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {approveMutation.isPending ? 'Mengesahkan...' : 'Sahkan Masuk Inventaris'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
