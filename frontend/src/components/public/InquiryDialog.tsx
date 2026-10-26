import React, { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { crmApi, CreateInquiryPayload } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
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
  Car,
  CheckCircle2,
  Send,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { VehicleDetail } from '../../types/vehicle';

interface InquiryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: VehicleDetail | any;
}

/**
 * Komponen Modal Dialog untuk formulir pengajuan Inquiry publik unit kendaraan.
 * Terhubung dengan REST endpoint /api/crm/inquiries dan mematuhi standar desain
 * Luxury Monochrome serta aksesibilitas Fitts's Law (touch target >= 44px).
 */
export const InquiryDialog: React.FC<InquiryDialogProps> = ({
  open,
  onOpenChange,
  vehicle,
}) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [inquiryNotes, setInquiryNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Auto-prefill data jika pengguna terautentikasi
  useEffect(() => {
    if (user && open) {
      if (!fullName) setFullName(user.fullName || '');
      if (!email) setEmail(user.email || '');
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, open]);

  // Reset status saat dialog dibuka kembali
  useEffect(() => {
    if (open) {
      setIsSubmitted(false);
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: (payload: CreateInquiryPayload) => crmApi.createInquiry(payload),
    onSuccess: () => {
      setIsSubmitted(true);
      toast.success(t('inquiry.successDesc'), t('inquiry.successTitle'));
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.message || t('inquiry.error');
      toast.error(errorMsg, t('common.error'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !inquiryNotes.trim()) {
      return;
    }

    const payload: CreateInquiryPayload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      inquiryNotes: inquiryNotes.trim(),
      vehicleId: vehicle?.id ? Number(vehicle.id) : undefined,
      budgetRange: budgetRange ? Number(budgetRange) : undefined,
      notes: `Pertanyaan katalog publik untuk unit: ${vehicle?.variant?.model?.name || ''} ${vehicle?.variant?.name || ''} (VIN: ${vehicle?.vin || '-'})`,
    };

    mutation.mutate(payload);
  };

  const handleClose = () => {
    onOpenChange(false);
    if (isSubmitted) {
      setInquiryNotes('');
    }
  };

  const primaryPhoto =
    vehicle?.photos?.find((p: any) => p.isPrimary)?.photoUrl ||
    vehicle?.photos?.[0]?.photoUrl ||
    null;

  const isAvailable = vehicle?.status === 'AVAILABLE';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-full p-6 sm:p-8 rounded-[28px] border-border bg-card shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-2 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[8px] bg-muted/60 text-muted-foreground w-fit text-[11px] font-mono uppercase tracking-wider">
            <MessageSquare className="h-3.5 w-3.5 text-foreground" />
            <span>{t('inquiry.title')}</span>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t('inquiry.title')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {t('inquiry.subtitle')}
          </DialogDescription>
        </DialogHeader>

        {/* Vehicle Preview Card Summary */}
        {vehicle && (
          <div className="p-4 rounded-[20px] bg-muted/30 border border-border flex items-center gap-4">
            <div className="h-16 w-20 rounded-[12px] overflow-hidden bg-muted border border-border/80 shrink-0 relative">
              {primaryPhoto ? (
                <img
                  src={primaryPhoto}
                  alt={vehicle.variant?.name || 'Vehicle'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Car className="h-6 w-6 opacity-40" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <span className="text-[10px] font-mono tracking-widest text-muted-foreground uppercase block truncate">
                {vehicle.variant?.model?.brand?.name} &bull; {vehicle.variant?.model?.category}
              </span>
              <h4 className="text-sm font-bold text-foreground truncate">
                {vehicle.variant?.model?.name} {vehicle.variant?.name}
              </h4>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-foreground">
                  Rp {vehicle.price?.toLocaleString('id-ID')}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-mono font-bold ${
                    isAvailable
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                  }`}
                >
                  {isAvailable ? t('inquiry.statusAvailable') : t('inquiry.statusNotAvailable')}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Success State View */}
        {isSubmitted ? (
          <div className="py-8 text-center space-y-4 animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="h-14 w-14 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20 shadow-sm">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="text-lg font-bold text-foreground">
                {t('inquiry.successTitle')}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t('inquiry.successDesc')}
              </p>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-6 rounded-[14px] text-xs font-semibold"
              >
                {t('inquiry.close')}
              </Button>
            </div>
          </div>
        ) : (
          /* Form Content */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Input Nama Lengkap */}
            <div className="space-y-1.5">
              <Label htmlFor="inquiry-fullname" className="text-xs font-semibold text-foreground">
                {t('inquiry.fullName')} <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="inquiry-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('inquiry.fullNamePlaceholder')}
                className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                disabled={mutation.isPending}
              />
            </div>

            {/* Grid Telepon & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="inquiry-phone" className="text-xs font-semibold text-foreground">
                  {t('inquiry.phone')} <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="inquiry-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('inquiry.phonePlaceholder')}
                  className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                  disabled={mutation.isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inquiry-email" className="text-xs font-semibold text-foreground">
                  {t('inquiry.email')}
                </Label>
                <Input
                  id="inquiry-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('inquiry.emailPlaceholder')}
                  className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                  disabled={mutation.isPending}
                />
              </div>
            </div>

            {/* Input Estimasi Anggaran (Opsional) */}
            <div className="space-y-1.5">
              <Label htmlFor="inquiry-budget" className="text-xs font-semibold text-foreground">
                {t('inquiry.budgetRange')}
              </Label>
              <Input
                id="inquiry-budget"
                type="number"
                min="0"
                step="1000000"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                placeholder={t('inquiry.budgetPlaceholder')}
                className="h-11 rounded-[12px] bg-background border-border text-xs font-mono focus-visible:ring-1"
                disabled={mutation.isPending}
              />
            </div>

            {/* Input Catatan Pesan / Pertanyaan */}
            <div className="space-y-1.5">
              <Label htmlFor="inquiry-message" className="text-xs font-semibold text-foreground">
                {t('inquiry.message')} <span className="text-rose-500">*</span>
              </Label>
              <textarea
                id="inquiry-message"
                required
                rows={3}
                value={inquiryNotes}
                onChange={(e) => setInquiryNotes(e.target.value)}
                placeholder={t('inquiry.messagePlaceholder')}
                className="w-full p-3 rounded-[12px] bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none disabled:opacity-50"
                disabled={mutation.isPending}
              />
            </div>

            {/* Dialog Footer Actions */}
            <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={mutation.isPending}
                className="min-h-[44px] rounded-[14px] text-xs font-semibold"
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending || !fullName.trim() || !phone.trim() || !inquiryNotes.trim()}
                className="min-h-[44px] rounded-[14px] text-xs font-semibold px-6 shadow-md"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t('inquiry.submitting')}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    {t('inquiry.submit')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
