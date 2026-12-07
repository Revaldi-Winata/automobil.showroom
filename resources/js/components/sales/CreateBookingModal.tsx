import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, vehicleApi, crmApi } from '../../services/api';
import { VehicleListItem } from '../../types/vehicle';
import { Lead } from '../../types/crm';
import { QuotationItem } from '../../types/sales';
import { formatCurrency } from '../../utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { NumericInput } from '../ui/numeric-input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Lock, Info, Loader2, FileCheck } from 'lucide-react';

interface CreateBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedQuotation?: QuotationItem | null;
  preselectedLead?: Lead | null;
}

export const CreateBookingModal: React.FC<CreateBookingModalProps> = ({
  open,
  onOpenChange,
  preselectedQuotation,
  preselectedLead,
}) => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [quotationId, setQuotationId] = useState<string>('');
  const [bookingFee, setBookingFee] = useState<number>(5_000_000);
  const [validDays, setValidDays] = useState<number>(7);
  const [notes, setNotes] = useState<string>('');

  const isCustomer = role === 'CUSTOMER';

  useEffect(() => {
    if (preselectedQuotation) {
      setQuotationId(String(preselectedQuotation.id));
      setSelectedVehicleId(String(preselectedQuotation.vehicleId));
      if (preselectedQuotation.lead?.customerId) setSelectedCustomerId(String(preselectedQuotation.lead.customerId));
    } else if (preselectedLead) {
      setQuotationId('');
      const cId = preselectedLead.customerId || preselectedLead.customer?.id;
      const vId = preselectedLead.interestedVehicleId || preselectedLead.interestedVehicle?.id;
      if (cId) setSelectedCustomerId(String(cId));
      if (vId) setSelectedVehicleId(String(vId));
    } else {
      setQuotationId('');
    }
  }, [preselectedQuotation, preselectedLead, open]);

  const { data: vehicleData, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ['available-vehicles-for-booking'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
    enabled: open && !preselectedQuotation,
  });

  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leads-for-booking'],
    queryFn: () => crmApi.getLeads({ limit: 100 }),
    enabled: open && !preselectedQuotation && !isCustomer,
  });

  const availableVehicles: VehicleListItem[] = vehicleData?.data?.items || [];
  const leads: Lead[] = leadsData?.data?.items || [];
  const noVehiclesAvailable = !preselectedQuotation && !isLoadingVehicles && availableVehicles.length === 0;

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
      const vId = preselectedQuotation ? preselectedQuotation.vehicleId : Number(selectedVehicleId);
      const cId = preselectedQuotation ? preselectedQuotation.lead?.customerId : Number(selectedCustomerId);

      if (!vId) throw new Error('Unit kendaraan showroom wajib dipilih.');
      if (!isCustomer && !cId) throw new Error('Data customer pemesan wajib dipilih.');
      if (bookingFee < 1_000_000 || bookingFee > 500_000_000) {
        throw new Error('Booking fee harus antara Rp 1.000.000 dan Rp 500.000.000.');
      }
      if (validDays < 1 || validDays > 30) {
        throw new Error('Masa berlaku booking harus antara 1 hingga 30 hari.');
      }
      if (notes.trim().length > 1000) throw new Error('Catatan maksimal 1000 karakter.');

      return salesApi.createBooking({
        vehicleId: vId,
        customerId: isCustomer ? undefined : cId,
        quotationId: quotationId ? Number(quotationId) : undefined,
        bookingFee,
        expiresAt: new Date(Date.now() + validDays * 86_400_000).toISOString(),
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success(t('sales.bookingSuccess'));
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorsObj = err?.response?.data?.errors;
      const firstErr = errorsObj ? Object.values(errorsObj).flat()[0] : null;
      toast.error((typeof firstErr === 'string' && firstErr) || err?.response?.data?.message || err?.message || t('common.error'));
    },
  });

  const isMissingRequired =
    !preselectedQuotation && (!selectedVehicleId || (!isCustomer && !selectedCustomerId));
  const isInvalidAmounts =
    bookingFee < 1_000_000 || bookingFee > 500_000_000 || validDays < 1 || validDays > 30;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>{t('sales.bookingModalTitle')}</span>
          </DialogTitle>
          <DialogDescription>{t('sales.bookingModalDesc')}</DialogDescription>
        </DialogHeader>

        <Alert>
          <Info className="h-4 w-4" strokeWidth={1.75} />
          <AlertDescription className="text-xs">
            Unit kendaraan akan dikunci sementara selama masa berlaku booking dan otomatis dilepas jika melewati batas waktu.
          </AlertDescription>
        </Alert>

        {preselectedQuotation && (
          <div className="flex items-center justify-between rounded-lg border border-stone-200 p-3 text-xs bg-stone-50">
            <div className="flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
              <span className="text-muted-foreground">Rujukan Penawaran:</span>
              <span className="font-mono font-semibold tabular-nums">{preselectedQuotation.quotationNumber}</span>
            </div>
            <span className="font-mono font-semibold tabular-nums">{formatCurrency(Number(preselectedQuotation.netQuotation), language)}</span>
          </div>
        )}

        <form onSubmit={(e) => { e.preventDefault(); bookingMutation.mutate(); }} className="space-y-4">
          {!preselectedQuotation && (
            <div className={`grid grid-cols-1 ${!isCustomer ? 'md:grid-cols-2' : ''} gap-4`}>
              <div className="space-y-1.5">
                <Label>{t('sales.selectVehicle')} <span className="text-destructive">*</span></Label>
                <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId} disabled={isLoadingVehicles || noVehiclesAvailable}>
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingVehicles ? t('common.loading') : noVehiclesAvailable ? 'Tidak ada unit tersedia untuk di-booking' : t('sales.selectVehicle')} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableVehicles.length === 0 ? (
                      <SelectItem value="empty" disabled>Tidak ada unit tersedia untuk di-booking</SelectItem>
                    ) : (
                      availableVehicles.map((v) => (
                        <SelectItem key={v.id} value={String(v.id)}>
                          {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - {formatCurrency(Number(v.price), language)}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              {!isCustomer && (
                <div className="space-y-1.5">
                  <Label>{t('sales.selectLead')} <span className="text-destructive">*</span></Label>
                  <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId} disabled={isLoadingLeads}>
                    <SelectTrigger>
                      <SelectValue placeholder={isLoadingLeads ? t('common.loading') : t('sales.selectLead')} />
                    </SelectTrigger>
                    <SelectContent>
                      {leads.map((l) => (
                        <SelectItem key={l.id} value={String(l.customerId)}>
                          {l.customer.fullName} ({l.customer.phone})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>{t('sales.bookingFeeLabel')} <span className="text-destructive">*</span></Label>
              <NumericInput
                value={bookingFee || ''}
                onValueChange={(val) => setBookingFee(Number(val) || 0)}
                placeholder="5000000"
                required
              />
              <p className="text-xs text-muted-foreground">{t('sales.bookingFeeMinHelp')}</p>
            </div>
            <div className="space-y-1.5">
              <Label>{t('sales.bookingExpiresLabel')} (1–30 hari)</Label>
              <NumericInput
                value={validDays}
                onValueChange={(val) => setValidDays(Math.min(30, Math.max(1, Number(val) || 1)))}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('sales.bookingNotesLabel')}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('sales.bookingNotesPlaceholder')} maxLength={1000} rows={2} />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
            <Button
              type="submit"
              disabled={bookingMutation.isPending || noVehiclesAvailable || isMissingRequired || isInvalidAmounts}
            >
              {bookingMutation.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" strokeWidth={1.75} />}
              Simpan Booking
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
