import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { salesApi } from '../../services/api';
import { SalesOrderItem, SalesOrderStatus } from '../../types/sales';
import { formatCurrency, formatDate, formatVehicleLabel } from '../../utils/formatters';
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
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Receipt,
  Printer,
  RefreshCw,
  User,
  Car,
  DollarSign,
  AlertTriangle,
  Truck,
  Loader2,
} from 'lucide-react';

export interface SalesOrderDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: SalesOrderItem | null;
  initialPrintMode?: boolean;
}

const ALLOWED_NEXT_STATUSES: Record<SalesOrderStatus, SalesOrderStatus[]> = {
  DRAFT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING_FINANCE', 'PAID', 'CANCELLED'],
  PROCESSING_FINANCE: ['PAID', 'CANCELLED'],
  PAID: ['DELIVERED', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
};

const STATUS_OPTION_LABELS: Record<SalesOrderStatus, string> = {
  DRAFT: 'Draf',
  CONFIRMED: 'Terkonfirmasi',
  PROCESSING_FINANCE: 'Proses Leasing',
  PAID: 'Lunas / PO Terverifikasi',
  DELIVERED: 'Sudah Diserahkan',
  CANCELLED: 'Dibatalkan',
};

const STATUS_BADGE_MAP: Record<
  SalesOrderStatus,
  { variant: 'secondary' | 'info' | 'warning' | 'success' | 'danger'; label: string }
> = {
  DRAFT: { variant: 'secondary', label: 'Draf' },
  CONFIRMED: { variant: 'info', label: 'Terkonfirmasi' },
  PROCESSING_FINANCE: { variant: 'warning', label: 'Proses Leasing' },
  PAID: { variant: 'success', label: 'Lunas' },
  DELIVERED: { variant: 'success', label: 'Sudah Diserahkan' },
  CANCELLED: { variant: 'danger', label: 'Dibatalkan' },
};

/**
 * Modal terpadu untuk melihat rincian SPK, memperbarui status operasional SPK,
 * dan mencetak berkas resmi SPK (A4 portrait).
 */
export const SalesOrderDetailModal: React.FC<SalesOrderDetailModalProps> = ({
  open,
  onOpenChange,
  order,
  initialPrintMode = false,
}) => {
  const { toast } = useToast();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [isPrintMode, setIsPrintMode] = useState<boolean>(initialPrintMode);
  const [isChangingStatus, setIsChangingStatus] = useState<boolean>(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');

  useEffect(() => {
    if (open) {
      setIsPrintMode(initialPrintMode);
      setIsChangingStatus(false);
      setSelectedStatus('');
      setStatusNotes('');
    }
  }, [open, order?.id, initialPrintMode]);

  const canUpdateStatus =
    role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'FINANCE_STAFF';

  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      if (!order || !selectedStatus) return;
      return salesApi.updateSalesOrderStatus(order.id, {
        status: selectedStatus,
        notes: statusNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success('Status Surat Pesanan (SPK) berhasil diperbarui.');
      setIsChangingStatus(false);
      setSelectedStatus('');
      setStatusNotes('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Gagal memperbarui status Surat Pesanan (SPK).'
      );
    },
  });

  if (!order) return null;

  const isFinalStatus = order.status === 'DELIVERED' || order.status === 'CANCELLED';
  const allowedNext = ALLOWED_NEXT_STATUSES[order.status] || [];
  const badgeConfig = STATUS_BADGE_MAP[order.status] || {
    variant: 'secondary' as const,
    label: order.status,
  };

  const vehicleLabel = formatVehicleLabel(order.vehicle as any);
  const vehicleYear =
    (order.vehicle as any)?.manufactureYear || (order.vehicle as any)?.year || '-';
  const vehicleEngineNumber = (order.vehicle as any)?.engineNumber || 'ENG-TERINSPEKSI';

  const isCancelSelected = selectedStatus === 'CANCELLED';
  const isCancelNotesInvalid = isCancelSelected && statusNotes.trim().length < 5;
  const isSubmitDisabled =
    updateStatusMutation.isPending ||
    !selectedStatus ||
    selectedStatus === order.status ||
    isCancelNotesInvalid;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (updateStatusMutation.isPending && !nextOpen) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        className={
          isPrintMode
            ? 'max-w-3xl max-h-[90vh] overflow-y-auto print:max-w-full print:max-h-none print:border-none print:shadow-none print:p-0 print:overflow-visible'
            : 'max-w-2xl max-h-[90vh] overflow-y-auto'
        }
      >
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #spk-printable-area, #spk-printable-area * {
              visibility: visible !important;
            }
            #spk-printable-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 186mm !important;
              margin: 0 !important;
              padding: 0 !important;
              background: white !important;
              color: #1c1917 !important;
            }
            @page {
              size: A4 portrait;
              margin: 12mm;
            }
          }
        `}</style>

        {!isPrintMode ? (
          <>
            <DialogHeader>
              <div className="flex items-start justify-between gap-4 pr-6">
                <div className="space-y-1">
                  <DialogTitle className="flex items-center gap-2">
                    <Receipt
                      className="h-4 w-4 text-flush-orange-600"
                      strokeWidth={1.75}
                    />
                    <span>Surat Pesanan Kendaraan #{order.orderNumber}</span>
                  </DialogTitle>
                  <DialogDescription>
                    Diterbitkan {formatDate(order.orderDate || order.createdAt)} • Sales:{' '}
                    {order.sales?.fullName || 'Sales Showroom'}
                  </DialogDescription>
                </div>
                <Badge variant={badgeConfig.variant}>{badgeConfig.label}</Badge>
              </div>
            </DialogHeader>

            {/* 1. Ringkasan Pihak Pembeli & Unit Kendaraan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <User className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                  <span>Identitas Pemesan</span>
                </div>
                <div className="space-y-1.5 text-muted-foreground">
                  <div className="flex justify-between gap-2">
                    <span>Nama Pembeli:</span>
                    <span className="font-medium text-foreground text-right">
                      {order.customer?.fullName || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>No. KTP / NIK:</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {order.customer?.identityNumber || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>No. HP / WA:</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {order.customer?.phone || '-'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Email:</span>
                    <span className="text-foreground truncate">
                      {order.customer?.email || '-'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Car className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
                  <span>Spesifikasi Unit Kendaraan</span>
                </div>
                <div className="space-y-1.5 text-muted-foreground">
                  <div className="flex justify-between gap-2">
                    <span>Unit Mobil:</span>
                    <span className="font-medium text-foreground text-right">
                      {vehicleLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Tahun:</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {vehicleYear}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Warna Eksterior:</span>
                    <span className="text-foreground">{order.vehicle?.color || '-'}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span>Status Unit Fisik:</span>
                    <Badge variant="outline" className="font-mono">
                      {order.vehicle?.status || 'RESERVED'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Rekonsiliasi Struktur Finansial SPK */}
            <div className="p-4 rounded-xl bg-card border border-border space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-foreground border-b border-border pb-2">
                <DollarSign className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                <span>Rekonsiliasi Finansial &amp; Status Tagihan SPK</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-muted-foreground">
                  <span>1. Harga Dasar Kendaraan (OTR)</span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatCurrency(order.vehiclePrice)}
                  </span>
                </div>

                {Number(order.discountApplied) > 0 && (
                  <div className="flex justify-between text-amber-700 font-medium">
                    <span>2. Potongan Diskon Khusus Disetujui</span>
                    <span className="font-mono font-semibold tabular-nums">
                      - {formatCurrency(order.discountApplied)}
                    </span>
                  </div>
                )}

                {Number(order.tradeInAllowance) > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>3. Subsidi Tukar Tambah</span>
                    <span className="font-mono font-semibold tabular-nums">
                      - {formatCurrency(order.tradeInAllowance)}
                    </span>
                  </div>
                )}

                {Number(order.bookingFeeCredit) > 0 && (
                  <div className="flex justify-between text-sky-700 font-medium">
                    <span>4. Kredit Uang Tanda Jadi</span>
                    <span className="font-mono font-semibold tabular-nums">
                      - {formatCurrency(order.bookingFeeCredit)}
                    </span>
                  </div>
                )}

                {Number(order.additionalCosts) > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>5. Biaya Tambahan (Aksesoris / Administrasi)</span>
                    <span className="font-mono font-semibold tabular-nums text-foreground">
                      + {formatCurrency(order.additionalCosts)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between pt-2 border-t border-border font-semibold text-foreground text-sm">
                  <span>Total Nilai SPK Netto</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(order.totalOrderPrice)}
                  </span>
                </div>

                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Total Dana Kasir / PO Diterima</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatCurrency(order.totalPaidAmount)}
                  </span>
                </div>

                <div className="flex justify-between pt-1.5 border-t border-dashed border-border text-flush-orange-700 font-semibold text-sm">
                  <span>Sisa Tagihan Pelunasan</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(order.outstandingBalance || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Panel Transisi Status SPK bagi Staf Berwenang */}
            {canUpdateStatus && !isFinalStatus && allowedNext.length > 0 && (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <RefreshCw
                      className="h-4 w-4 text-flush-orange-600"
                      strokeWidth={1.75}
                    />
                    <span>Kendali Status Operasional SPK</span>
                  </div>
                  {!isChangingStatus && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedStatus(allowedNext[0] || '');
                        setIsChangingStatus(true);
                      }}
                    >
                      Ubah Status Transaksi
                    </Button>
                  )}
                </div>

                {isChangingStatus && (
                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Pilih Status Baru</Label>
                        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                          <SelectTrigger>
                            <SelectValue placeholder="Pilih status..." />
                          </SelectTrigger>
                          <SelectContent>
                            {allowedNext.map((statusOption) => (
                              <SelectItem key={statusOption} value={statusOption}>
                                {STATUS_OPTION_LABELS[statusOption]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label>
                          Catatan Perubahan {isCancelSelected && <span className="text-rose-600">*</span>}
                        </Label>
                        <Input
                          type="text"
                          value={statusNotes}
                          onChange={(e) => setStatusNotes(e.target.value)}
                          placeholder={
                            isCancelSelected
                              ? 'Alasan pembatalan minimal 5 karakter...'
                              : 'Contoh: PO Leasing terverifikasi kasir...'
                          }
                        />
                        {isCancelNotesInvalid && (
                          <p className="text-xs text-rose-600">
                            Alasan pembatalan wajib diisi minimal 5 karakter.
                          </p>
                        )}
                      </div>
                    </div>

                    {selectedStatus === 'DELIVERED' && (
                      <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-700">
                        <Truck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <span>
                          Unit fisik mobil akan otomatis dimutasi menjadi terjual di Inventaris, dan Prospek CRM menjadi selesai.
                        </span>
                      </div>
                    )}

                    {selectedStatus === 'CANCELLED' && (
                      <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-700">
                        <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                        <span>
                          Unit kendaraan akan otomatis dipulihkan menjadi tersedia di inventaris.
                        </span>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={updateStatusMutation.isPending}
                        onClick={() => {
                          setIsChangingStatus(false);
                          setSelectedStatus('');
                          setStatusNotes('');
                        }}
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        onClick={() => updateStatusMutation.mutate()}
                        disabled={isSubmitDisabled}
                      >
                        {updateStatusMutation.isPending && (
                          <Loader2
                            className="h-4 w-4 mr-1.5 animate-spin"
                            strokeWidth={1.75}
                          />
                        )}
                        Simpan Perubahan
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Tutup
              </Button>
              <Button type="button" onClick={() => setIsPrintMode(true)}>
                Cetak Berkas SPK
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader className="print:hidden pb-4 border-b border-border">
              <div className="space-y-1 pr-6">
                <DialogTitle className="flex items-center gap-2">
                  <Printer
                    className="h-4 w-4 text-flush-orange-600"
                    strokeWidth={1.75}
                  />
                  <span>Pratinjau Cetak Berkas SPK Resmi</span>
                </DialogTitle>
                <DialogDescription>
                  Format standar perdata Surat Pesanan Kendaraan AutoMobil IMS
                </DialogDescription>
              </div>
            </DialogHeader>

            {/* ================= AREA CETAK DOKUMEN RESMI SPK ================= */}
            <div
              id="spk-printable-area"
              className="w-full max-w-[186mm] mx-auto p-2 print:p-0 space-y-5 text-xs text-stone-800 bg-white font-sans"
            >
              {/* 1. KOP SURAT DEALERSHIP */}
              <div className="flex items-center justify-between border-b-2 border-stone-900 pb-4 gap-4">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight text-stone-900 uppercase">
                    AutoMobil Dealer IMS
                  </h1>
                  <p className="text-xs text-stone-600 font-medium">
                    PT AutoMobil Pratama Indonesia • Authorized Integrated Automotive Dealership
                  </p>
                  <p className="text-xs text-stone-500">
                    Jl. Sudirman Boulevard No. 88, Menara AutoMobil, Jakarta Pusat 10220
                  </p>
                  <p className="text-xs text-stone-500 font-mono tabular-nums">
                    Telp: (021) 555-8899 • WhatsApp: 0812-9900-8800 • spk-center@automobil.co.id
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="inline-block border-2 border-stone-900 px-3 py-1 font-mono font-semibold text-xs uppercase tracking-wider">
                    SURAT PESANAN KENDARAAN (SPK)
                  </div>
                  <p className="font-mono font-semibold text-xs mt-1 text-stone-900 tabular-nums">
                    NO: {order.orderNumber}
                  </p>
                  <p className="text-xs text-stone-500 font-mono">
                    TGL: {formatDate(order.orderDate || order.createdAt)}
                  </p>
                </div>
              </div>

              {/* 2. DATA PEMESAN & DATA KENDARAAN */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-stone-300 rounded-lg p-3 space-y-1.5">
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-stone-900 border-b border-stone-200 pb-1">
                    I. Data Identitas Pemesan
                  </h3>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Nama Lengkap:</span>
                    <span className="col-span-2 font-semibold text-stone-900">
                      {order.customer?.fullName || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">No. KTP / NIK:</span>
                    <span className="col-span-2 font-mono tabular-nums text-stone-900">
                      {order.customer?.identityNumber || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">No. HP / WA:</span>
                    <span className="col-span-2 font-mono tabular-nums text-stone-900">
                      {order.customer?.phone || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Email:</span>
                    <span className="col-span-2 text-stone-900 truncate">
                      {order.customer?.email || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Alamat Domisili:</span>
                    <span className="col-span-2 text-stone-900">
                      {order.customer?.address || order.customer?.city || '-'}
                    </span>
                  </div>
                </div>

                <div className="border border-stone-300 rounded-lg p-3 space-y-1.5">
                  <h3 className="font-semibold text-xs uppercase tracking-wider text-stone-900 border-b border-stone-200 pb-1">
                    II. Data Spesifikasi Kendaraan
                  </h3>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Unit Kendaraan:</span>
                    <span className="col-span-2 font-semibold text-stone-900">
                      {vehicleLabel}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Tahun Pembuatan:</span>
                    <span className="col-span-2 font-mono tabular-nums text-stone-900">
                      {vehicleYear}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">Warna Fisik:</span>
                    <span className="col-span-2 text-stone-900">
                      {order.vehicle?.color || '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">No. Rangka / VIN:</span>
                    <span className="col-span-2 font-mono font-semibold text-stone-900">
                      {order.vehicle?.vin || 'VIN-TERJAMIN-RESMI'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <span className="text-stone-500">No. Mesin:</span>
                    <span className="col-span-2 font-mono text-stone-900">
                      {vehicleEngineNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. RINCIAN HARGA & STRUKTUR FINANSIAL */}
              <div className="border border-stone-300 rounded-lg p-3 space-y-2">
                <h3 className="font-semibold text-xs uppercase tracking-wider text-stone-900 border-b border-stone-200 pb-1">
                  III. Perhitungan Harga &amp; Rekonsiliasi Finansial
                </h3>
                <table className="w-full text-left font-mono tabular-nums">
                  <tbody>
                    <tr className="border-b border-stone-100">
                      <td className="py-1 text-stone-600 font-sans">
                        1. Harga Dasar Kendaraan On The Road (OTR)
                      </td>
                      <td className="py-1 text-right font-semibold">
                        {formatCurrency(order.vehiclePrice)}
                      </td>
                    </tr>
                    {Number(order.discountApplied) > 0 && (
                      <tr className="border-b border-stone-100 text-amber-700">
                        <td className="py-1 font-sans">2. Potongan Diskon Khusus Dealer</td>
                        <td className="py-1 text-right font-semibold">
                          - {formatCurrency(order.discountApplied)}
                        </td>
                      </tr>
                    )}
                    {Number(order.tradeInAllowance) > 0 && (
                      <tr className="border-b border-stone-100 text-emerald-700">
                        <td className="py-1 font-sans">
                          3. Subsidi Penaksiran Mobil Lama (Trade-In)
                        </td>
                        <td className="py-1 text-right font-semibold">
                          - {formatCurrency(order.tradeInAllowance)}
                        </td>
                      </tr>
                    )}
                    {Number(order.bookingFeeCredit) > 0 && (
                      <tr className="border-b border-stone-100 text-sky-700">
                        <td className="py-1 font-sans">
                          4. Kredit Uang Tanda Jadi (Booking Fee)
                        </td>
                        <td className="py-1 text-right font-semibold">
                          - {formatCurrency(order.bookingFeeCredit)}
                        </td>
                      </tr>
                    )}
                    {Number(order.additionalCosts) > 0 && (
                      <tr className="border-b border-stone-100">
                        <td className="py-1 text-stone-600 font-sans">
                          5. Biaya Tambahan (Aksesoris / Administrasi)
                        </td>
                        <td className="py-1 text-right font-semibold">
                          + {formatCurrency(order.additionalCosts)}
                        </td>
                      </tr>
                    )}
                    <tr className="border-t-2 border-stone-800 text-sm">
                      <td className="py-1.5 font-semibold font-sans text-stone-900">
                        TOTAL NILAI TRANSAKSI SPK (OTR Netto)
                      </td>
                      <td className="py-1.5 text-right font-semibold text-stone-900">
                        {formatCurrency(order.totalOrderPrice)}
                      </td>
                    </tr>
                    <tr className="border-b border-dashed border-stone-300">
                      <td className="py-1 font-sans text-stone-600">
                        Total Dana Diterima Dealer Saat Ini
                      </td>
                      <td className="py-1 text-right text-emerald-700 font-semibold">
                        {formatCurrency(order.totalPaidAmount)}
                      </td>
                    </tr>
                    <tr className="bg-stone-100 font-semibold">
                      <td className="py-1.5 px-2 font-sans text-stone-900">
                        SISA TAGIHAN PELUNASAN / PO LEASING
                      </td>
                      <td className="py-1.5 px-2 text-right text-stone-900 text-sm">
                        {formatCurrency(order.outstandingBalance || 0)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* 4. SYARAT & KETENTUAN HUKUM SPK */}
              <div className="border border-stone-300 rounded-lg p-3 text-xs text-stone-600 space-y-1">
                <h4 className="font-semibold uppercase tracking-wider text-stone-900 text-xs">
                  IV. Syarat &amp; Ketentuan Perikatan Surat Pesanan Kendaraan
                </h4>
                <ol className="list-decimal pl-4 space-y-0.5 leading-relaxed">
                  <li>
                    Pemesanan ini mengikat secara hukum bagi kedua belah pihak sejak diterbitkannya nomor registrasi SPK dan diverifikasinya setoran tanda jadi.
                  </li>
                  <li>
                    Unit kendaraan fisik dikunci dengan status RESERVED dan tidak dapat ditawarkan kepada pihak ketiga selama masa berlaku SPK aktif.
                  </li>
                  <li>
                    Pelunasan penuh untuk pembelian tunai atau penerbitan Purchase Order (PO) resmi dari lembaga leasing pembiayaan wajib diselesaikan selambat-lambatnya 7 (tujuh) hari kerja sebelum jadwal pengiriman kendaraan.
                  </li>
                  <li>
                    Penyerahan unit fisik kendaraan wajib dituangkan dalam Berita Acara Serah Terima Kendaraan (BASTK) yang ditandatangani oleh pemesan dan staf dealer resmi.
                  </li>
                </ol>
              </div>

              {/* 5. EMPAT KOLOM TANDA TANGAN PENGESAHAN */}
              <div className="pt-2">
                <p className="text-xs text-stone-500 mb-2">
                  Dokumen ini dicetak secara sah melalui sistem terintegrasi AutoMobil IMS pada{' '}
                  {new Date().toLocaleString('id-ID')}.
                </p>
                <div className="grid grid-cols-4 gap-3 text-center text-xs">
                  <div className="border border-stone-300 rounded-lg p-2 flex flex-col justify-between h-28">
                    <span className="font-semibold text-stone-700">PEMESAN / KONSUMEN</span>
                    <span className="border-t border-stone-400 pt-1 font-semibold text-stone-900">
                      {order.customer?.fullName || '-'}
                    </span>
                  </div>

                  <div className="border border-stone-300 rounded-lg p-2 flex flex-col justify-between h-28">
                    <span className="font-semibold text-stone-700">SALES EXECUTIVE</span>
                    <span className="border-t border-stone-400 pt-1 font-semibold text-stone-900">
                      {order.sales?.fullName || 'Sales Showroom'}
                    </span>
                  </div>

                  <div className="border border-stone-300 rounded-lg p-2 flex flex-col justify-between h-28">
                    <span className="font-semibold text-stone-700">SALES MANAGER</span>
                    <span className="border-t border-stone-400 pt-1 font-medium text-stone-700">
                      (Sales Manager)
                    </span>
                  </div>

                  <div className="border border-stone-300 rounded-lg p-2 flex flex-col justify-between h-28">
                    <span className="font-semibold text-stone-700">KEUANGAN &amp; KASIR</span>
                    <span className="border-t border-stone-400 pt-1 font-semibold text-stone-900">
                      Kasir Showroom
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="print:hidden pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsPrintMode(false)}
              >
                Kembali ke Rincian
              </Button>
              <Button type="button" onClick={handlePrint}>
                Cetak Dokumen
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
