import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesApi, vehicleApi, crmApi } from '../../services/api';
import { VehicleListItem } from '../../types/vehicle';
import { Lead } from '../../types/crm';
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
import { Badge } from '../ui/badge';
import {
  FileText,
  ShieldAlert,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

export interface CreateQuotationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: number;
  preselectedLeadId?: number;
  customerName?: string;
}

/**
 * Modal pembuatan surat penawaran harga resmi (Quotation Generator).
 * Menegakkan Invariant TC-FIN-01:
 * - Diskon <= Rp 5.000.000 otomatis disetujui (ISSUED).
 * - Diskon > Rp 5.000.000 disimpan sebagai DRAFT dan mewajibkan approval Sales Manager.
 */
export const CreateQuotationModal: React.FC<CreateQuotationModalProps> = ({
  open,
  onOpenChange,
  leadId: leadIdProp,
  preselectedLeadId,
  customerName,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const effectiveLeadId = leadIdProp ?? preselectedLeadId;

  const [leadId, setLeadId] = useState<string>(
    effectiveLeadId ? String(effectiveLeadId) : ''
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [vehiclePrice, setVehiclePrice] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [estimatedTradeIn, setEstimatedTradeIn] = useState<number>(0);
  const [validDays, setValidDays] = useState<number>(14);
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (effectiveLeadId) {
      setLeadId(String(effectiveLeadId));
    }
  }, [effectiveLeadId]);

  // Ambil daftar prospek (Leads) jika leadId tidak dikunci
  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leads-for-quotation'],
    queryFn: () => crmApi.getLeads({ limit: 100 }),
    enabled: open && !effectiveLeadId,
  });

  // Ambil daftar unit showroom berstatus AVAILABLE
  const { data: vehicleData, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ['vehicles-for-quotation'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
    enabled: open,
  });

  const leads: Lead[] = leadsData?.data?.items || [];
  const vehicles: VehicleListItem[] = vehicleData?.data?.items || [];

  // Sinkronkan harga katalog saat kendaraan dipilih
  useEffect(() => {
    if (selectedVehicleId) {
      const v = vehicles.find((item) => item.id === Number(selectedVehicleId));
      if (v) {
        setVehiclePrice(Number(v.price) || 0);
      }
    }
  }, [selectedVehicleId, vehicles]);

  // Kalkulasi harga bersih dan evaluasi ambang batas diskon TC-FIN-01
  const netQuotation = vehiclePrice - discountAmount - estimatedTradeIn;
  const isNegativeNet = netQuotation < 0;
  const isDiscountOverPrice = discountAmount > vehiclePrice;
  const isDiscountOverThreshold = discountAmount > 5_000_000;

  const resetForm = () => {
    if (!effectiveLeadId) setLeadId('');
    setSelectedVehicleId('');
    setVehiclePrice(0);
    setDiscountAmount(0);
    setEstimatedTradeIn(0);
    setValidDays(14);
    setNotes('');
  };

  const quotationMutation = useMutation({
    mutationFn: async () => {
      const targetLeadId = effectiveLeadId ?? (leadId ? Number(leadId) : undefined);
      if (!targetLeadId) {
        throw new Error('Prospek pelanggan wajib dipilih.');
      }
      if (!selectedVehicleId) {
        throw new Error('Unit kendaraan wajib dipilih.');
      }
      if (isNegativeNet) {
        throw new Error('Harga akhir penawaran tidak boleh kurang dari Rp 0.');
      }
      if (isDiscountOverPrice) {
        throw new Error('Diskon tidak boleh melebihi harga dasar kendaraan.');
      }

      const validUntil = new Date(
        Date.now() + validDays * 24 * 60 * 60 * 1000
      ).toISOString();

      return salesApi.createQuotation({
        leadId: targetLeadId,
        vehicleId: Number(selectedVehicleId),
        vehiclePrice,
        discountAmount,
        estimatedTradeIn,
        validUntil,
        notes: notes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotations-list'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      if (effectiveLeadId) {
        queryClient.invalidateQueries({ queryKey: ['crm-lead', Number(effectiveLeadId)] });
      }
      toast.success(t('sales.quotationSuccess') || 'Surat penawaran harga berhasil diterbitkan.');
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || err?.message || t('common.error') || 'Gagal menerbitkan penawaran';
      toast.error(errorMsg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    quotationMutation.mutate();
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);
  };

  const isMissingRequired =
    (!effectiveLeadId && !leadId) || !selectedVehicleId || vehiclePrice <= 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-1">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>{t('sales.btnNewQuotation')}</span>
          </DialogTitle>
          <DialogDescription>
            {customerName
              ? t('crm.quotation.customerPrefix', { name: customerName })
              : t('crm.quotation.modalDesc')}
          </DialogDescription>
        </DialogHeader>

        {/* Banner Peringatan Invariant TC-FIN-01 */}
        {isDiscountOverThreshold ? (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs">
            <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" strokeWidth={1.75} />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-amber-800">
                  {t('sales.tcFinWarningBadge')}
                </span>
                <Badge variant="warning">
                  Perlu Persetujuan Manajer
                </Badge>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {t('crm.quotation.discountWarning')}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" strokeWidth={1.75} />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-emerald-800">
                  {t('sales.tcFinAutoApproved')}
                </span>
                <Badge variant="success">
                  Disetujui Otomatis
                </Badge>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {t('crm.quotation.discountSafe')}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Prospek / Lead Pelanggan */}
            <div className="space-y-1.5">
              <Label>
                {t('sales.selectLead')} <span className="text-destructive">*</span>
              </Label>
              {effectiveLeadId ? (
                <div className="h-10 px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 text-xs flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground truncate">
                    {customerName || `Lead #${effectiveLeadId}`}
                  </span>
                  <Badge variant="secondary" className="shrink-0">Terkunci</Badge>
                </div>
              ) : (
                <Select
                  value={leadId}
                  onValueChange={setLeadId}
                  disabled={isLoadingLeads}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        isLoadingLeads
                          ? t('common.loading')
                          : t('sales.selectLead')
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {leads.map((l) => (
                      <SelectItem key={l.id} value={String(l.id)}>
                        {l.customer.fullName} ({l.customer.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* 2. Unit Kendaraan Showroom */}
            <div className="space-y-1.5">
              <Label>
                {t('sales.selectVehicle')} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedVehicleId}
                onValueChange={setSelectedVehicleId}
                disabled={isLoadingVehicles}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isLoadingVehicles
                        ? t('common.loading')
                        : t('sales.selectVehicle')
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - {formatCurrency(Number(v.price))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 3. Harga Dasar Unit */}
            <div className="space-y-1.5">
              <Label>
                {t('sales.basePrice')} <span className="text-destructive">*</span>
              </Label>
              <NumericInput
                value={vehiclePrice || ''}
                onValueChange={(val) => setVehiclePrice(Number(val) || 0)}
                placeholder="0"
                required
              />
            </div>

            {/* 4. Nominal Diskon (TC-FIN-01) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label>{t('sales.colDiscount')}</Label>
                {isDiscountOverThreshold && (
                  <span className="text-xs text-amber-700 font-medium">
                    &gt; 5 Juta
                  </span>
                )}
              </div>
              <NumericInput
                value={discountAmount || ''}
                onValueChange={(val) => setDiscountAmount(Number(val) || 0)}
                className={
                  isDiscountOverThreshold
                    ? 'border-amber-500 focus-visible:ring-amber-500'
                    : isDiscountOverPrice
                      ? 'border-destructive focus-visible:ring-destructive'
                      : ''
                }
                placeholder="0"
              />
              {isDiscountOverPrice && (
                <p className="text-xs text-destructive">
                  Diskon tidak boleh melebihi harga dasar kendaraan.
                </p>
              )}
            </div>

            {/* 5. Estimasi Trade-In Allowance */}
            <div className="space-y-1.5">
              <Label>{t('sales.tradeInAllowance')}</Label>
              <NumericInput
                value={estimatedTradeIn || ''}
                onValueChange={(val) => setEstimatedTradeIn(Number(val) || 0)}
                placeholder="0"
              />
            </div>
          </div>

          {/* Rincian Harga Bersih (Net Quotation) */}
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              isNegativeNet
                ? 'bg-rose-50 border-rose-200'
                : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                {t('sales.colNet')}
              </span>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t('sales.basePrice')} - {t('sales.colDiscount')} - {t('sales.tradeInAllowance')}
              </p>
              {isNegativeNet && (
                <p className="text-xs text-destructive font-medium mt-1">
                  Harga akhir penawaran tidak boleh kurang dari Rp 0.
                </p>
              )}
            </div>
            <div
              className={`text-2xl font-semibold font-mono tabular-nums tracking-tight ${
                isNegativeNet ? 'text-destructive' : 'text-foreground'
              }`}
            >
              {formatCurrency(netQuotation)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Masa Berlaku */}
            <div className="space-y-1.5 md:col-span-1">
              <Label>{t('sales.colValidity')} (Hari)</Label>
              <NumericInput
                value={validDays}
                onValueChange={(val) => setValidDays(Math.min(60, Math.max(1, Number(val) || 1)))}
              />
            </div>

            {/* Catatan Khusus */}
            <div className="space-y-1.5 md:col-span-2">
              <Label>{t('sales.bookingNotesLabel')}</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('crm.quotation.notesPlaceholder')}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={
                quotationMutation.isPending ||
                isNegativeNet ||
                isDiscountOverPrice ||
                isMissingRequired
              }
            >
              {quotationMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              )}
              {t('sales.btnNewQuotation')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
