import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, vehicleApi } from '../../services/api';
import { VehicleListItem } from '../../types/vehicle';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Badge } from '../ui/badge';
import { FileText, ShieldAlert, CheckCircle2, Loader2 } from 'lucide-react';

interface CreateQuotationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: number;
  customerName?: string;
}

export const CreateQuotationModal: React.FC<CreateQuotationModalProps> = ({
  open,
  onOpenChange,
  leadId,
  customerName,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [vehiclePrice, setVehiclePrice] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [estimatedTradeIn, setEstimatedTradeIn] = useState<number>(0);
  const [validDays, setValidDays] = useState<number>(14);
  const [notes, setNotes] = useState<string>('');

  // Fetch showroom vehicles for selection
  const { data: vehicleData, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ['vehicles-for-quotation'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
    enabled: open,
  });

  const vehicles: VehicleListItem[] = vehicleData?.data?.items || [];

  // When vehicle selected, populate vehicle price
  useEffect(() => {
    if (selectedVehicleId) {
      const v = vehicles.find((item) => item.id === Number(selectedVehicleId));
      if (v) {
        setVehiclePrice(Number(v.price) || 0);
      }
    }
  }, [selectedVehicleId, vehicles]);

  const finalPrice = Math.max(0, vehiclePrice - discountAmount - estimatedTradeIn);
  const isDiscountOverThreshold = discountAmount > 5_000_000;

  const resetForm = () => {
    setSelectedVehicleId('');
    setVehiclePrice(0);
    setDiscountAmount(0);
    setEstimatedTradeIn(0);
    setValidDays(14);
    setNotes('');
  };

  const quotationMutation = useMutation({
    mutationFn: async () => {
      const validUntil = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString();
      return salesApi.createQuotation({
        leadId,
        vehicleId: Number(selectedVehicleId),
        vehiclePrice,
        discountAmount,
        estimatedTradeIn,
        validUntil,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-lead', leadId] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('crm.quotation.success'));
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err.message || 'Gagal menerbitkan surat penawaran';
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicleId) {
      toast.error(t('crm.quotation.selectVehicleError'));
      return;
    }
    quotationMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-[24px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-[10px] bg-primary/10 flex items-center justify-center text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('crm.quotation.modalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {customerName ? t('crm.quotation.customerPrefix', { name: customerName }) : t('crm.quotation.modalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Select Vehicle */}
          <div className="space-y-1.5">
            <Label htmlFor="quo-vehicle" className="text-xs font-semibold">
              {t('crm.quotation.vehicle')} <span className="text-destructive">*</span>
            </Label>
            <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
              <SelectTrigger id="quo-vehicle" className="rounded-[12px] h-9 text-xs">
                <SelectValue placeholder={t('crm.quotation.selectVehicle')} />
              </SelectTrigger>
              <SelectContent className="rounded-[12px] max-h-60">
                {isLoadingVehicles ? (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    {t('crm.quotation.loadingVehicles')}
                  </div>
                ) : (
                  vehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - Rp{' '}
                      {Number(v.price).toLocaleString('id-ID')}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Pricing Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quo-price" className="text-xs font-semibold">
                {t('crm.quotation.catalogPrice')} (IDR)
              </Label>
              <Input
                id="quo-price"
                type="number"
                min="0"
                value={vehiclePrice || ''}
                onChange={(e) => setVehiclePrice(Number(e.target.value))}
                className="rounded-[12px] h-9 text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quo-discount" className="text-xs font-semibold">
                {t('crm.quotation.discount')} (IDR)
              </Label>
              <Input
                id="quo-discount"
                type="number"
                min="0"
                step="500000"
                value={discountAmount || ''}
                onChange={(e) => setDiscountAmount(Number(e.target.value))}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>
          </div>

          {/* TC-FIN-01 Invariant Badge & Notice */}
          <div
            className={`p-3 rounded-[12px] border text-xs flex items-start gap-2.5 ${
              isDiscountOverThreshold
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
            }`}
          >
            {isDiscountOverThreshold ? (
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-bold text-[11px]">
                {isDiscountOverThreshold
                  ? t('crm.quotation.approvalRequiredTitle')
                  : t('crm.quotation.autoApprovedTitle')}
              </p>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                {isDiscountOverThreshold
                  ? t('crm.quotation.discountWarning')
                  : t('crm.quotation.discountSafe')}
              </p>
            </div>
          </div>

          {/* Trade-In & Validity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="quo-tradein" className="text-xs font-semibold">
                {t('crm.quotation.tradeIn')} (IDR)
              </Label>
              <Input
                id="quo-tradein"
                type="number"
                min="0"
                step="5000000"
                value={estimatedTradeIn || ''}
                onChange={(e) => setEstimatedTradeIn(Number(e.target.value))}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quo-validity" className="text-xs font-semibold">
                {t('crm.quotation.validity')} (Hari)
              </Label>
              <Input
                id="quo-validity"
                type="number"
                min="1"
                max="60"
                value={validDays}
                onChange={(e) => setValidDays(Number(e.target.value))}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>
          </div>

          {/* Calculated Net Price Box */}
          <div className="p-4 rounded-[14px] bg-muted/40 border border-border/60 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider text-muted-foreground">
                {t('crm.quotation.finalPrice')}
              </span>
              <p className="text-lg sm:text-xl font-extrabold font-mono text-foreground mt-0.5">
                Rp {finalPrice.toLocaleString('id-ID')}
              </p>
            </div>
            <Badge variant="outline" className="font-mono text-[10px] px-2 py-1">
              Net Payable
            </Badge>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="quo-notes" className="text-xs font-semibold">
              {t('crm.quotation.notes')}
            </Label>
            <textarea
              id="quo-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('crm.quotation.notesPlaceholder')}
              className="w-full rounded-[12px] border border-input bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[10px] text-xs h-9"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={quotationMutation.isPending || !selectedVehicleId}
              className="rounded-[10px] text-xs h-9 font-semibold"
            >
              {quotationMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  {t('crm.modal.saving')}
                </>
              ) : (
                t('crm.quotation.submit')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
