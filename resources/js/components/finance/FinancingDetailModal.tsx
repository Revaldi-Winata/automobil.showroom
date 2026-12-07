import React from 'react';
import { Building2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

interface FinancingDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: any;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
};

const getVehicleFullName = (v?: any) => {
  if (!v) return '-';
  const brand = v.variant?.model?.brand?.name || '';
  const model = v.variant?.model?.name || '';
  const variant = v.variant?.name || '';
  return `${brand} ${model} ${variant}`.trim() || '-';
};

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'SUBMITTED':
      return <Badge variant="secondary">Diajukan</Badge>;
    case 'SURVEY_IN_PROGRESS':
    case 'UNDER_REVIEW':
      return <Badge variant="warning">Survei</Badge>;
    case 'APPROVED':
      return <Badge variant="info">Disetujui</Badge>;
    case 'DISBURSED':
      return <Badge variant="success">Dana Cair</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive">Ditolak</Badge>;
    case 'CANCELLED':
      return <Badge variant="outline">Dibatalkan</Badge>;
    default:
      return <Badge variant="outline">{status || '-'}</Badge>;
  }
};

export const FinancingDetailModal: React.FC<FinancingDetailModalProps> = ({
  isOpen,
  onClose,
  application,
}) => {
  if (!application) return null;

  const so = application.salesOrder;
  const vehicle = so?.vehicle;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg overflow-hidden border bg-card flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
            <Building2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Detail Aplikasi Leasing</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Ringkasan lengkap pengajuan kredit SPK, unit kendaraan, dan rincian angsuran.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-border">
            <div>
              <span className="text-muted-foreground block">No. SPK</span>
              <span className="font-mono font-semibold text-sm text-foreground tabular-nums select-text">
                {so?.orderNumber || `#SO-${application.salesOrderId}`}
              </span>
            </div>
            {getStatusBadge(application.status)}
          </div>

          <div className="p-3.5 rounded-xl border border-border space-y-2">
            <div className="text-xs font-semibold text-foreground">Informasi Pelanggan &amp; Unit</div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Pelanggan</span>
              <span className="font-medium text-foreground text-right">
                {so?.customer?.fullName || '-'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">No. Telepon</span>
              <span className="font-mono tabular-nums text-foreground">
                {so?.customer?.phone || '-'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Unit Kendaraan</span>
              <span className="font-medium text-foreground text-right">
                {getVehicleFullName(vehicle)}
              </span>
            </div>
            {vehicle?.vin && (
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Nomor Rangka (VIN)</span>
                <span className="font-mono tabular-nums text-foreground select-text">
                  {vehicle.vin}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Harga OTR SPK</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatRupiah(so?.totalOrderPrice)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border space-y-2">
            <div className="text-xs font-semibold text-foreground">Rincian Pembiayaan</div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Mitra Lembaga Leasing</span>
              <span className="font-semibold text-foreground">{application.leasingProviderName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Uang Muka (DP)</span>
              <span className="font-mono tabular-nums text-foreground">
                {formatRupiah(application.downPayment)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Pokok Pembiayaan</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {formatRupiah(application.financedAmount)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Tenor / Bunga Flat</span>
              <span className="font-mono tabular-nums text-foreground">
                {application.tenorMonths} Bulan &bull; {application.annualInterestRate}% / thn
              </span>
            </div>
            <div className="flex justify-between gap-2 pt-1 border-t border-border">
              <span className="text-muted-foreground">Estimasi Cicilan / Bulan</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-700">
                {formatRupiah(application.estimatedMonthlyCost)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-border space-y-2">
            <div className="text-xs font-semibold text-foreground">Catatan / Nomor PO</div>
            <p className="text-xs text-muted-foreground whitespace-pre-line select-text">
              {application.approvalNotes || 'Belum ada catatan atau nomor PO.'}
            </p>
            <div className="pt-2 border-t border-border grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div>
                <span className="block">Diajukan pada</span>
                <span className="font-mono text-foreground">{formatDateTime(application.createdAt)}</span>
              </div>
              <div>
                <span className="block">Pembaruan terakhir</span>
                <span className="font-mono text-foreground">{formatDateTime(application.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
