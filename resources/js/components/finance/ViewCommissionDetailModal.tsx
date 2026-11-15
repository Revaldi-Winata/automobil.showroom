import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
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
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
  DollarSign,
  Car,
  User,
  Users,
  Globe,
  Store,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FileText,
  AlertCircle,
} from 'lucide-react';

interface ViewCommissionDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any | null;
}

export const ViewCommissionDetailModal: React.FC<ViewCommissionDetailModalProps> = ({
  isOpen,
  onClose,
  order,
}) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [disburseNotes, setDisburseNotes] = useState('');

  const disburseMutation = useMutation({
    mutationFn: () => paymentsApi.disburseCommission(order.id, { notes: disburseNotes }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['commissions-list'] });
      queryClient.invalidateQueries({ queryKey: ['payments-list'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-list'] });
      toast.success(
        res?.message || 'Komisi sales berhasil dicairkan dan dibukukan.',
        'Pencairan Komisi Berhasil'
      );
      setDisburseNotes('');
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err?.response?.data?.message || err?.message || 'Gagal memproses pencairan komisi.',
        'Pencairan Gagal'
      );
    },
  });

  if (!order) return null;

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const vehicle = order.vehicle;
  const brandName = vehicle?.variant?.model?.brand?.name || vehicle?.brand || '';
  const modelName = vehicle?.variant?.model?.name || vehicle?.model || '';
  const variantName = vehicle?.variant?.name || vehicle?.variant || '';
  const fullVehicleName = `${brandName} ${modelName} ${variantName}`.trim() || 'Unit Kendaraan Dealer';

  const isOnlineOrigin = order.channel_source !== 'OFFLINE_WALKIN' && Boolean(order.online_sales_id || order.onlineSales);
  const commTotal = Number(order.commission_total) || 0;
  const commOnlineAmt = Number(order.commission_online_amount) || 0;
  const commOfflineAmt = Number(order.commission_offline_amount) || 0;
  const commOnlinePct = Number(order.commission_online_percent) || (isOnlineOrigin ? 20 : 0);
  const commOfflinePct = Number(order.commission_offline_percent) || (isOnlineOrigin ? 80 : 100);

  const isFinanceOrAdmin =
    user?.role === 'FINANCE_STAFF' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const isReadyToDisburse =
    (order.status === 'PAID' || order.status === 'DELIVERED') &&
    order.commission_status === 'ACCRUED';

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DISBURSED':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-semibold select-text rounded-md px-2 py-0.5">
            TERCAIRKAN (LUNAS)
          </Badge>
        );
      case 'ACCRUED':
        return (
          <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-semibold select-text rounded-md px-2 py-0.5">
            SIAP CAIR (INVOICE LUNAS)
          </Badge>
        );
      case 'PENDING':
      default:
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-semibold select-text rounded-md px-2 py-0.5">
            MENUNGGU PELUNASAN SPK
          </Badge>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto p-0 rounded-[14px] border border-border/80 bg-card shadow-xl">
        {/* Header */}
        <DialogHeader className="p-5 pb-4 bg-muted/20 border-b border-border/80">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-heading font-bold text-foreground tracking-tight">
                  Audit & Distribusi Komisi Sales
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground font-mono mt-0.5">
                  SPK #{order.order_number || order.orderNumber} &bull; {order.customer?.fullName || order.customer?.full_name}
                </DialogDescription>
              </div>
            </div>
            {getStatusBadge(order.commission_status || 'PENDING')}
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4">
          {/* Card Info Kendaraan & OTR */}
          <div className="p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Car className="h-4 w-4 text-foreground" />
                <span className="text-xs font-bold text-foreground">{fullVehicleName}</span>
              </div>
              <Badge variant="outline" className="text-[10px] font-mono border-border/80 text-foreground select-text rounded-md px-1.5 py-0.5">
                Plat: {vehicle?.plate_number || vehicle?.plateNumber || 'B 1055 ION'}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-muted-foreground border-t border-border/60">
              <div>
                <span className="text-muted-foreground block text-[10px]">Harga OTR SPK</span>
                <span className="font-semibold text-foreground select-text">{formatRupiah(order.total_order_price || order.totalOrderPrice)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Tarif Komisi</span>
                <span className="font-semibold text-foreground">{order.commission_rate || '1.00'}%</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px]">Total Komisi SPK</span>
                <span className="font-bold text-emerald-600 select-text">{formatRupiah(commTotal)}</span>
              </div>
            </div>
          </div>

          {/* Atribusi Kanal Kedatangan */}
          <div className="p-3.5 rounded-xl border border-border/80 bg-card space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-foreground uppercase tracking-wider font-heading">
                Kanal Penjualan (Origin Attribution)
              </span>
              {isOnlineOrigin ? (
                <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[11px] font-semibold gap-1 select-text rounded-md px-2 py-0.5">
                  <Globe className="h-3 w-3" />
                  ONLINE LEAD (SPLIT {commOnlinePct}% : {commOfflinePct}%)
                </Badge>
              ) : (
                <Badge className="bg-muted text-muted-foreground border-border text-[11px] font-semibold gap-1 select-text rounded-md px-2 py-0.5">
                  <Store className="h-3 w-3" />
                  WALK-IN SHOWROOM (100% OFFLINE)
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isOnlineOrigin
                ? 'Konsumen pertama kali terhubung via katalog web / WhatsApp gateway, kemudian dijadwalkan dan dikawal oleh Sales Offline hingga penandatanganan SPK di showroom.'
                : 'Konsumen datang langsung (walk-in) ke showroom tanpa membuat janji atau reservasi online terlebih dahulu. Seluruh komisi menjadi hak penuh Sales Offline.'}
            </p>
          </div>

          {/* Breakdown Penerima Komisi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Sales Online Card */}
            <div
              className={`p-3.5 rounded-xl border ${
                isOnlineOrigin ? 'border-blue-200 bg-blue-50/20' : 'border-border/80 bg-muted/30 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-blue-800 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  Sales Online (BDC)
                </span>
                <Badge variant="outline" className="font-mono text-[10px] border-blue-300 text-blue-700 rounded-md px-1.5 py-0.5 select-text">
                  {commOnlinePct}% Porsi
                </Badge>
              </div>
              <div className="text-xs font-semibold text-foreground truncate select-text">
                {order.onlineSales?.fullName || order.onlineSales?.full_name || (isOnlineOrigin ? 'Staf Digital BDC' : 'Tidak Ada')}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono mt-0.5 select-text">
                {order.onlineSales?.phone || (isOnlineOrigin ? 'Inquiry WA Handler' : '-')}
              </div>
              <div className="mt-3 pt-2 border-t border-blue-100 flex items-center justify-between font-mono">
                <span className="text-[10px] text-muted-foreground">Nominal Komisi:</span>
                <span className="text-sm font-bold text-blue-900 select-text">{formatRupiah(commOnlineAmt)}</span>
              </div>
            </div>

            {/* Sales Offline Card */}
            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/20">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <Store className="h-3.5 w-3.5" />
                  Sales Offline (Closer)
                </span>
                <Badge variant="outline" className="font-mono text-[10px] border-emerald-300 text-emerald-700 rounded-md px-1.5 py-0.5 select-text">
                  {commOfflinePct}% Porsi
                </Badge>
              </div>
              <div className="text-xs font-semibold text-foreground truncate select-text">
                {order.offlineSales?.fullName ||
                  order.offlineSales?.full_name ||
                  order.sales?.fullName ||
                  order.sales?.full_name ||
                  'Sales Showroom'}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono mt-0.5 select-text">
                {order.offlineSales?.phone || order.sales?.phone || 'Showroom Floor Exec'}
              </div>
              <div className="mt-3 pt-2 border-t border-emerald-100 flex items-center justify-between font-mono">
                <span className="text-[10px] text-muted-foreground">Nominal Komisi:</span>
                <span className="text-sm font-bold text-emerald-900 select-text">{formatRupiah(commOfflineAmt)}</span>
              </div>
            </div>
          </div>

          {/* Form Konfirmasi Pencairan Komisi Kasir */}
          {isReadyToDisburse && isFinanceOrAdmin && (
            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <span>Pencairan Komisi Pembukuan Kasir</span>
              </div>
              <p className="text-xs text-amber-800">
                Invoice SPK #{order.order_number || order.orderNumber} telah diverifikasi <strong>LUNAS</strong>. Staf Kasir / Keuangan dapat membukukan pencairan komisi ini ke slip insentif sales.
              </p>
              <div className="space-y-1">
                <Label className="text-[11px] text-foreground font-medium">Catatan Referensi Pencairan (Opsional)</Label>
                <Input
                  type="text"
                  placeholder="Misal: Payroll Insentif Periode Berjalan / Transfer Kasir"
                  value={disburseNotes}
                  onChange={(e) => setDisburseNotes(e.target.value)}
                  className="h-9 text-xs bg-background border-border/80 rounded-lg"
                />
              </div>
            </div>
          )}

          {order.commission_status === 'DISBURSED' && (
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Komisi telah dicairkan dan dibukukan resmi oleh Kasir Keuangan dealer.</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-4 bg-muted/20 border-t border-border/80 flex items-center justify-between sm:justify-between">
          <Button variant="outline" size="sm" onClick={onClose} className="rounded-lg text-xs h-9 border-border/80 hover:bg-muted/40">
            Tutup
          </Button>

          {isReadyToDisburse && isFinanceOrAdmin && (
            <Button
              size="sm"
              onClick={() => disburseMutation.mutate()}
              disabled={disburseMutation.isPending}
              className="rounded-lg text-xs font-semibold h-9 bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{disburseMutation.isPending ? 'Memproses...' : 'Tandai Komisi Dicairkan'}</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
