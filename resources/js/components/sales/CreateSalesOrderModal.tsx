import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, userApi } from '../../services/api';
import { BookingItem } from '../../types/sales';
import { User } from '../../types/auth';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { FileText, Loader2 } from 'lucide-react';

interface CreateSalesOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: BookingItem | null;
}

/**
 * Modal penerbitan Surat Pesanan Kendaraan (Sales Order / SPK) resmi
 * berdasarkan Booking unit yang telah terkonfirmasi.
 */
export const CreateSalesOrderModal: React.FC<CreateSalesOrderModalProps> = ({
  open,
  onOpenChange,
  booking,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [additionalCosts, setAdditionalCosts] = useState<number>(0);
  const [salesId, setSalesId] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');

  // Ambil daftar sales reps untuk penugasan SPK
  const { data: salesUsersData, isLoading: isLoadingSales } = useQuery({
    queryKey: ['sales-users-for-orders'],
    queryFn: () => userApi.getUsers({ role: 'SALES', limit: 100 }),
    enabled: open,
  });

  const salesUsers: User[] = salesUsersData?.data?.items || [];

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!booking) return;

      return salesApi.createSalesOrder({
        bookingId: booking.id,
        additionalCosts,
        salesId: salesId ? Number(salesId) : undefined,
        orderNotes: orderNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success(t('sales.orderSuccess'));
      setAdditionalCosts(0);
      setOrderNotes('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || err?.message || t('common.error');
      toast.error(errorMsg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOrderMutation.mutate();
  };

  if (!booking) return null;

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  const basePrice = booking.quotation?.vehiclePrice
    ? Number(booking.quotation.vehiclePrice)
    : Number(booking.vehicle?.price || 0);

  const discount = booking.quotation?.discountAmount
    ? Number(booking.quotation.discountAmount)
    : 0;

  const tradeIn = booking.quotation?.estimatedTradeIn
    ? Number(booking.quotation.estimatedTradeIn)
    : 0;

  const bookingFeeCredit = Number(booking.bookingFee || 0);

  const totalOrderPrice = basePrice - discount - tradeIn + additionalCosts;
  const outstandingBalance = Math.max(0, totalOrderPrice - bookingFeeCredit);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('sales.orderModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('sales.orderModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Detail Booking Rujukan */}
        <div className="p-3.5 rounded-[16px] bg-muted/50 border border-border/80 text-xs space-y-2 my-1">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Booking No:</span>
            <span className="font-mono font-bold text-foreground">
              {booking.bookingNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('sales.colCustomer')}:</span>
            <span className="font-semibold text-foreground">
              {booking.customer?.fullName} ({booking.customer?.phone})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('sales.colVehicle')}:</span>
            <span className="text-foreground">
              {getVehicleLabel(booking.vehicle)}
            </span>
          </div>
        </div>

        {/* Ringkasan Finansial Rekonsiliasi SPK */}
        <div className="p-4 rounded-[16px] bg-card border border-border space-y-2 text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block border-b pb-1.5">
            {t('sales.priceSummary')}
          </span>

          <div className="flex justify-between text-muted-foreground">
            <span>{t('sales.basePrice')}</span>
            <span className="font-mono">{formatCurrency(basePrice)}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-amber-500 font-medium">
              <span>{t('sales.discountApplied')}</span>
              <span className="font-mono">- {formatCurrency(discount)}</span>
            </div>
          )}

          {tradeIn > 0 && (
            <div className="flex justify-between text-emerald-500 font-medium">
              <span>{t('sales.tradeInAllowance')}</span>
              <span className="font-mono">- {formatCurrency(tradeIn)}</span>
            </div>
          )}

          <div className="flex justify-between text-muted-foreground">
            <span>{t('sales.feeCredit')} (DP)</span>
            <span className="font-mono text-emerald-500 font-bold">
              - {formatCurrency(bookingFeeCredit)}
            </span>
          </div>

          {additionalCosts > 0 && (
            <div className="flex justify-between text-foreground">
              <span>{t('sales.additionalCosts')}</span>
              <span className="font-mono">+ {formatCurrency(additionalCosts)}</span>
            </div>
          )}

          <div className="flex justify-between pt-2 border-t font-bold text-foreground text-sm">
            <span>{t('sales.totalPrice')}</span>
            <span className="font-mono text-base">{formatCurrency(totalOrderPrice)}</span>
          </div>

          <div className="flex justify-between pt-1 border-t border-dashed text-primary font-bold">
            <span>{t('sales.outstanding')}</span>
            <span className="font-mono text-sm">{formatCurrency(outstandingBalance)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Input Biaya Tambahan Aksesoris / Administrasi */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.additionalCostsLabel')}
              </Label>
              <Input
                type="number"
                value={additionalCosts || ''}
                onChange={(e) => setAdditionalCosts(Number(e.target.value) || 0)}
                placeholder="0"
                min="0"
                className="font-mono text-xs rounded-[12px]"
              />
            </div>

            {/* Pemilihan Sales Rep */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.colSales')}
              </Label>
              <Select
                value={salesId}
                onValueChange={setSalesId}
                disabled={isLoadingSales}
              >
                <SelectTrigger className="h-10 rounded-[12px]">
                  <SelectValue
                    placeholder={
                      isLoadingSales
                        ? t('common.loading')
                        : t('sales.colSales')
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-60 rounded-[12px]">
                  {salesUsers.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.fullName} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Catatan SPK */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('sales.orderNotesLabel')}
            </Label>
            <Textarea
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder={t('sales.orderNotesPlaceholder')}
              className="text-xs rounded-[12px]"
              rows={2}
            />
          </div>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[12px] text-xs"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createOrderMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
            >
              {createOrderMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('sales.orderSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
