import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, vehicleApi, crmApi } from '../../services/api';
import { VehicleListItem } from '../../types/vehicle';
import { Lead } from '../../types/crm';
import { QuotationItem } from '../../types/sales';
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
import { Badge } from '../ui/badge';
import {
  Lock,
  ShieldCheck,
  Loader2,
  FileCheck,
} from 'lucide-react';

interface CreateBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedQuotation?: QuotationItem | null;
}

/**
 * Modal pembuatan transaksi reservasi unit (Booking).
 * Menegakkan Invariant TC-INV-01 & TC-INV-02:
 * Mengunci status fisik kendaraan showroom dari AVAILABLE menjadi RESERVED
 * secara atomik dalam isolasi transaksi ACID database.
 */
export const CreateBookingModal: React.FC<CreateBookingModalProps> = ({
  open,
  onOpenChange,
  preselectedQuotation,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [quotationId, setQuotationId] = useState<string>('');
  const [bookingFee, setBookingFee] = useState<number>(5_000_000);
  const [validDays, setValidDays] = useState<number>(7);
  const [notes, setNotes] = useState<string>('');

  // Sinkronkan data jika modal dibuka dari baris Quotation resmi
  useEffect(() => {
    if (preselectedQuotation) {
      setQuotationId(String(preselectedQuotation.id));
      setSelectedVehicleId(String(preselectedQuotation.vehicleId));
      if (preselectedQuotation.lead?.customerId) {
        setSelectedCustomerId(String(preselectedQuotation.lead.customerId));
      }
    } else {
      setQuotationId('');
    }
  }, [preselectedQuotation, open]);

  // Ambil daftar unit kendaraan yang berstatus AVAILABLE
  const { data: vehicleData, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ['available-vehicles-for-booking'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
    enabled: open && !preselectedQuotation,
  });

  // Ambil data prospek untuk pemilihan customer jika belum ditentukan
  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leads-for-booking'],
    queryFn: () => crmApi.getLeads({ limit: 100 }),
    enabled: open && !preselectedQuotation,
  });

  const availableVehicles: VehicleListItem[] = vehicleData?.data?.items || [];
  const leads: Lead[] = leadsData?.data?.items || [];

  const resetForm = () => {
    setSelectedVehicleId('');
    setSelectedCustomerId('');
    setQuotationId('');
    setBookingFee(5_000_000);
    setValidDays(7);
    setNotes('');
  };

  const bookingMutation = useMutation({
    mutationFn: async () => {
      const vId = preselectedQuotation
        ? preselectedQuotation.vehicleId
        : Number(selectedVehicleId);
      const cId = preselectedQuotation
        ? preselectedQuotation.lead?.customerId
        : Number(selectedCustomerId);

      if (!vId) throw new Error('Unit kendaraan showroom wajib dipilih.');
      if (!cId) throw new Error('Data customer pemesan wajib dipilih.');
      if (bookingFee < 1_000_000) {
        throw new Error(t('sales.bookingFeeMinHelp'));
      }

      const expiresAt = new Date(
        Date.now() + validDays * 24 * 60 * 60 * 1000
      ).toISOString();

      return salesApi.createBooking({
        vehicleId: vId,
        customerId: cId,
        quotationId: quotationId ? Number(quotationId) : undefined,
        bookingFee,
        expiresAt,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      // Refresh cache inventaris dan transaksi agar status unit langsung RESERVED
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success(t('sales.bookingSuccess'));
      resetForm();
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
    bookingMutation.mutate();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('sales.bookingModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('sales.bookingModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Banner Kepatuhan Invariant TC-INV-01 & TC-INV-02 */}
        <div className="p-3.5 rounded-[14px] bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 my-1 text-xs">
          <ShieldCheck className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-amber-700 dark:text-amber-300">
                Invariant TC-INV-01 & TC-INV-02 Active
              </span>
              <Badge variant="outline" className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/40 font-mono">
                AVAILABLE &rarr; RESERVED
              </Badge>
            </div>
            <p className="text-muted-foreground text-[11px] leading-relaxed">
              {t('sales.tcInvNotice')}
            </p>
          </div>
        </div>

        {/* Jika dipicu dari penawaran harga rujukan */}
        {preselectedQuotation && (
          <div className="p-3 rounded-[12px] bg-muted/60 border border-border/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Rujukan Penawaran:</span>
              <span className="font-mono font-bold text-foreground">
                {preselectedQuotation.quotationNumber}
              </span>
            </div>
            <span className="font-mono font-bold text-foreground">
              {formatCurrency(Number(preselectedQuotation.netQuotation))}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {!preselectedQuotation && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Pemilihan Kendaraan Showroom */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {t('sales.selectVehicle')} <span className="text-rose-500">*</span>
                </Label>
                <Select
                  value={selectedVehicleId}
                  onValueChange={setSelectedVehicleId}
                  disabled={isLoadingVehicles}
                >
                  <SelectTrigger className="h-10 rounded-[12px]">
                    <SelectValue
                      placeholder={
                        isLoadingVehicles
                          ? t('common.loading')
                          : t('sales.selectVehicle')
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 rounded-[12px]">
                    {availableVehicles.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - {formatCurrency(Number(v.price))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 2. Pemilihan Customer */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">
                  {t('sales.selectLead')} <span className="text-rose-500">*</span>
                </Label>
                <Select
                  value={selectedCustomerId}
                  onValueChange={setSelectedCustomerId}
                  disabled={isLoadingLeads}
                >
                  <SelectTrigger className="h-10 rounded-[12px]">
                    <SelectValue
                      placeholder={
                        isLoadingLeads
                          ? t('common.loading')
                          : t('sales.selectLead')
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-60 rounded-[12px]">
                    {leads.map((l) => (
                      <SelectItem key={l.id} value={String(l.customerId)}>
                        {l.customer.fullName} ({l.customer.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 3. Besaran Booking Fee */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.bookingFeeLabel')} <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                value={bookingFee || ''}
                onChange={(e) => setBookingFee(Number(e.target.value) || 0)}
                className="font-mono text-xs rounded-[12px]"
                min="1000000"
                step="500000"
                required
              />
              <p className="text-[10px] text-muted-foreground">
                {t('sales.bookingFeeMinHelp')}
              </p>
            </div>

            {/* 4. Durasi Kedaluwarsa Booking */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.bookingExpiresLabel')}
              </Label>
              <Input
                type="number"
                value={validDays}
                onChange={(e) => setValidDays(Number(e.target.value) || 7)}
                className="font-mono text-xs rounded-[12px]"
                min="1"
                max="30"
              />
            </div>
          </div>

          {/* 5. Catatan Pemesanan */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('sales.bookingNotesLabel')}
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('sales.bookingNotesPlaceholder')}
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
              disabled={bookingMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
            >
              {bookingMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('sales.bookingSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
