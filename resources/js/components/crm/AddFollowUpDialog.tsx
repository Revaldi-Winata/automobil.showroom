import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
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
import { Checkbox } from '../ui/checkbox';
import { Calendar, Loader2 } from 'lucide-react';

interface AddFollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId: number;
  customerName?: string;
}

export const AddFollowUpDialog: React.FC<AddFollowUpDialogProps> = ({
  open,
  onOpenChange,
  leadId,
  customerName,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Helper to format ISO string to datetime-local input
  const getInitialDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const [scheduledDate, setScheduledDate] = useState<string>(getInitialDateTime());
  const [isCompleted, setIsCompleted] = useState<boolean>(true);
  const [actualDate, setActualDate] = useState<string>(getInitialDateTime());
  const [outcomeStatus, setOutcomeStatus] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const resetForm = () => {
    setScheduledDate(getInitialDateTime());
    setIsCompleted(true);
    setActualDate(getInitialDateTime());
    setOutcomeStatus('');
    setNotes('');
    setErrorMsg('');
  };

  const followUpMutation = useMutation({
    mutationFn: async () => {
      return crmApi.createFollowUp(leadId, {
        scheduledDate: new Date(scheduledDate).toISOString(),
        actualDate: isCompleted && actualDate ? new Date(actualDate).toISOString() : undefined,
        notes: notes.trim(),
        outcomeStatus: outcomeStatus.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-lead', leadId] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      toast.success(t('crm.followUp.saved'));
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err.message || t('crm.followUp.errorSaving');
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setErrorMsg(t('crm.followUp.notesRequired'));
      return;
    }
    setErrorMsg('');
    followUpMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-[24px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-[10px] bg-primary/10 flex items-center justify-center text-primary">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('crm.followUp.title')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {customerName ? `Pelanggan: ${customerName}` : t('crm.followUp.desc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Scheduled Date */}
          <div className="space-y-1.5">
            <Label htmlFor="fu-sched" className="text-xs font-semibold">
              {t('crm.followUp.scheduledDate')} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="fu-sched"
              type="datetime-local"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="rounded-[12px] h-9 text-xs font-mono"
              required
            />
          </div>

          {/* Completed Checkbox */}
          <div className="flex items-center space-x-2 pt-1">
            <Checkbox
              id="fu-completed"
              checked={isCompleted}
              onCheckedChange={(checked) => setIsCompleted(Boolean(checked))}
            />
            <Label
              htmlFor="fu-completed"
              className="text-xs font-medium cursor-pointer text-muted-foreground"
            >
              {t('crm.followUp.isCompleted')}
            </Label>
          </div>

          {/* Actual Date if completed */}
          {isCompleted && (
            <div className="space-y-1.5 animate-in fade-in duration-200">
              <Label htmlFor="fu-actual" className="text-xs font-semibold">
                {t('crm.followUp.actualDate')}
              </Label>
              <Input
                id="fu-actual"
                type="datetime-local"
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>
          )}

          {/* Outcome Status */}
          <div className="space-y-1.5">
            <Label htmlFor="fu-outcome" className="text-xs font-semibold">
              {t('crm.followUp.outcome')}
            </Label>
            <Input
              id="fu-outcome"
              placeholder={t('crm.followUp.outcomePlaceholder')}
              value={outcomeStatus}
              onChange={(e) => setOutcomeStatus(e.target.value)}
              className="rounded-[12px] h-9 text-xs"
            />
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="fu-notes" className="text-xs font-semibold">
              {t('crm.followUp.notes')} <span className="text-destructive">*</span>
            </Label>
            <textarea
              id="fu-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('crm.followUp.notesPlaceholder')}
              className={`w-full rounded-[12px] border bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${
                errorMsg ? 'border-destructive' : 'border-input'
              }`}
            />
            {errorMsg && <p className="text-[10px] text-destructive">{errorMsg}</p>}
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
              disabled={followUpMutation.isPending}
              className="rounded-[10px] text-xs h-9 font-semibold"
            >
              {followUpMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  {t('crm.modal.saving')}
                </>
              ) : (
                t('crm.followUp.save')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
