import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../services/api';
import { SalesOrderItem, SalesOrderStatus } from '../../types/sales';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Receipt,
  Printer,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  CreditCard,
  RefreshCw,
  User,
  Car,
  DollarSign,
  AlertTriangle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface ViewSalesOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: SalesOrderItem | null;
  onOpenPrintModal: (order: SalesOrderItem) => void;
}

export const ViewSalesOrderModal: React.FC<ViewSalesOrderModalProps> = ({
  open,
  onOpenChange,
  order,
  onOpenPrintModal,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [statusNotes, setStatusNotes] = useState<string>('');
  const [isChangingStatus, setIsChangingStatus] = useState<boolean>(false);

  const isFinanceOrAdmin = role === 'FINANCE' || role === 'ADMIN';
  const isManagerOrAdmin = role === 'SALES_MANAGER' || role === 'ADMIN';

  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      if (!order || !selectedStatus) return;
      return salesApi.updateSalesOrderStatus(order.id, {
        status: selectedStatus,
        notes: statusNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('sales.statusUpdatedSuccess'));
      setIsChangingStatus(false);
      setStatusNotes('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  if (!order) return null;

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-';
    try {
      return new Date(isoString).toLocaleDateString(
        language === 'id' ? 'id-ID' : 'en-US',
        { dateStyle: 'medium' }
      );
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status: SalesOrderStatus) => {
    switch (status) {
      case 'DRAFT':
        return (
          <Badge className="bg-amber-950/40 text-amber-400 border border-amber-800/60 rounded-[8px] text-xs font-mono">
            <Clock className="h-3 w-3 mr-1" />
            DRAFT SPK
          </Badge>
        );
      case 'CONFIRMED':
        return (
          <Badge className="bg-blue-950/40 text-blue-400 border border-blue-800/60 rounded-[8px] text-xs font-mono">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            CONFIRMED
          </Badge>
        );
      case 'PROCESSING_FINANCE':
        return (
          <Badge className="bg-purple-950/40 text-purple-400 border border-purple-800/60 rounded-[8px] text-xs font-mono">
            <CreditCard className="h-3 w-3 mr-1" />
            PROSES LEASING
          </Badge>
        );
      case 'PAID':
        return (
          <Badge className="bg-emerald-950/40 text-emerald-400 border border-emerald-800/60 rounded-[8px] text-xs font-mono">
            <ShieldCheck className="h-3 w-3 mr-1" />
            LUNAS (PAID)
          </Badge>
        );
      case 'DELIVERED':
        return (
          <Badge className="bg-emerald-700 text-white rounded-[8px] text-xs font-mono">
            <Truck className="h-3 w-3 mr-1" />
            DELIVERED (SOLD)
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge className="bg-rose-950/40 text-rose-400 border border-rose-800/60 rounded-[8px] text-xs font-mono">
            <XCircle className="h-3 w-3 mr-1" />
            CANCELLED
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-card border-border rounded-[24px] shadow-2xl p-6 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">
                  Surat Pesanan Kendaraan #{order.orderNumber}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Diterbitkan {formatDate(order.orderDate || order.createdAt)} • Sales: {order.sales?.fullName || 'Sales Showroom'}
                </DialogDescription>
              </div>
            </div>

            <div>{getStatusBadge(order.status)}</div>
          </div>
        </DialogHeader>

        {/* 1. Ringkasan Pihak Pembeli & Unit Kendaraan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2 text-xs">
          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <User className="h-4 w-4 text-primary" />
              <span>Identitas Pemesan</span>
            </div>
            <div className="space-y-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Nama Pembeli:</span>
                <span className="font-semibold text-foreground">{order.customer?.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span>No. KTP / NIK:</span>
                <span className="font-mono text-foreground">{order.customer?.identityNumber || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>No. HP / WA:</span>
                <span className="font-mono text-foreground">{order.customer?.phone}</span>
              </div>
              <div className="flex justify-between">
                <span>Email:</span>
                <span>{order.customer?.email || '-'}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-muted/40 border border-border/80 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-foreground">
              <Car className="h-4 w-4 text-primary" />
              <span>Spesifikasi Unit Kendaraan</span>
            </div>
            <div className="space-y-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Unit Mobil:</span>
                <span className="font-semibold text-foreground text-right">
                  {order.vehicle?.brand} {order.vehicle?.model} {order.vehicle?.variant}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tahun:</span>
                <span className="font-mono text-foreground">{order.vehicle?.manufactureYear || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Warna Eksterior:</span>
                <span className="text-foreground">{order.vehicle?.color || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status Unit Fisik:</span>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {order.vehicle?.status || 'RESERVED'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Rekonsiliasi Struktur Finansial SPK */}
        <div className="p-4 rounded-[16px] bg-card border border-border space-y-2.5 my-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-foreground uppercase tracking-wider text-[11px] border-b pb-2">
            <DollarSign className="h-4 w-4 text-emerald-500" />
            <span>Rekonsiliasi Finansial & Status Tagihan SPK</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-muted-foreground">
              <span>1. Harga Dasar Kendaraan (OTR)</span>
              <span className="font-mono font-bold text-foreground">{formatCurrency(order.vehiclePrice)}</span>
            </div>

            {Number(order.discountApplied) > 0 && (
              <div className="flex justify-between text-amber-500 font-medium">
                <span>2. Potongan Diskon Khusus Disetujui</span>
                <span className="font-mono font-bold">- {formatCurrency(order.discountApplied)}</span>
              </div>
            )}

            {Number(order.tradeInAllowance) > 0 && (
              <div className="flex justify-between text-emerald-500 font-medium">
                <span>3. Subsidi Tukar Tambah (Trade-In Allowance)</span>
                <span className="font-mono font-bold">- {formatCurrency(order.tradeInAllowance)}</span>
              </div>
            )}

            {Number(order.bookingFeeCredit) > 0 && (
              <div className="flex justify-between text-blue-500 font-medium">
                <span>4. Kredit Uang Tanda Jadi (Booking Fee Terverifikasi)</span>
                <span className="font-mono font-bold">- {formatCurrency(order.bookingFeeCredit)}</span>
              </div>
            )}

            {Number(order.additionalCosts) > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>5. Biaya Tambahan (Aksesoris / Administrasi)</span>
                <span className="font-mono font-bold text-foreground">+ {formatCurrency(order.additionalCosts)}</span>
              </div>
            )}

            <div className="flex justify-between pt-2 border-t font-bold text-foreground text-sm">
              <span>TOTAL NILAI SPK NETTO</span>
              <span className="font-mono text-base">{formatCurrency(order.totalOrderPrice)}</span>
            </div>

            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
              <span>Total Dana Kasir / PO Diterima</span>
              <span className="font-mono font-bold">{formatCurrency(order.totalPaidAmount)}</span>
            </div>

            <div className="flex justify-between pt-1 border-t border-dashed text-primary font-black text-sm">
              <span>SISA TAGIHAN PELUNASAN (OUTSTANDING BALANCE)</span>
              <span className="font-mono text-base">{formatCurrency(order.outstandingBalance || 0)}</span>
            </div>
          </div>
        </div>

        {/* 3. Panel Transisi Status SPK bagi Staf Berwenang */}
        {(isFinanceOrAdmin || isManagerOrAdmin) && (
          <div className="p-4 rounded-[16px] bg-muted/30 border border-border/80 space-y-3 my-2 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-foreground">
                <RefreshCw className="h-4 w-4 text-primary" />
                <span>Kendali Status Operasional SPK</span>
              </div>
              {!isChangingStatus && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedStatus(order.status);
                    setIsChangingStatus(true);
                  }}
                  className="h-7 text-[11px] rounded-[10px]"
                >
                  Ubah Status Transaksi
                </Button>
              )}
            </div>

            {isChangingStatus && (
              <div className="space-y-3 pt-1 border-t border-border/50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-muted-foreground text-[11px]">
                      Pilih Status Baru:
                    </label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger className="h-9 rounded-[10px] text-xs">
                        <SelectValue placeholder="Pilih status..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-[10px]">
                        <SelectItem value="CONFIRMED">CONFIRMED (Terkonfirmasi)</SelectItem>
                        <SelectItem value="PROCESSING_FINANCE">PROCESSING_FINANCE (Pengajuan Leasing)</SelectItem>
                        <SelectItem value="PAID">PAID (Lunas Kasir / PO Terverifikasi)</SelectItem>
                        <SelectItem value="DELIVERED">DELIVERED (Unit Diserahkan & BASTK Selesai)</SelectItem>
                        <SelectItem value="CANCELLED">CANCELLED (Batalkan SPK & Lepas Unit)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-muted-foreground text-[11px]">
                      Catatan Perubahan:
                    </label>
                    <input
                      type="text"
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      placeholder="Contoh: PO Leasing BCA Finance terverifikasi kasir..."
                      className="w-full h-9 px-3 text-xs rounded-[10px] bg-background border border-border text-foreground"
                    />
                  </div>
                </div>

                {selectedStatus === 'DELIVERED' && (
                  <div className="p-2.5 rounded-[10px] bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                    <Truck className="h-4 w-4 shrink-0" />
                    <span>Unit fisik mobil akan otomatis dimutasi statusnya menjadi SOLD di Modul 01 Inventaris, dan Lead CRM menjadi SOLD.</span>
                  </div>
                )}

                {selectedStatus === 'CANCELLED' && (
                  <div className="p-2.5 rounded-[10px] bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-[11px] text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Unit kendaraan akan otomatis dipulihkan statusnya menjadi AVAILABLE di inventaris.</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsChangingStatus(false)}
                    className="h-8 rounded-[10px] text-xs"
                  >
                    Batal
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => updateStatusMutation.mutate()}
                    disabled={updateStatusMutation.isPending || selectedStatus === order.status}
                    className="h-8 rounded-[10px] text-xs font-semibold bg-primary text-primary-foreground shadow"
                  >
                    {updateStatusMutation.isPending && (
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    )}
                    Simpan Perubahan Status
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="pt-3 gap-2">
          <Button
            type="button"
            onClick={() => {
              onOpenChange(false);
              onOpenPrintModal(order);
            }}
            className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak Berkas SPK Resmi
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-[12px] text-xs"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
