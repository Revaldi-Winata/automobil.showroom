import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { crmApi } from '../../services/api';
import { LeadSource } from '../../types/crm';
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
import { UserPlus, Loader2 } from 'lucide-react';

interface AddLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  salesReps?: Array<{ id: number; fullName: string; role: string }>;
}

export const AddLeadDialog: React.FC<AddLeadDialogProps> = ({
  open,
  onOpenChange,
  salesReps = [],
}) => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState<LeadSource>('WALK_IN');
  const [budgetRange, setBudgetRange] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [assignedSalesId, setAssignedSalesId] = useState<string>('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const canAssign = role === 'ADMIN' || role === 'SALES_MANAGER';

  const resetForm = () => {
    setFullName('');
    setPhone('');
    setEmail('');
    setSource('WALK_IN');
    setBudgetRange('');
    setNotes('');
    setAssignedSalesId('');
    setFormErrors({});
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      // 1. Create lead/inquiry via crmApi
      const inquiryRes = await crmApi.createInquiry({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        inquiryNotes: notes.trim() || 'Tamu showroom walk-in / prospek baru',
        source,
        budgetRange: budgetRange ? Number(budgetRange) : undefined,
        notes: notes.trim() || undefined,
      });

      const leadId = inquiryRes?.data?.leadId;

      // 2. If assignedSalesId selected and leadId available, assign
      if (leadId && assignedSalesId) {
        await crmApi.assignLead(leadId, { assignedSalesId: Number(assignedSalesId) });
      }

      return inquiryRes;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['crm-leads'] });
      queryClient.invalidateQueries({ queryKey: ['crm-summary'] });
      toast.success(t('crm.modal.leadCreated'));
      resetForm();
      onOpenChange(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err.message || 'Gagal menyimpan prospek baru';
      toast.error(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = t('crm.modal.fullNameRequired');
    }
    if (!phone.trim()) {
      errors.phone = t('crm.modal.phoneRequired');
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-[24px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-[10px] bg-primary/10 flex items-center justify-center text-primary">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('crm.modal.addLeadTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('crm.modal.addLeadDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Full Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lead-fullname" className="text-xs font-semibold">
                {t('crm.modal.fullName')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lead-fullname"
                placeholder="Contoh: Hendra Wijaya"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={`rounded-[12px] h-9 text-xs ${
                  formErrors.fullName ? 'border-destructive' : ''
                }`}
              />
              {formErrors.fullName && (
                <p className="text-[10px] text-destructive">{formErrors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-phone" className="text-xs font-semibold">
                {t('crm.modal.phone')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lead-phone"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`rounded-[12px] h-9 text-xs ${
                  formErrors.phone ? 'border-destructive' : ''
                }`}
              />
              {formErrors.phone && (
                <p className="text-[10px] text-destructive">{formErrors.phone}</p>
              )}
            </div>
          </div>

          {/* Email & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lead-email" className="text-xs font-semibold">
                {t('crm.modal.email')}
              </Label>
              <Input
                id="lead-email"
                type="email"
                placeholder="hendra@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-[12px] h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-source" className="text-xs font-semibold">
                {t('crm.modal.source')}
              </Label>
              <Select value={source} onValueChange={(val) => setSource(val as LeadSource)}>
                <SelectTrigger id="lead-source" className="rounded-[12px] h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-[12px]">
                  <SelectItem value="WALK_IN">{t('crm.source.WALK_IN')}</SelectItem>
                  <SelectItem value="PHONE_INQUIRY">{t('crm.source.PHONE_INQUIRY')}</SelectItem>
                  <SelectItem value="WEBSITE_CATALOG">{t('crm.source.WEBSITE_CATALOG')}</SelectItem>
                  <SelectItem value="SOCIAL_MEDIA">{t('crm.source.SOCIAL_MEDIA')}</SelectItem>
                  <SelectItem value="REFERRAL">{t('crm.source.REFERRAL')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Budget Range & Assigned Sales Rep */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="lead-budget" className="text-xs font-semibold">
                {t('crm.modal.budget')}
              </Label>
              <Input
                id="lead-budget"
                type="number"
                min="0"
                step="10000000"
                placeholder="Contoh: 650000000"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="rounded-[12px] h-9 text-xs font-mono"
              />
            </div>

            {canAssign ? (
              <div className="space-y-1.5">
                <Label htmlFor="lead-sales" className="text-xs font-semibold">
                  {t('crm.modal.assignedSales')}
                </Label>
                <Select value={assignedSalesId} onValueChange={setAssignedSalesId}>
                  <SelectTrigger id="lead-sales" className="rounded-[12px] h-9 text-xs">
                    <SelectValue placeholder="Pilih Sales Rep..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-[12px]">
                    {salesReps.map((rep) => (
                      <SelectItem key={rep.id} value={String(rep.id)}>
                        {rep.fullName} ({rep.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>

          {/* Notes / Vehicle Preference */}
          <div className="space-y-1.5">
            <Label htmlFor="lead-notes" className="text-xs font-semibold">
              {t('crm.modal.notes')}
            </Label>
            <textarea
              id="lead-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Mencari Innova Zenix Hybrid warna hitam, tertarik test drive akhir pekan ini..."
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
              disabled={createMutation.isPending}
              className="rounded-[10px] text-xs h-9 font-semibold"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  {t('crm.modal.saving')}
                </>
              ) : (
                t('crm.modal.submitLead')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
