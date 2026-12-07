import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { crmApi } from '../../services/api';
import type { CrmFollowUp, FollowUpMethod, Lead } from '../../types/crm';
import { FOLLOW_UP_METHOD_OPTIONS } from '../../utils/followUpMeta';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';

interface AddFollowUpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: number;
  customerName?: string;
  initialFollowUp?: CrmFollowUp | null;
}

const toLocalDateTimeInput = (isoString?: string) => {
  const date = isoString ? new Date(isoString) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export const AddFollowUpDialog: React.FC<AddFollowUpDialogProps> = ({
  open, onOpenChange, leadId, customerName, initialFollowUp,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(initialFollowUp);
  const isStandalone = !leadId && !isEdit;

  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [method, setMethod] = useState<FollowUpMethod>('WHATSAPP_CHAT');
  const [scheduledDate, setScheduledDate] = useState(toLocalDateTimeInput());
  const [isCompleted, setIsCompleted] = useState(false);
  const [actualDate, setActualDate] = useState(toLocalDateTimeInput());
  const [outcomeStatus, setOutcomeStatus] = useState('');
  const [notes, setNotes] = useState('');

  const { data: leadsRes, isLoading: isLeadsLoading, isError: isLeadsError } = useQuery({
    queryKey: ['crm-leads', 'select'],
    queryFn: () => crmApi.getLeads({ limit: 50 }),
    enabled: open && isStandalone,
  });

  const leadOptions: Lead[] = leadsRes?.data?.items || [];

  useEffect(() => {
    if (!open) return;
    if (initialFollowUp) {
      setMethod((initialFollowUp.method || initialFollowUp.followUpMethod || 'WHATSAPP_CHAT') as FollowUpMethod);
      setScheduledDate(toLocalDateTimeInput(initialFollowUp.scheduledDate));
      setNotes(initialFollowUp.notes || '');
      setIsCompleted(false);
      setOutcomeStatus('');
    } else {
      setSelectedLeadId(leadId ? String(leadId) : '');
      setMethod('WHATSAPP_CHAT');
      setScheduledDate(toLocalDateTimeInput());
      setIsCompleted(false);
      setActualDate(toLocalDateTimeInput());
      setOutcomeStatus('');
      setNotes('');
    }
  }, [open, initialFollowUp, leadId]);

  const targetLeadId = leadId ?? (selectedLeadId ? Number(selectedLeadId) : 0);

  const mutation = useMutation({
    mutationFn: async () => {
      if (initialFollowUp) {
        return crmApi.updateFollowUp(initialFollowUp.id, {
          method,
          scheduledDate: new Date(scheduledDate).toISOString(),
          notes: notes.trim(),
        });
      }
      return crmApi.createFollowUp(targetLeadId, {
        method,
        scheduledDate: new Date(scheduledDate).toISOString(),
        notes: notes.trim(),
        isCompleted,
        actualDate: isCompleted && actualDate ? new Date(actualDate).toISOString() : undefined,
        outcomeStatus: isCompleted ? outcomeStatus.trim() : undefined,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['crm-activities'] });
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      if (targetLeadId) queryClient.invalidateQueries({ queryKey: ['crm-lead', targetLeadId] });
      toast.success(res?.message || (isEdit ? 'Jadwal kontak berhasil diperbarui.' : 'Jadwal kontak berhasil disimpan.'));
      onOpenChange(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Gagal menyimpan jadwal kontak.');
    },
  });

  const initialMethod = (initialFollowUp?.method || initialFollowUp?.followUpMethod || 'WHATSAPP_CHAT') as FollowUpMethod;
  const initialScheduled = initialFollowUp ? toLocalDateTimeInput(initialFollowUp.scheduledDate) : '';
  const isDirty = isEdit
    ? method !== initialMethod || scheduledDate !== initialScheduled || notes.trim() !== (initialFollowUp?.notes || '').trim()
    : true;

  const isFormValid =
    Boolean(scheduledDate) && notes.trim().length >= 3 && (isEdit || targetLeadId > 0) && (!isCompleted || outcomeStatus.trim().length >= 3) && isDirty;

  return (
    <Dialog open={open} onOpenChange={(next) => !mutation.isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>{isEdit ? 'Ubah Jadwal Kontak' : 'Buat Jadwal Kontak'}</span>
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Perbarui agenda tindak lanjut untuk ${initialFollowUp?.lead?.customer?.fullName || 'Tamu Showroom'}.`
              : customerName
                ? `Pelanggan: ${customerName}`
                : 'Jadwalkan agenda tindak lanjut baru untuk prospek showroom.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => { e.preventDefault(); if (isFormValid && !mutation.isPending) mutation.mutate(); }} className="space-y-4 py-2">
          {isStandalone && (
            <div className="space-y-1.5">
              <Label htmlFor="fu-lead">Prospek / Pelanggan <span className="text-destructive">*</span></Label>
              <Select value={selectedLeadId} onValueChange={setSelectedLeadId}>
                <SelectTrigger id="fu-lead">
                  <SelectValue placeholder={isLeadsLoading ? 'Memuat prospek...' : isLeadsError ? 'Gagal memuat prospek' : 'Pilih prospek'} />
                </SelectTrigger>
                <SelectContent>
                  {isLeadsLoading && <SelectItem value="loading" disabled>Memuat prospek...</SelectItem>}
                  {isLeadsError && <SelectItem value="error" disabled>Gagal memuat prospek</SelectItem>}
                  {!isLeadsLoading && !isLeadsError && leadOptions.length === 0 && (
                    <SelectItem value="empty" disabled>Belum ada prospek tersedia</SelectItem>
                  )}
                  {leadOptions.map((lead) => (
                    <SelectItem key={lead.id} value={String(lead.id)}>
                      {lead.customer?.fullName || 'Tamu Showroom'} ({lead.leadCode || `#${lead.id}`})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fu-method">Metode Kontak <span className="text-destructive">*</span></Label>
            <Select value={method} onValueChange={(v) => setMethod(v as FollowUpMethod)}>
              <SelectTrigger id="fu-method"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FOLLOW_UP_METHOD_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fu-sched">Tanggal & Waktu Jadwal <span className="text-destructive">*</span></Label>
            <Input id="fu-sched" type="datetime-local" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="font-mono tabular-nums" required />
          </div>

          {!isEdit && (
            <div className="flex items-center space-x-2 pt-1">
              <Checkbox id="fu-completed" checked={isCompleted} onCheckedChange={(checked) => setIsCompleted(Boolean(checked))} />
              <Label htmlFor="fu-completed" className="cursor-pointer text-muted-foreground">Sudah terlaksana</Label>
            </div>
          )}

          {!isEdit && isCompleted && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="fu-actual">Waktu Realisasi</Label>
                <Input id="fu-actual" type="datetime-local" value={actualDate} onChange={(e) => setActualDate(e.target.value)} className="font-mono tabular-nums" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fu-outcome">Hasil Tindak Lanjut <span className="text-destructive">*</span></Label>
                <Textarea id="fu-outcome" rows={2} maxLength={1000} value={outcomeStatus} onChange={(e) => setOutcomeStatus(e.target.value)} placeholder="Ringkasan respon konsumen..." />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fu-notes">Rencana Pembahasan <span className="text-destructive">*</span></Label>
            <Textarea id="fu-notes" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tuliskan topik follow-up (min. 3 karakter)..." />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>Batal</Button>
            <Button type="submit" disabled={mutation.isPending || !isFormValid}>
              {mutation.isPending ? (<><Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />Menyimpan...</>) : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
