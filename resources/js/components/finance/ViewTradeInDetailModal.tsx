import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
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
import {
  Car,
  FileText,
  DollarSign,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Gauge,
  Calendar,
  Tag,
  User,
  Hash,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface ViewTradeInDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  tradeIn: any;
  onOpenApprove?: (tradeIn: any) => void;
}

export const ViewTradeInDetailModal: React.FC<ViewTradeInDetailModalProps> = ({
  isOpen,
  onClose,
  tradeIn,
  onOpenApprove,
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();

  if (!tradeIn) return null;

  const so = tradeIn.salesOrder || tradeIn.sales_order;
  const customer = so?.customer;
  const targetVehicle = so?.vehicle;
  const inbound = tradeIn.inboundProcurement || tradeIn.inbound_procurement;

  const isManagerOrAdmin =
    user?.role === 'ADMIN' || user?.role === 'MANAGEMENT';

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACCEPTED':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold px-2.5 py-0.5">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            DISETUJUI (ACCEPTED)
          </Badge>
        );
      case 'APPRAISED':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold px-2.5 py-0.5">
            <Clock className="h-3.5 w-3.5 mr-1" />
            DITAKSIR (APPRAISED)
          </Badge>
        );
      case 'PENDING_INSPECTION':
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold px-2.5 py-0.5">
            <Clock className="h-3.5 w-3.5 mr-1" />
            MENUNGGU INSPEKSI
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-xs font-semibold px-2.5 py-0.5">
            <XCircle className="h-3.5 w-3.5 mr-1" />
            DITOLAK (REJECTED)
          </Badge>
        );
      default:
        return (
          <Badge className="bg-zinc-100 text-zinc-700 border-zinc-200 text-xs font-semibold px-2.5 py-0.5">
            {status}
          </Badge>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <DialogHeader className="p-5 pb-4 bg-muted/30 border-b border-border/80 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center shadow-xs shrink-0">
                <Car className="h-4.5 w-4.5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span>Lembar Valuasi Tukar Tambah</span>
                  <span className="text-xs font-mono font-medium text-muted-foreground">#{tradeIn.id}</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Dokumentasi komprehensif taksiran unit mobil lama konsumen dan rekonsiliasi SPK.
                </DialogDescription>
              </div>
            </div>
            <div>{getStatusBadge(tradeIn.status)}</div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* 1. Identitas Unit Lama */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 uppercase tracking-wider">
              <Tag className="h-3.5 w-3.5 text-zinc-500" />
              <span>Identitas & Spesifikasi Mobil Lama</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100">
                <span className="text-zinc-500 text-[11px] block">Merek Kendaraan</span>
                <span className="font-semibold text-zinc-900 mt-0.5 block">{tradeIn.vehicleBrand}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100">
                <span className="text-zinc-500 text-[11px] block">Model & Varian</span>
                <span className="font-semibold text-zinc-900 mt-0.5 block">{tradeIn.vehicleModel}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100">
                <span className="text-zinc-500 text-[11px] block">Tahun Pembuatan</span>
                <span className="font-mono font-semibold text-zinc-900 mt-0.5 block flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-zinc-400" />
                  {tradeIn.manufactureYear}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100">
                <span className="text-zinc-500 text-[11px] block">Nomor Polisi</span>
                <span className="font-mono font-bold text-zinc-900 mt-0.5 block">{tradeIn.licensePlate}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-between">
                <div>
                  <span className="text-zinc-500 text-[11px] block">Jarak Tempuh Odometer</span>
                  <span className="font-mono font-semibold text-zinc-900 mt-0.5 block">
                    {Number(tradeIn.odometerReading).toLocaleString('id-ID')} KM
                  </span>
                </div>
                <Gauge className="h-5 w-5 text-zinc-400" />
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-between">
                <div>
                  <span className="text-zinc-500 text-[11px] block">Status Kondisi Fisik</span>
                  <span className="font-semibold text-zinc-900 mt-0.5 block">
                    {tradeIn.overallCondition || 'Terawat'}
                  </span>
                </div>
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </div>

          {/* 2. Laporan Temuan Lapangan & Inspeksi Fisik */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 uppercase tracking-wider">
              <FileText className="h-3.5 w-3.5 text-zinc-500" />
              <span>Laporan Teknis Lapangan (Appraisal 150 Titik)</span>
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50/70 border border-zinc-200 text-xs text-zinc-700 leading-relaxed font-mono whitespace-pre-wrap">
              {tradeIn.inspectionReport || 'Tidak ada catatan khusus inspeksi bodi dan mesin lapangan.'}
            </div>
          </div>

          {/* 3. Dampak Finansial & Rekonsiliasi SPK */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-800 uppercase tracking-wider">
                <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
                <span>Nilai Taksiran & Rekonsiliasi SPK Mobil Baru</span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-zinc-500 block">Nilai Kompensasi Tukar Tambah</span>
                <span className="text-base font-bold font-mono text-emerald-700">
                  {formatRupiah(tradeIn.appraisedValue)}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-zinc-400" />
                  Target Sales Order (SPK):
                </span>
                <span className="font-mono font-bold text-zinc-900">{so?.orderNumber || '-'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-zinc-400" />
                  Nama Konsumen:
                </span>
                <span className="font-semibold text-zinc-900">{customer?.fullName || '-'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Car className="h-3.5 w-3.5 text-zinc-400" />
                  Unit Mobil Baru Dipesan:
                </span>
                <span className="font-semibold text-zinc-900">
                  {targetVehicle?.variant?.model?.brand?.name} {targetVehicle?.variant?.model?.name}{' '}
                  {targetVehicle?.variant?.name}
                </span>
              </div>
              <div className="border-t border-zinc-200 pt-2 flex justify-between items-center">
                <span className="text-zinc-600 font-medium">Sisa Piutang Tagihan SPK:</span>
                <span className="font-mono font-bold text-zinc-900">
                  {formatRupiah(so?.outstandingBalance)}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Jembatan Pengadaan Modul 01 (Inbound Sourcing Bridge) */}
          {inbound && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900 uppercase tracking-wider">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  <span>Jalur Pengadaan Modul 01 (Inbound Sourcing)</span>
                </div>
                <Badge className="bg-blue-100 text-blue-800 border-blue-200 text-[11px] font-mono">
                  {inbound.procurement_type}
                </Badge>
              </div>

              <div className="p-3 bg-white rounded-lg border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-zinc-500 text-[11px] block">Nomor Tiket Pengadaan Inbound:</span>
                  <span className="font-mono font-bold text-blue-700 text-sm">{inbound.ticket_number}</span>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    Stage Saat Ini: <span className="font-semibold text-zinc-800">{inbound.stage}</span> (Antrean Bay & Salon Rekondisi)
                  </p>
                </div>
                <Link to="/dashboard/inventory/procurement">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg text-xs gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Buka Modul 01</span>
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-4 px-5 bg-card border-t border-border/80 shrink-0 flex flex-row items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-lg text-xs h-9 border-border"
          >
            {t('common.close') || 'Tutup'}
          </Button>

          {tradeIn.status === 'APPRAISED' && isManagerOrAdmin && onOpenApprove && (
            <Button
              onClick={() => {
                onClose();
                onOpenApprove(tradeIn);
              }}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Proses Persetujuan Manager</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

