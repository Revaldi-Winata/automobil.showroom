import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi } from '../../services/api';
import { TestDriveItem } from '../../types/sales';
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
import { Checkbox } from '../ui/checkbox';
import { CheckCircle2, FileText, Loader2, Star } from 'lucide-react';

interface CompleteTestDriveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testDrive: TestDriveItem | null;
  onProceedToQuotation?: (testDrive: TestDriveItem) => void;
}

/**
 * Dialog penyelesaian sesi Test Drive untuk merekam feedback ulasan pelanggan,
 * evaluasi teknis sales, dan klausul tindak lanjut penawaran komersial (Quotation).
 */
export const CompleteTestDriveDialog: React.FC<CompleteTestDriveDialogProps> = ({
  open,
  onOpenChange,
  testDrive,
  onProceedToQuotation,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [customerFeedback, setCustomerFeedback] = useState<string>('');
  const [salesNotes, setSalesNotes] = useState<string>('');
  const [endOdometer, setEndOdometer] = useState<string>('');
  const [postConditionStatus, setPostConditionStatus] = useState<'AMAN_NORMAL' | 'BARET_RINGAN' | 'INSIDEN_RUSAK'>('AMAN_NORMAL');
  const [incidentNotes, setIncidentNotes] = useState<string>('');
  const [proceedToQuotation, setProceedToQuotation] = useState<boolean>(true);

  const resetForm = () => {
    setCustomerFeedback('');
    setSalesNotes('');
    setEndOdometer('');
    setPostConditionStatus('AMAN_NORMAL');
    setIncidentNotes('');
    setProceedToQuotation(true);
  };

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!testDrive) return;

      if (!customerFeedback.trim()) {
        throw new Error(t('testDrives.validationFeedbackRequired') || 'Ulasan feedback pelanggan wajib diisi.');
      }

      if (!endOdometer.trim()) {
        throw new Error('KM Odometer akhir wajib diisi untuk rekam jejak armada.');
      }

      return testDriveApi.completeTestDriveSession(testDrive.id, {
        endOdometer: Number(endOdometer),
        postConditionStatus,
        incidentNotes: incidentNotes.trim() || undefined,
        customerFeedback: customerFeedback.trim(),
        salesNotes: salesNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success('Sesi uji kendara berhasil diselesaikan dan log KM/kondisi telah dicatat!');
      const finishedItem = testDrive;
      resetForm();
      onOpenChange(false);

      // Jika opsi proceedToQuotation dipilih, buka modal Quotation
      if (proceedToQuotation && finishedItem && onProceedToQuotation) {
        onProceedToQuotation(finishedItem);
      }
    },
    onError: (err: any) => {
      const errorMsg =
        err?.response?.data?.message || err?.message || t('common.error');
      toast.error(errorMsg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeMutation.mutate();
  };

  if (!testDrive) return null;

  const getVehicleLabel = (v?: any) => {
    if (!v) return '-';
    const brand = typeof v.brand === 'object' ? v.brand?.name : v.brand;
    const model = typeof v.model === 'object' ? v.model?.name : v.model;
    const variant = typeof v.variant === 'object' ? v.variant?.name : v.variant;
    const year = v.manufactureYear || v.year || '';
    return `${brand || ''} ${model || ''} ${variant || ''} ${year ? `(${year})` : ''}`.trim();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-emerald-600/20 text-emerald-500 flex items-center justify-center shadow">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('testDrives.completeModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('testDrives.completeModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Ringkasan Sesi Pelanggan & Unit */}
        <div className="p-3.5 rounded-[16px] bg-muted/50 border border-border/80 text-xs flex items-center justify-between my-1">
          <div>
            <span className="font-semibold text-foreground">
              {testDrive.customer.fullName}
            </span>
            <p className="text-muted-foreground text-[11px]">
              {getVehicleLabel(testDrive.vehicle)}
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            VIN: {testDrive.vehicle?.vin?.slice(-6) || 'N/A'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Log Odometer & Kondisi Pasca Uji Kendara */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-3 rounded-[14px] bg-zinc-50 border border-zinc-200/80">
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-zinc-900">
                KM Odometer Akhir <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                required
                placeholder={testDrive.startOdometer ? `Contoh: ${testDrive.startOdometer + 10}` : 'Contoh: 45210'}
                value={endOdometer}
                onChange={(e) => setEndOdometer(e.target.value)}
                className="font-mono text-xs rounded-lg h-9 bg-white"
              />
              {testDrive.startOdometer && endOdometer && Number(endOdometer) >= testDrive.startOdometer && (
                <p className="text-[11px] font-mono text-emerald-600">
                  Total jarak: +{Number(endOdometer) - testDrive.startOdometer} KM
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-zinc-900">
                Kondisi Fisik Pasca Uji Kendara <span className="text-rose-500">*</span>
              </Label>
              <select
                value={postConditionStatus}
                onChange={(e) => setPostConditionStatus(e.target.value as any)}
                className="w-full h-9 rounded-lg border border-zinc-300 bg-white text-xs px-2.5 font-medium"
              >
                <option value="AMAN_NORMAL">Aman & Normal (Tanpa Kendala)</option>
                <option value="BARET_RINGAN">Baret Ringan / Lecet Halus</option>
                <option value="INSIDEN_RUSAK">Insiden / Butuh Perbaikan Bengkel</option>
              </select>
            </div>

            {postConditionStatus === 'INSIDEN_RUSAK' && (
              <div className="sm:col-span-2 space-y-1 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                <p className="text-[11px] font-semibold text-rose-700">
                  Catatan: Mobil akan otomatis diubah statusnya menjadi "Perbaikan Bengkel" untuk diperiksa teknisi.
                </p>
                <Textarea
                  value={incidentNotes}
                  onChange={(e) => setIncidentNotes(e.target.value)}
                  placeholder="Jelaskan kendala mesin atau benturan yang terjadi di jalan..."
                  className="text-xs bg-white rounded-lg"
                  rows={2}
                />
              </div>
            )}
          </div>

          {/* Ulasan & Kesan Pelanggan (Wajib) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Star className="h-3.5 w-3.5 text-amber-500" />
                {t('testDrives.customerFeedbackLabel')}
                <span className="text-rose-500">*</span>
              </Label>
            </div>
            <Textarea
              value={customerFeedback}
              onChange={(e) => setCustomerFeedback(e.target.value)}
              placeholder={t('testDrives.customerFeedbackPlaceholder')}
              className="text-xs rounded-[12px]"
              rows={3}
              required
            />
          </div>

          {/* Catatan Tindak Lanjut Staf Sales */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('testDrives.modalSalesNotes')}
            </Label>
            <Textarea
              value={salesNotes}
              onChange={(e) => setSalesNotes(e.target.value)}
              placeholder={t('testDrives.salesNotesPlaceholder')}
              className="text-xs rounded-[12px]"
              rows={2}
            />
          </div>

          {/* Opsi Shortcut Lanjut Terbitkan Penawaran Harga (Quotation) */}
          <div className="p-3 rounded-[14px] bg-primary/5 border border-primary/20 flex items-start gap-3">
            <Checkbox
              id="proceedQuotation"
              checked={proceedToQuotation}
              onCheckedChange={(checked) => setProceedToQuotation(!!checked)}
              className="mt-0.5"
            />
            <div className="grid gap-1 leading-none">
              <label
                htmlFor="proceedQuotation"
                className="text-xs font-semibold cursor-pointer text-foreground flex items-center gap-1.5"
              >
                <FileText className="h-3.5 w-3.5 text-primary" />
                {t('testDrives.proceedQuotationLabel')}
              </label>
              <p className="text-[11px] text-muted-foreground">
                {t('testDrives.proceedQuotationHelp')}
              </p>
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
              disabled={completeMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow"
            >
              {completeMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('testDrives.completeSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
