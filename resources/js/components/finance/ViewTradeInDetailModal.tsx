import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Car,
  DollarSign,
  ExternalLink,
  FileText,
  Gauge,
  Hash,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { tradeInApi } from '../../services/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

interface ViewTradeInDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeIn: any;
  onOpenApprove?: (tradeIn: any) => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'ACCEPTED':
      return <Badge variant="success">Disetujui</Badge>;
    case 'APPRAISED':
      return <Badge variant="info">Sudah Ditaksir</Badge>;
    case 'PENDING_INSPECTION':
      return <Badge variant="warning">Menunggu Inspeksi</Badge>;
    case 'REJECTED':
      return <Badge variant="destructive">Ditolak</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

export const ViewTradeInDetailModal: React.FC<ViewTradeInDetailModalProps> = ({
  isOpen,
  onClose,
  tradeIn,
  onOpenApprove,
}) => {
  const { user } = useAuth();

  const needsDetailFetch = Boolean(
    isOpen && tradeIn?.id && !(tradeIn?.salesOrder || tradeIn?.sales_order)?.customer
  );

  const {
    data: detailRes,
    isLoading: isDetailLoading,
    isError: isDetailError,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ['trade-in-detail', tradeIn?.id],
    queryFn: () => tradeInApi.getAppraisalById(tradeIn.id),
    enabled: needsDetailFetch,
  });

  if (!tradeIn) return null;

  const record = detailRes?.data || tradeIn;
  const so = record.salesOrder || record.sales_order;
  const customer = so?.customer;
  const targetVehicle = so?.vehicle;
  const inbound = record.inboundProcurement || record.inbound_procurement;

  const brand = record.vehicleBrand || record.vehicle_brand || '-';
  const model = record.vehicleModel || record.vehicle_model || '';
  const year = record.manufactureYear || record.manufacture_year || '-';
  const plate = record.licensePlate || record.license_plate || '-';
  const odometer = Number(record.odometerReading ?? record.odometer_reading ?? 0);
  const condition = record.overallCondition || record.overall_condition || 'Terawat';
  const report = record.inspectionReport || record.inspection_report;
  const appraisedValue = record.appraisedValue ?? record.appraised_value ?? 0;

  const isManagerOrAdmin = user?.role === 'ADMIN' || user?.role === 'MANAGEMENT';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl overflow-hidden border border-border bg-card flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
                <Car className="h-4 w-4 text-flush-orange-600 shrink-0" strokeWidth={1.75} />
                <span>Lembar Valuasi Tukar Tambah</span>
                <span className="text-xs font-mono font-medium text-muted-foreground">#{record.id}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Dokumentasi taksiran unit mobil lama konsumen dan rekonsiliasi SPK.
              </DialogDescription>
            </div>
            <div>{getStatusBadge(record.status)}</div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {isDetailLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="h-6 w-full rounded bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : isDetailError ? (
            <div className="p-6 rounded-xl border border-rose-200 bg-rose-50 text-center space-y-2">
              <p className="text-xs text-rose-700 font-medium">Gagal memuat rincian taksiran tukar tambah.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetchDetail()}>
                Coba Lagi
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
                  <Tag className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                  <span>Identitas &amp; Spesifikasi Mobil Lama</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                    <span className="text-muted-foreground text-[11px] block">Merek Kendaraan</span>
                    <span className="font-semibold text-foreground mt-0.5 block">{brand}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                    <span className="text-muted-foreground text-[11px] block">Model &amp; Varian</span>
                    <span className="font-semibold text-foreground mt-0.5 block">{model || '-'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                    <span className="text-muted-foreground text-[11px] block">Tahun Pembuatan</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground mt-0.5 flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-stone-400" strokeWidth={1.75} />
                      {year}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100">
                    <span className="text-muted-foreground text-[11px] block">Nomor Polisi</span>
                    <span className="font-mono font-semibold text-foreground mt-0.5 block">{plate}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="text-muted-foreground text-[11px] block">Jarak Tempuh Odometer</span>
                      <span className="font-mono font-semibold tabular-nums text-foreground mt-0.5 block">
                        {odometer.toLocaleString('id-ID')} KM
                      </span>
                    </div>
                    <Gauge className="h-4 w-4 text-stone-400" strokeWidth={1.75} />
                  </div>

                  <div className="p-2.5 rounded-lg bg-stone-50 border border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="text-muted-foreground text-[11px] block">Kondisi Umum</span>
                      <span className="font-semibold text-foreground mt-0.5 block">{condition}</span>
                    </div>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
                  <FileText className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                  <span>Laporan Teknis Lapangan</span>
                </div>

                <div className="p-3.5 rounded-lg bg-stone-50 border border-border text-xs text-stone-700 leading-relaxed font-mono whitespace-pre-wrap">
                  {report || 'Tidak ada catatan khusus inspeksi bodi dan mesin lapangan.'}
                </div>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground uppercase tracking-wider">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                    <span>Nilai Taksiran &amp; Rekonsiliasi SPK</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-muted-foreground block">Nilai Kompensasi</span>
                    <span className="text-base font-semibold font-mono tabular-nums text-emerald-700">
                      {formatRupiah(appraisedValue)}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-stone-50 border border-border space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Hash className="h-3.5 w-3.5 text-stone-400" strokeWidth={1.75} />
                      Target Sales Order (SPK):
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {so?.orderNumber || so?.order_number || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-stone-400" strokeWidth={1.75} />
                      Nama Konsumen:
                    </span>
                    <span className="font-semibold text-foreground">
                      {customer?.fullName || customer?.full_name || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Car className="h-3.5 w-3.5 text-stone-400" strokeWidth={1.75} />
                      Unit Mobil Baru Dipesan:
                    </span>
                    <span className="font-semibold text-foreground">
                      {targetVehicle
                        ? `${targetVehicle?.variant?.model?.brand?.name || ''} ${targetVehicle?.variant?.model?.name || ''} ${targetVehicle?.variant?.name || ''}`.trim() ||
                          '-'
                        : '-'}
                    </span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between items-center">
                    <span className="text-foreground font-medium">Sisa Piutang Tagihan SPK:</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      {formatRupiah(so?.outstandingBalance ?? so?.outstanding_balance)}
                    </span>
                  </div>
                </div>
              </div>

              {inbound && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-blue-900 uppercase tracking-wider">
                      <ShieldCheck className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
                      <span>Jalur Pengadaan Modul 01</span>
                    </div>
                    <Badge variant="info" className="font-mono">
                      {inbound.procurement_type || inbound.procurementType || 'USED_TRADE_IN'}
                    </Badge>
                  </div>

                  <div className="p-3 bg-card rounded-lg border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-muted-foreground text-[11px] block">Nomor Tiket Pengadaan Inbound:</span>
                      <span className="font-mono font-semibold text-blue-700 text-sm">
                        {inbound.ticket_number || inbound.ticketNumber}
                      </span>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Stage Saat Ini: <span className="font-semibold text-foreground">{inbound.stage}</span>
                      </p>
                    </div>
                    <Link to="/dashboard/inventory/procurement">
                      <Button size="sm" variant="outline" className="gap-1.5 rounded-lg">
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Buka Modul 01</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-between">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-lg">
            Tutup
          </Button>

          {record.status === 'APPRAISED' && isManagerOrAdmin && onOpenApprove && (
            <Button
              type="button"
              onClick={() => {
                onClose();
                onOpenApprove(record);
              }}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              Proses Persetujuan
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
