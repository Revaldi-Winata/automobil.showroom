import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { testDriveApi, vehicleApi, userApi, crmApi } from '../../services/api';
import { VehicleListItem } from '../../types/vehicle';
import { Lead } from '../../types/crm';
import { User } from '../../types/auth';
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
import { Calendar, ShieldCheck, Loader2 } from 'lucide-react';

interface CreateTestDriveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialVehicleId?: number;
  initialCustomerId?: number;
  initialBookingSource?: 'OFFLINE_WALKIN' | 'SALES_ONLINE' | 'CUSTOMER_SELF';
}

/**
 * Modal pembuatan reservasi jadwal Test Drive baru dari Backoffice.
 * Menegakkan Invariant TC-DRV-01: status armada wajib AVAILABLE,
 * jeda buffer minimal 2 jam antar-sesi, dan verifikasi SIM A.
 */
export const CreateTestDriveModal: React.FC<CreateTestDriveModalProps> = ({
  open,
  onOpenChange,
  initialVehicleId,
  initialCustomerId,
  initialBookingSource = 'OFFLINE_WALKIN',
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [bookingSource, setBookingSource] = useState<'OFFLINE_WALKIN' | 'SALES_ONLINE' | 'CUSTOMER_SELF'>(initialBookingSource);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(initialVehicleId ? String(initialVehicleId) : '');
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [driverLicenseNo, setDriverLicenseNo] = useState<string>('');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [assignedSalesId, setAssignedSalesId] = useState<string>('');

  React.useEffect(() => {
    if (initialVehicleId) setSelectedVehicleId(String(initialVehicleId));
    if (initialBookingSource) setBookingSource(initialBookingSource);
  }, [initialVehicleId, initialBookingSource, open]);

  // 1. Ambil daftar kendaraan showroom yang berstatus AVAILABLE
  const { data: vehiclesData, isLoading: isLoadingVehicles } = useQuery({
    queryKey: ['available-vehicles-for-test-drive'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
    enabled: open,
  });

  // 2. Ambil daftar prospek / lead untuk pemilihan customer
  const { data: leadsData, isLoading: isLoadingLeads } = useQuery({
    queryKey: ['leads-for-test-drive'],
    queryFn: () => crmApi.getLeads({ limit: 100 }),
    enabled: open,
  });

  // 3. Ambil daftar staf sales untuk penugasan pendamping
  const { data: salesUsersData, isLoading: isLoadingSales } = useQuery({
    queryKey: ['sales-users-for-test-drive'],
    queryFn: () => userApi.getUsers({ role: 'SALES', limit: 100 }),
    enabled: open,
  });

  const availableVehicles: VehicleListItem[] = vehiclesData?.data?.items || [];
  const leads: Lead[] = leadsData?.data?.items || [];
  const salesUsers: User[] = salesUsersData?.data?.items || [];

  // Sinkronkan data customer saat lead dipilih
  const handleLeadChange = (val: string) => {
    setSelectedLeadId(val);
    const chosen = leads.find((l) => String(l.id) === val);
    if (chosen && chosen.assignedSalesId) {
      setAssignedSalesId(String(chosen.assignedSalesId));
    }
  };

  const resetForm = () => {
    setSelectedVehicleId('');
    setSelectedLeadId('');
    setDriverLicenseNo('');
    setScheduledDate('');
    setAssignedSalesId('');
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const chosenLead = leads.find((l) => String(l.id) === selectedLeadId);
      if (!chosenLead) {
        throw new Error('Data customer / lead wajib dipilih.');
      }

      // Format ISO 8601 string
      const isoDate = new Date(scheduledDate).toISOString();

      return testDriveApi.createTestDrive({
        vehicleId: Number(selectedVehicleId),
        customerId: chosenLead.customerId,
        scheduledDate: isoDate,
        driverLicenseNo: driverLicenseNo.trim(),
        bookingSource,
        assignedSalesId: assignedSalesId ? Number(assignedSalesId) : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success(t('testDrives.createSuccess'));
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
    if (!selectedVehicleId || !selectedLeadId || !scheduledDate || !driverLicenseNo) {
      toast.error(t('common.error'));
      return;
    }
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-card border-border rounded-[24px] shadow-2xl p-6">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary flex items-center justify-center text-primary-foreground shadow">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold">
                {t('testDrives.createModalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('testDrives.createModalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Banner Kepatuhan Invariant TC-DRV-01 */}
        <div className="p-3 rounded-[12px] bg-muted/60 border border-border/80 flex items-start gap-3 my-2 text-xs">
          <ShieldCheck className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <span className="font-semibold text-foreground">
              Invariant TC-DRV-01 Compliance Guard
            </span>
            <p className="text-muted-foreground text-[11px] leading-relaxed">
              {t('testDrive.bufferWarning')}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Pemilihan Kendaraan Showroom */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('testDrives.selectVehicle')} <span className="text-rose-500">*</span>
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
                        : t('testDrives.selectVehicle')
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-60 rounded-[12px]">
                  {availableVehicles.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.brand} {v.model} {v.variant} ({v.manufactureYear}) - {v.color}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 2. Pemilihan Customer / Prospek */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('testDrives.selectCustomer')} <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={selectedLeadId}
                onValueChange={handleLeadChange}
                disabled={isLoadingLeads}
              >
                <SelectTrigger className="h-10 rounded-[12px]">
                  <SelectValue
                    placeholder={
                      isLoadingLeads
                        ? t('common.loading')
                        : t('testDrives.selectCustomer')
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 3. Nomor SIM A */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('testDrives.licenseNo')} <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                value={driverLicenseNo}
                onChange={(e) => setDriverLicenseNo(e.target.value)}
                placeholder="SIMA-3171012345670001"
                className="font-mono text-xs rounded-[12px]"
                required
              />
              <p className="text-[10px] text-muted-foreground">
                {t('testDrives.licenseHelp')}
              </p>
            </div>

            {/* 4. Jadwal Sesi Tanggal & Waktu */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                {t('testDrives.scheduledDateLabel')} <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="datetime-local"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="text-xs rounded-[12px]"
                required
              />
            </div>
          </div>

          {/* 5. Staf Sales Pendamping */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              {t('testDrives.assignedSalesLabel')}
            </Label>
            <Select
              value={assignedSalesId}
              onValueChange={setAssignedSalesId}
              disabled={isLoadingSales}
            >
              <SelectTrigger className="h-10 rounded-[12px]">
                <SelectValue
                  placeholder={
                    isLoadingSales
                      ? t('common.loading')
                      : t('testDrives.assignedSalesLabel')
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-60 rounded-[12px]">
                {salesUsers.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)}>
                    {u.fullName} ({u.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
              disabled={createMutation.isPending}
              className="rounded-[12px] text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 shadow"
            >
              {createMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              {t('testDrives.scheduleNew')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
