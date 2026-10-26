import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi, CreateTestDrivePayload } from '../../services/api';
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
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  KeyRound,
  UserCheck,
} from 'lucide-react';
import { VehicleDetail } from '../../types/vehicle';

interface TestDriveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: VehicleDetail | any;
}

// Slot jam test drive yang tersedia di showroom (antara 09:00 - 17:00)
const TIME_SLOTS = [
  '09:00',
  '10:30',
  '12:00',
  '13:30',
  '15:00',
  '16:30',
];

/**
 * Komponen Modal Dialog untuk reservasi jadwal sesi Test Drive armada unit showroom.
 * Menegakkan Invariant Bisnis TC-DRV-01:
 * 1. Armada kendaraan wajib berstatus AVAILABLE.
 * 2. Buffer jeda minimal 2 jam antar-sesi pada unit kendaraan yang sama.
 * 3. Verifikasi nomor SIM A pengemudi yang sah.
 */
export const TestDriveDialog: React.FC<TestDriveDialogProps> = ({
  open,
  onOpenChange,
  vehicle,
}) => {
  const { t } = useLanguage();
  const { user, isAuthenticated, demoLogin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Hitung tanggal minimum (hari ini) dalam format YYYY-MM-DD
  const todayStr = new Date().toISOString().split('T')[0];

  const [scheduledDate, setScheduledDate] = useState(todayStr);
  const [scheduledTime, setScheduledTime] = useState('10:30');
  const [driverLicenseNo, setDriverLicenseNo] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isDemoLoggingIn, setIsDemoLoggingIn] = useState(false);

  // Auto-prefill data pengguna jika sudah terautentikasi
  useEffect(() => {
    if (user && open) {
      if (!fullName) setFullName(user.fullName || '');
      if (!email) setEmail(user.email || '');
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, open]);

  // Reset status sukses ketika dialog dibuka ulang
  useEffect(() => {
    if (open) {
      setIsSubmitted(false);
    }
  }, [open]);

  const mutation = useMutation({
    mutationFn: (payload: CreateTestDrivePayload) =>
      testDriveApi.createTestDrive(payload),
    onSuccess: () => {
      setIsSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success(t('testDrive.successDesc'), t('testDrive.successTitle'));
    },
    onError: (err: any) => {
      // Tangani penolakan invariant buffer 2 jam atau status kendaraan
      const status = err.response?.status;
      const errorData = err.response?.data;

      if (status === 409) {
        toast.error(
          errorData?.message || t('testDrive.conflictError'),
          'Invariant TC-DRV-01'
        );
      } else {
        const errorMsg = errorData?.message || t('testDrive.genericError');
        toast.error(errorMsg, t('common.error'));
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!vehicle?.id) return;
    if (!driverLicenseNo.trim() || driverLicenseNo.trim().length < 5) return;
    if (!scheduledDate || !scheduledTime) return;

    // Susun waktu dalam ISO 8601 UTC string
    const combinedIso = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();

    const payload: CreateTestDrivePayload = {
      vehicleId: Number(vehicle.id),
      scheduledDate: combinedIso,
      driverLicenseNo: driverLicenseNo.trim(),
    };

    mutation.mutate(payload);
  };

  const handleDemoCustomerLogin = async () => {
    try {
      setIsDemoLoggingIn(true);
      await demoLogin('CUSTOMER');
      toast.success(
        t('testDrive.demoLoginSuccess'),
        t('testDrive.demoLoginTitle')
      );
    } catch {
      toast.error(t('testDrive.demoLoginError'), t('common.error'));
    } finally {
      setIsDemoLoggingIn(false);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    if (isSubmitted) {
      setNotes('');
    }
  };

  const primaryPhoto =
    vehicle?.photos?.find((p: any) => p.isPrimary)?.photoUrl ||
    vehicle?.photos?.[0]?.photoUrl ||
    null;

  const isAvailable = vehicle?.status === 'AVAILABLE';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl w-full p-6 sm:p-8 rounded-[28px] border-border bg-card shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="space-y-2 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[8px] bg-muted/60 text-muted-foreground w-fit text-[11px] font-mono uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-foreground" />
            <span>{t('testDrive.vehicleFleet')}</span>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {t('testDrive.dialogTitle')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            {t('testDrive.dialogSubtitle')}
          </DialogDescription>
        </DialogHeader>

        {/* Vehicle Preview Card */}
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
                  VIN: {vehicle.vin}
                </span>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[6px] text-[10px] font-mono font-bold ${
                    isAvailable
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {vehicle.status}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Warning Banner: Unit Not Available (Invariant TC-DRV-01) */}
        {!isAvailable && (
          <div className="p-4 rounded-[16px] bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <span className="font-bold block">
                {t('testDrive.unitUnavailable', { status: vehicle?.status || 'UNKNOWN' })}
              </span>
              <p className="text-[11px] opacity-90 leading-relaxed">
                {t('testDrive.unitUnavailableDesc')}
              </p>
            </div>
          </div>
        )}

        {/* Auth Notice Banner jika pengunjung belum login */}
        {!isAuthenticated && (
          <div className="p-4 rounded-[16px] bg-muted/50 border border-border space-y-3">
            <div className="flex items-start gap-3">
              <UserCheck className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-foreground">
                  {t('testDrive.loginRequiredTitle')}
                </h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {t('testDrive.loginRequiredDesc')}
                </p>
              </div>
            </div>
            <div className="pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDemoCustomerLogin}
                disabled={isDemoLoggingIn}
                className="w-full h-11 min-h-[44px] rounded-[12px] text-xs font-semibold gap-2 border-border/80"
              >
                {isDemoLoggingIn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" />
                )}
                {t('testDrive.demoCustomerLogin')}
              </Button>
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
                {t('testDrive.successTitle')}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t('testDrive.successDesc')}
              </p>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-6 rounded-[14px] text-xs font-semibold"
              >
                {t('testDrive.close')}
              </Button>
            </div>
          </div>
        ) : (
          /* Form Content */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Grid Jadwal Tanggal & Jam Sesi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="td-date" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{t('testDrive.scheduledDate')}</span>
                  <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="td-date"
                  type="date"
                  required
                  min={todayStr}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                  disabled={mutation.isPending || !isAvailable}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="td-time" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{t('testDrive.scheduledTime')}</span>
                  <span className="text-rose-500">*</span>
                </Label>
                <select
                  id="td-time"
                  required
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="h-11 w-full px-3 rounded-[12px] bg-background border border-border text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                  disabled={mutation.isPending || !isAvailable}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot} WIB
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Invariant TC-DRV-01 Buffer Alert Box */}
            <div className="p-3 rounded-[14px] bg-muted/40 border border-border text-[11px] text-muted-foreground flex items-start gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-foreground mt-0.5" />
              <p className="leading-relaxed">
                {t('testDrive.bufferWarning')}
              </p>
            </div>

            {/* Input Nomor SIM A (Wajib Valid) */}
            <div className="space-y-1.5">
              <Label htmlFor="td-license" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-foreground" />
                <span>{t('testDrive.driverLicenseNo')}</span>
                <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="td-license"
                type="text"
                required
                minLength={5}
                value={driverLicenseNo}
                onChange={(e) => setDriverLicenseNo(e.target.value)}
                placeholder={t('testDrive.driverLicensePlaceholder')}
                className="h-11 rounded-[12px] bg-background border-border text-xs font-mono uppercase focus-visible:ring-1"
                disabled={mutation.isPending || !isAvailable}
              />
              <span className="text-[10px] text-muted-foreground block pt-0.5">
                {t('testDrive.driverLicenseHelp')}
              </span>
            </div>

            {/* Grid Informasi Pengemudi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="td-fullname" className="text-xs font-semibold text-foreground">
                  {t('testDrive.fullName')}
                </Label>
                <Input
                  id="td-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('testDrive.fullNamePlaceholder')}
                  className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                  disabled={mutation.isPending || !isAvailable}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="td-phone" className="text-xs font-semibold text-foreground">
                  {t('testDrive.phone')}
                </Label>
                <Input
                  id="td-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('testDrive.phonePlaceholder')}
                  className="h-11 rounded-[12px] bg-background border-border text-xs focus-visible:ring-1"
                  disabled={mutation.isPending || !isAvailable}
                />
              </div>
            </div>

            {/* Input Catatan / Preferensi Rute */}
            <div className="space-y-1.5">
              <Label htmlFor="td-notes" className="text-xs font-semibold text-foreground">
                {t('testDrive.notes')}
              </Label>
              <textarea
                id="td-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('testDrive.notesPlaceholder')}
                className="w-full p-3 rounded-[12px] bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none disabled:opacity-50"
                disabled={mutation.isPending || !isAvailable}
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
                disabled={
                  mutation.isPending ||
                  !isAvailable ||
                  !isAuthenticated ||
                  !driverLicenseNo.trim() ||
                  driverLicenseNo.trim().length < 5
                }
                className="min-h-[44px] rounded-[14px] text-xs font-semibold px-6 shadow-md"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    {t('testDrive.submitting')}
                  </>
                ) : (
                  <>
                    <Calendar className="h-4 w-4 mr-2" />
                    {t('testDrive.submit')}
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
