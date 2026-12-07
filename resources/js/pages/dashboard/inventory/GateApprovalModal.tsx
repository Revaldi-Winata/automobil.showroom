import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { VehicleProcurementItem, VehicleStatus } from '../../../types/vehicle';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { NumericInput } from '../../../components/ui/numeric-input';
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
  const { toast } = useToast();

  const [sellingPrice, setSellingPrice] = useState<number>(procurement?.targetSellingPrice || 0);
  const [yardSlotLocation, setYardSlotLocation] = useState<string>('Hall Utama - Display Slot A1');
  const [initialStatus, setInitialStatus] = useState<VehicleStatus>('AVAILABLE');
  const [approvalNotes, setApprovalNotes] = useState<string>(
    'Persetujuan disahkan: Dokumen administrasi lengkap, lolos uji fisik 150-titik, unit resmi diterbitkan ke katalog showroom.'
  );

  const [isRejectMode, setIsRejectMode] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState<boolean>(false);

  const defaultApprovalNotes = 'Persetujuan disahkan: Dokumen administrasi lengkap, lolos uji fisik 150-titik, unit resmi diterbitkan ke katalog showroom.';
  const defaultSlot = 'Hall Utama - Display Slot A1';

  const isFormDirty =
    (procurement && Number(sellingPrice) !== Number(procurement.targetSellingPrice)) ||
    yardSlotLocation !== defaultSlot ||
    approvalNotes !== defaultApprovalNotes ||
    rejectionReason.trim().length > 0;

  const handleModalCloseAttempt = (nextOpen: boolean) => {
    if (!nextOpen && isFormDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    onOpenChange(nextOpen);
  };

  const { data: detailData } = useQuery({
    queryKey: ['procurement-detail', procurement?.id],
    queryFn: () => procurementApi.getProcurementById(procurement!.id),
    enabled: Boolean(open && procurement?.id),
  });

  const inboundPhotos: any[] = detailData?.data?.photos || detailData?.photos || [];

  React.useEffect(() => {
    if (procurement) {
      const p: any = procurement;
      setSellingPrice(Number(p.target_selling_price ?? p.targetSellingPrice ?? 0));
    }
  }, [procurement]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['procurements'] });
    queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
    queryClient.invalidateQueries({ queryKey: ['inspections-list'] });
    queryClient.invalidateQueries({ queryKey: ['approvals-list'] });
    queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
    queryClient.invalidateQueries({ queryKey: ['vehicles'] });
  };

  const handleMutationError = (err: any, fallback: string) => {
    const status = err.response?.status;
    if (status === 403) {
      toast.error('Akses ditolak');
      return;
    }
    if (status === 404) {
      toast.error('Data tidak ditemukan');
      onOpenChange(false);
      invalidateAll();
      return;
    }
    if (status === 400) {
      toast.error(err.response?.data?.message || 'Tiket sudah diproses sebelumnya');
      onOpenChange(false);
      invalidateAll();
      return;
    }
    toast.error(err.response?.data?.message || fallback);
  };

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
      invalidateAll();
      onOpenChange(false);
      toast.success('Unit kendaraan resmi disahkan dan diterbitkan ke Stok Showroom!');
    },
    onError: (err: any) => handleMutationError(err, 'Gagal mengesahkan pengadaan unit.'),
  });

  const rejectMutation = useMutation({
    mutationFn: () => {
      if (!procurement) throw new Error('No procurement selected');
      return procurementApi.rejectProcurement(procurement.id, {
        rejectionReason,
      });
    },
    onSuccess: () => {
      invalidateAll();
      onOpenChange(false);
      toast.success('Pengadaan unit berhasil ditolak.');
    },
    onError: (err: any) => handleMutationError(err, 'Gagal menolak pengadaan.'),
  });

  if (!procurement) return null;
  const p: any = procurement;
  const ticketNumber = p.ticket_number ?? p.ticketNumber;
  const brandName = p.variant?.model?.brand?.name ?? p.brandName ?? '';
  const modelName = p.variant?.model?.name ?? p.modelName ?? '';
  const purchaseCost = Number(p.purchase_cost ?? p.purchaseCost ?? 0);
  const estimatedRepairCost = Number(p.estimated_repair_cost ?? p.estimatedRepairCost ?? 0);
  const hasDiscrepancy = Boolean(p.has_discrepancy ?? p.hasDiscrepancy);
  const arrivalDiscrepancyNotes = p.arrival_discrepancy_notes ?? p.arrivalDiscrepancyNotes;
  const inspectionGrade =
    detailData?.data?.inspection_order?.overall_grade ??
    detailData?.inspectionOrder?.overallGrade ??
    p.inspection_order?.overall_grade ??
    p.latestInspectionGrade;

  return (
    <>
      <Dialog open={open} onOpenChange={handleModalCloseAttempt}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto bg-white border-border/80 rounded-lg p-5 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold tracking-tight text-stone-900 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Persetujuan Masuk Inventaris Showroom
          </DialogTitle>
          <p className="text-xs text-stone-500">
            Tiket #{ticketNumber} – {brandName} {modelName} ({procurement.vin})
          </p>
        </DialogHeader>

        {isRejectMode ? (
          <div className="space-y-4 pt-2">
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-xs text-rose-700  flex items-center gap-2">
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
                className="text-xs rounded-lg mt-1 bg-background border-border/80"
                required
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsRejectMode(false)}
                className="rounded-lg h-9 text-xs"
              >
                Kembali ke Form Persetujuan
              </Button>
              <Button
                type="button"
                onClick={() => rejectMutation.mutate()}
                disabled={rejectMutation.isPending || !rejectionReason.trim()}
                className="rounded-lg h-9 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
              >
                {rejectMutation.isPending ? 'Menyimpan...' : 'Tolak Pengadaan'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (Number(sellingPrice) < purchaseCost) {
                toast.error('Harga penawaran tidak boleh lebih rendah dari modal beli riil (HPP)!');
                return;
              }
              approveMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            {/* Quick Audit Summary Card */}
            <div className="p-3 bg-stone-50 border border-border/80 rounded-lg text-xs space-y-2">
              <div className="flex justify-between items-center text-stone-600">
                <span>Modal Beli Riil (HPP):</span>
                <span className="font-mono font-bold text-stone-900">
                  Rp {purchaseCost.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between items-center text-stone-600">
                <span>Estimasi Biaya Rekondisi:</span>
                <span className="font-mono text-stone-900">
                  Rp {estimatedRepairCost.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex justify-between items-center text-stone-600">
                <span>Predikat Uji Fisik Lapangan:</span>
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-mono text-[10px] font-bold rounded-md select-text">
                  {inspectionGrade || 'BELUM DIINSPEKSI'}
                </Badge>
              </div>
              {hasDiscrepancy && (
                <div className="p-2 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  <strong>Catatan Selisih Kedatangan:</strong> {arrivalDiscrepancyNotes || 'Ada perbedaan data saat kedatangan.'}
                </div>
              )}
            </div>

            {/* Inspection Evidence Photos */}
            {inboundPhotos.length > 0 && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-800">
                  Bukti Foto Hasil Inspeksi ({inboundPhotos.length})
                </Label>
                <div className="grid grid-cols-4 gap-2 max-h-36 overflow-y-auto p-1">
                  {inboundPhotos.map((p: any) => (
                    <div key={p.id} className="relative rounded-lg overflow-hidden border border-border/80 bg-stone-100 aspect-video">
                      <img src={p.photoUrl || p.photo_url} alt={p.photoAngle || 'Foto'} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Harga Penawaran Resmi OTR (IDR)</Label>
                <NumericInput
                  value={sellingPrice}
                  onValueChange={(val) => setSellingPrice(Number(val) || 0)}
                  className="mt-1 font-bold"
                  required
                />
                {Number(sellingPrice) < purchaseCost && (
                  <p className="text-xs text-rose-500 font-medium mt-1">
                    Harga penawaran di bawah HPP (Rp {purchaseCost.toLocaleString('id-ID')}).
                  </p>
                )}
              </div>

              <div>
                <Label className="text-xs">Status Fisik Awal</Label>
                <Select
                  value={initialStatus}
                  onValueChange={(val) => setInitialStatus(val as VehicleStatus)}
                >
                  <SelectTrigger className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80">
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
                className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                required
              />
            </div>

            <div>
              <Label className="text-xs">Catatan Keputusan Pimpinan</Label>
              <Textarea
                rows={2}
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="text-xs rounded-lg mt-1 bg-background border-border/80"
              />
            </div>

            <div className="flex justify-between items-center pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsRejectMode(true)}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50  rounded-lg"
              >
                Tolak Pengadaan
              </Button>

              <div className="flex gap-2">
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
                  disabled={approveMutation.isPending || Number(sellingPrice) < purchaseCost}
                  className="rounded-lg h-9 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {approveMutation.isPending ? 'Menyimpan...' : 'Setujui & Terbitkan'}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>

    <Dialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
      <DialogContent className="max-w-sm bg-white border border-border/80 rounded-lg p-5 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-stone-900">Batalkan Keputusan?</DialogTitle>
          <p className="text-xs text-muted-foreground pt-1">
            Anda sudah mengubah nominal OTR atau catatan keputusan. Yakin ingin menutup tanpa menyimpan?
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
              setRejectionReason('');
              setIsRejectMode(false);
              setYardSlotLocation(defaultSlot);
              setApprovalNotes(defaultApprovalNotes);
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
