import React, { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi } from '../../services/api';
import { TestDriveItem, TestDriveStatus } from '../../types/sales';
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
import { Clock, ShieldCheck, AlertTriangle, Loader2, Car, User } from 'lucide-react';

interface ConfirmOrRescheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testDrive: TestDriveItem | null;
}

/**
 * Modal aksi untuk mengonfirmasi, menjadwalkan ulang (Reschedule),
 * atau membatalkan sesi Test Drive yang masih aktif.
 */
export const ConfirmOrRescheduleModal: React.FC<ConfirmOrRescheduleModalProps> = ({
  open,
  onOpenChange,
  testDrive,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<TestDriveStatus>('CONFIRMED');
  const [rescheduledDate, setRescheduledDate] = useState<string>('');
  const [salesNotes, setSalesNotes] = useState<string>('');

  useEffect(() => {
    if (testDrive) {
      setStatus(
        testDrive.status === 'REQUESTED' ? 'CONFIRMED' : testDrive.status
      );
      setSalesNotes(testDrive.salesNotes || '');
      setRescheduledDate('');
    }
  }, [testDrive]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!testDrive) return;

      if (status === 'RESCHEDULED' && !rescheduledDate) {
        throw new Error(t('testDrives.validationRescheduleDateRequired'));
      }

      const isoRescheduled = rescheduledDate
        ? new Date(rescheduledDate).toISOString()
        : undefined;

      return testDriveApi.updateTestDriveStatus(testDrive.id, {
        status: status as any,
        rescheduledDate: isoRescheduled,
        salesNotes: salesNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success(t('testDrives.statusUpdateSuccess'));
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
    updateMutation.mutate();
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

  const formattedDate = new Date(testDrive.scheduledDate).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('testDrives.confirmModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('testDrives.confirmModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Ringkasan Unit & Customer */}
        <div className="p-4 rounded-[16px] bg-muted/50 border border-border/80 space-y-3 my-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-bold text-foreground">
                {testDrive.customer.fullName}
              </span>
              <span className="text-muted-foreground">({testDrive.customer.phone})</span>
            </div>
            {testDrive.driverLicenseNo ? (
              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                <ShieldCheck className="h-3 w-3 mr-1" />
                SIM A: {testDrive.driverLicenseNo}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">
                <AlertTriangle className="h-3 w-3 mr-1" />
                {t('testDrives.simMissing')}
              </Badge>
            )}
          </div>

          <div className="flex items-center justify-between text-muted-foreground pt-1 border-t border-border/40">
            <div className="flex items-center gap-2">
              <Car className="h-4 w-4 text-muted-foreground" />
              <span>
                {getVehicleLabel(testDrive.vehicle)}
              </span>
            </div>
            <span className="font-mono text-[11px] text-foreground font-semibold">
              {formattedDate}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Target Status Selection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('testDrives.modalTargetStatus')} <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as TestDriveStatus)}
            >
              <SelectTrigger className="h-10 rounded-[12px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-[12px]">
                <SelectItem value="CONFIRMED">
                  {t('testDrives.status.CONFIRMED')}
                </SelectItem>
                <SelectItem value="RESCHEDULED">
                  {t('testDrives.status.RESCHEDULED')}
                </SelectItem>
                <SelectItem value="CANCELLED">
                  {t('testDrives.status.CANCELLED')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Conditional Reschedule Date Input */}
          {status === 'RESCHEDULED' && (
            <div className="space-y-1.5 p-3 rounded-[12px] bg-amber-500/10 border border-amber-500/30">
              <Label className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                {t('testDrives.modalNewDate')} <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="datetime-local"
                value={rescheduledDate}
                onChange={(e) => setRescheduledDate(e.target.value)}
                className="text-xs rounded-[12px] bg-background"
                required={status === 'RESCHEDULED'}
              />
              <p className="text-[10px] text-amber-600 dark:text-amber-400">
                {t('testDrive.bufferWarning')}
              </p>
            </div>
          )}

          {/* Catatan Operasional Staf Sales */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('testDrives.modalSalesNotes')}
            </Label>
            <Textarea
              value={salesNotes}
              onChange={(e) => setSalesNotes(e.target.value)}
              placeholder={t('testDrives.salesNotesPlaceholder')}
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
              disabled={updateMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
            >
              {updateMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('testDrives.modalSubmitStatus')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
