import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { salesApi } from '../../services/api';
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
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';

interface ApproveQuotationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuotationItem | null;
}

/**
 * Modal persetujuan penawaran harga oleh Sales Manager (Invariant TC-FIN-01).
 * Mengizinkan otorisasi diskon melebihi Rp 5.000.000 untuk transisi DRAFT -> ISSUED.
 */
export const ApproveQuotationModal: React.FC<ApproveQuotationModalProps> = ({
  open,
  onOpenChange,
  quotation,
}) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [approvalNotes, setApprovalNotes] = useState<string>('');

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!quotation) return;
      return salesApi.approveQuotation(quotation.id, approvalNotes.trim() || undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('sales.approveSuccess'));
      setApprovalNotes('');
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
    approveMutation.mutate();
  };

  if (!quotation) return null;

  const formatCurrency = (val: number | string) => {
    return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(val) || 0);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-emerald-600/20 text-emerald-500 flex items-center justify-center shadow">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('sales.approveModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('sales.approveModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Ringkasan Penawaran & Diskon yang Membutuhkan Persetujuan */}
        <div className="p-4 rounded-[16px] bg-muted/60 border border-border/80 space-y-2.5 my-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('sales.colQuotationNo')}:</span>
            <span className="font-mono font-bold text-foreground">
              {quotation.quotationNumber}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('sales.colLead')}:</span>
            <span className="font-semibold text-foreground">
              {quotation.lead?.customer?.fullName || 'Customer'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">{t('sales.colPrice')}:</span>
            <span className="font-mono text-muted-foreground">
              {formatCurrency(quotation.vehiclePrice)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <span className="font-bold text-amber-500 flex items-center gap-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {t('sales.colDiscount')} (TC-FIN-01):
            </span>
            <span className="font-mono font-bold text-amber-500 text-sm">
              {formatCurrency(quotation.discountAmount)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-border/50">
            <span className="font-bold text-foreground">{t('sales.colNet')}:</span>
            <span className="font-mono font-black text-foreground text-sm">
              {formatCurrency(quotation.netQuotation)}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('sales.approveNotesLabel')}
            </Label>
            <Textarea
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              placeholder={t('sales.approveNotesPlaceholder')}
              className="text-xs rounded-[12px]"
              rows={3}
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
              disabled={approveMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow"
            >
              {approveMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('sales.approveConfirmBtn')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
