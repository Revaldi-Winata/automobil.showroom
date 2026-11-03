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
  FileText,
  ShieldAlert,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

interface CreateQuotationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedLeadId?: number;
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
  preselectedLeadId,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [leadId, setLeadId] = useState<string>(
    preselectedLeadId ? String(preselectedLeadId) : ''
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [vehiclePrice, setVehiclePrice] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [estimatedTradeIn, setEstimatedTradeIn] = useState<number>(0);
  const [validDays, setValidDays] = useState<number>(14);
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (preselectedLeadId) {
      setLeadId(String(preselectedLeadId));
    }
  }, [preselectedLeadId]);

  // Ambil daftar prospek (Leads)
  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leads-for-quotation'],
    queryFn: () => crmApi.getLeads({ limit: 100 }),
    enabled: open,
  });

  // Ambil daftar unit showroom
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
  const finalPrice = Math.max(0, vehiclePrice - discountAmount - estimatedTradeIn);
  const isDiscountOverThreshold = discountAmount > 5_000_000;

  const resetForm = () => {
    if (!preselectedLeadId) setLeadId('');
    setSelectedVehicleId('');
    setVehiclePrice(0);
    setDiscountAmount(0);
    setEstimatedTradeIn(0);
    setValidDays(14);
    setNotes('');
  };

  const quotationMutation = useMutation({
    mutationFn: async () => {
      if (!leadId) throw new Error('Prospek pelanggan wajib dipilih.');
      if (!selectedVehicleId) throw new Error('Unit kendaraan wajib dipilih.');

      const validUntil = new Date(
        Date.now() + validDays * 24 * 60 * 60 * 1000
      ).toISOString();

      return salesApi.createQuotation({
        leadId: Number(leadId),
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
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('sales.quotationSuccess'));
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
    quotationMutation.mutate();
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
      <DialogContent className="max-w-2xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('sales.btnNewQuotation')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('crm.quotation.modalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Banner Peringatan Invariant TC-FIN-01 */}
        {isDiscountOverThreshold ? (
          <div className="p-3.5 rounded-[14px] bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 my-1 text-xs">
            <ShieldAlert className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-amber-700 dark:text-amber-300">
                  {t('sales.tcFinWarningBadge')}
                </span>
                <Badge variant="outline" className="text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/40">
                  DRAFT STATUS
                </Badge>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                {t('crm.quotation.discountWarning')}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-[14px] bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3 my-1 text-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">
                  {t('sales.tcFinAutoApproved')}
                </span>
                <Badge variant="outline" className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/40">
                  ISSUED STATUS
                </Badge>
              </div>
              <p className="text-muted-foreground text-[11px] leading-relaxed">
                {t('crm.quotation.discountSafe')}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Prospek / Lead Pelanggan */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.selectLead')} <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={leadId}
                onValueChange={setLeadId}
                disabled={isLoadingLeads || !!preselectedLeadId}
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
                    <SelectItem key={l.id} value={String(l.id)}>
                      {l.customer.fullName} ({l.customer.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. Unit Kendaraan Showroom */}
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
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - {formatCurrency(Number(v.price))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* 3. Harga Katalog Unit */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.basePrice')}
              </Label>
              <Input
                type="number"
                value={vehiclePrice || ''}
                onChange={(e) => setVehiclePrice(Number(e.target.value) || 0)}
                className="font-mono text-xs rounded-[12px]"
                required
              />
            </div>

            {/* 4. Nominal Diskon (TC-FIN-01) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">
                  {t('sales.colDiscount')}
                </Label>
                {isDiscountOverThreshold && (
                  <span className="text-[10px] text-amber-500 font-bold">
                    &gt; 5 Juta
                  </span>
                )}
              </div>
              <Input
                type="number"
                value={discountAmount || ''}
                onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                className={`font-mono text-xs rounded-[12px] ${
                  isDiscountOverThreshold
                    ? 'border-amber-500 ring-1 ring-amber-500'
                    : ''
                }`}
                placeholder="0"
                min="0"
              />
            </div>

            {/* 5. Estimasi Trade-In Allowance */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('sales.tradeInAllowance')}
              </Label>
              <Input
                type="number"
                value={estimatedTradeIn || ''}
                onChange={(e) => setEstimatedTradeIn(Number(e.target.value) || 0)}
                className="font-mono text-xs rounded-[12px]"
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          {/* Rincian Harga Bersih (Net Quotation) */}
          <div className="p-4 rounded-[16px] bg-muted/60 border border-border/80 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">
                {t('sales.colNet')}
              </span>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {t('sales.basePrice')} - {t('sales.colDiscount')} - {t('sales.tradeInAllowance')}
              </p>
            </div>
            <div className="text-xl md:text-2xl font-black font-mono tracking-tight text-foreground">
              {formatCurrency(finalPrice)}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Masa Berlaku */}
            <div className="space-y-1.5 md:col-span-1">
              <Label className="text-xs font-semibold">
                {t('sales.colValidity')} (Hari)
              </Label>
              <Input
                type="number"
                value={validDays}
                onChange={(e) => setValidDays(Number(e.target.value) || 14)}
                className="font-mono text-xs rounded-[12px]"
                min="1"
                max="60"
              />
            </div>

            {/* Catatan Khusus */}
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-xs font-semibold">
                {t('sales.bookingNotesLabel')}
              </Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('crm.quotation.notesPlaceholder')}
                className="text-xs rounded-[12px]"
                rows={2}
              />
            </div>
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
              disabled={quotationMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
            >
              {quotationMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('sales.btnNewQuotation')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
