import React, { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, userApi } from '../../services/api';
import { BookingItem } from '../../types/sales';
import { User } from '../../types/auth';
import { formatCurrency, formatVehicleLabel } from '../../utils/formatters';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { NumericInput } from '../ui/numeric-input';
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
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [additionalCosts, setAdditionalCosts] = useState<string>('0');
  const [salesId, setSalesId] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');

  // Ambil daftar sales reps untuk penugasan SPK
  const { data: salesUsersData, isLoading: isLoadingSales } = useQuery({
    queryKey: ['sales-users-for-orders'],
    queryFn: () => userApi.getUsers({ role: 'SALES', limit: 100 }),
    enabled: open,
  });

  const salesUsers: User[] = salesUsersData?.data?.items || [];

  const parsedAdditionalCosts = Math.max(0, Number(additionalCosts) || 0);

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!booking) return;

      return salesApi.createSalesOrder({
        bookingId: booking.id,
        additionalCosts: parsedAdditionalCosts,
        salesId: salesId ? Number(salesId) : undefined,
        orderNotes: orderNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success('Surat Pesanan (SPK) resmi berhasil diterbitkan.');
      setAdditionalCosts('0');
      setSalesId('');
      setOrderNotes('');
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Gagal menerbitkan Surat Pesanan (SPK).';
      toast.error(errorMsg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createOrderMutation.mutate();
  };

  if (!booking) return null;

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

  const totalOrderPrice = Math.max(0, basePrice - discount - tradeIn + parsedAdditionalCosts);
  const outstandingBalance = Math.max(0, totalOrderPrice - bookingFeeCredit);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (createOrderMutation.isPending && !nextOpen) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Terbitkan Surat Pesanan (SPK)</span>
          </DialogTitle>
          <DialogDescription>
            Konversi Booking Unit terkonfirmasi menjadi dokumen resmi Surat Pesanan Kendaraan.
          </DialogDescription>
        </DialogHeader>

        {/* Detail Booking Rujukan */}
        <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">No. Booking:</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {booking.bookingNumber}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Pelanggan:</span>
            <span className="font-medium text-foreground">
              {booking.customer?.fullName} ({booking.customer?.phone})
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Unit Kendaraan:</span>
            <span className="text-foreground">{formatVehicleLabel(booking.vehicle as any)}</span>
          </div>
        </div>

        {/* Ringkasan Finansial Rekonsiliasi SPK */}
        <div className="p-4 rounded-xl bg-card border border-border space-y-2 text-xs">
          <span className="text-xs font-semibold text-muted-foreground block border-b border-border pb-1.5">
            Ringkasan Kalkulasi Finansial SPK
          </span>

          <div className="flex justify-between text-muted-foreground">
            <span>Harga Dasar Kendaraan (OTR)</span>
            <span className="font-mono tabular-nums">{formatCurrency(basePrice)}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-amber-700 font-medium">
              <span>Potongan Diskon Disetujui</span>
              <span className="font-mono tabular-nums">- {formatCurrency(discount)}</span>
            </div>
          )}

          {tradeIn > 0 && (
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>Subsidi Tukar Tambah</span>
              <span className="font-mono tabular-nums">- {formatCurrency(tradeIn)}</span>
            </div>
          )}

          <div className="flex justify-between text-muted-foreground">
            <span>Kredit Uang Tanda Jadi (DP)</span>
            <span className="font-mono tabular-nums text-emerald-600 font-semibold">
              - {formatCurrency(bookingFeeCredit)}
            </span>
          </div>

          {parsedAdditionalCosts > 0 && (
            <div className="flex justify-between text-foreground">
              <span>Biaya Tambahan (Aksesoris / Administrasi)</span>
              <span className="font-mono tabular-nums">
                + {formatCurrency(parsedAdditionalCosts)}
              </span>
            </div>
          )}

          <div className="flex justify-between pt-2 border-t border-border font-semibold text-foreground text-sm">
            <span>Total Nilai SPK Netto</span>
            <span className="font-mono tabular-nums">{formatCurrency(totalOrderPrice)}</span>
          </div>

          <div className="flex justify-between pt-1 border-t border-dashed border-border text-flush-orange-700 font-semibold">
            <span>Sisa Tagihan Pelunasan</span>
            <span className="font-mono tabular-nums text-sm">
              {formatCurrency(outstandingBalance)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Biaya Tambahan (Opsional)</Label>
              <NumericInput
                value={additionalCosts}
                onValueChange={setAdditionalCosts}
                placeholder="0"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Sales Executive</Label>
              <Select
                value={salesId}
                onValueChange={setSalesId}
                disabled={isLoadingSales}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingSales ? 'Memuat daftar sales...' : 'Pilih Sales Executive'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {salesUsers.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.fullName} ({u.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Catatan Pesanan (Opsional)</Label>
            <Textarea
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="Contoh: Tambahan kaca film atau permintaan khusus..."
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={createOrderMutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={createOrderMutation.isPending}>
              {createOrderMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              )}
              Terbitkan SPK
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
