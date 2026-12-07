import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testDriveApi, vehicleApi, userApi, crmApi } from '../../services/api';
import { TestDriveItem } from '../../types/sales';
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
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { DatePicker } from '../ui/date-picker';
import { Calendar, Clock, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Badge } from '../ui/badge';

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30',
];

export interface TestDriveScheduleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode?: 'create' | 'reschedule';
  testDrive?: TestDriveItem | null;
  initialVehicleId?: number;
  initialCustomerId?: number;
  initialBookingSource?: 'OFFLINE_WALKIN' | 'SALES_ONLINE' | 'CUSTOMER_SELF';
}

export const TestDriveScheduleModal: React.FC<TestDriveScheduleModalProps> = ({
  open,
  onOpenChange,
  mode = 'create',
  testDrive,
  initialVehicleId,
  initialCustomerId,
  initialBookingSource = 'OFFLINE_WALKIN',
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isReschedule = mode === 'reschedule';

  const [vehicleId, setVehicleId] = useState<string>('');
  const [customerId, setCustomerId] = useState<string>('');
  const [driverLicenseNo, setDriverLicenseNo] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string>('10:00');
  const [assignedSalesId, setAssignedSalesId] = useState<string>('');
  const [salesNotes, setSalesNotes] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [initialDateStr, setInitialDateStr] = useState<string>('');
  const [initialTimeStr, setInitialTimeStr] = useState<string>('');
  const [initialNotesStr, setInitialNotesStr] = useState<string>('');

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles-available-test-drive'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 100 }),
    enabled: open && !isReschedule,
  });

  const { data: customersData } = useQuery({
    queryKey: ['customers-list-test-drive'],
    queryFn: () => crmApi.getCustomers({ limit: 50 }),
    enabled: open && !isReschedule,
  });

  const { data: salesUsersData } = useQuery({
    queryKey: ['sales-users-list-test-drive'],
    queryFn: () => userApi.getUsers({ role: 'SALES', limit: 50 }),
    enabled: open && !isReschedule,
  });

  const vehicles = useMemo(() => {
    const raw: any = vehiclesData?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [vehiclesData]);

  const customers = useMemo(() => {
    const raw: any = customersData?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [customersData]);

  const salesUsers = useMemo(() => {
    const raw: any = salesUsersData?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  }, [salesUsersData]);

  useEffect(() => {
    if (open) {
      setErrorMessage(null);
      if (isReschedule && testDrive) {
        setVehicleId(String(testDrive.vehicleId));
        setCustomerId(String(testDrive.customerId));
        setDriverLicenseNo(testDrive.driverLicenseNo || '');
        const notes = testDrive.salesNotes || '';
        setSalesNotes(notes);
        setInitialNotesStr(notes);
        if (testDrive.scheduledDate) {
          const d = new Date(testDrive.scheduledDate);
          setSelectedDate(d);
          setInitialDateStr(d.toDateString());
          const hours = String(d.getHours()).padStart(2, '0');
          const minutes = d.getMinutes() < 30 ? '00' : '30';
          const slot = `${hours}:${minutes}`;
          setSelectedTime(slot);
          setInitialTimeStr(slot);
        } else {
          setSelectedDate(undefined);
          setInitialDateStr('');
          setSelectedTime('10:00');
          setInitialTimeStr('10:00');
        }
      } else {
        setVehicleId(initialVehicleId ? String(initialVehicleId) : '');
        setCustomerId(initialCustomerId ? String(initialCustomerId) : '');
        setDriverLicenseNo('');
        setSelectedDate(new Date());
        setSelectedTime('10:00');
        setAssignedSalesId('');
        setSalesNotes('');
      }
    }
  }, [open, isReschedule, testDrive, initialVehicleId, initialCustomerId]);

  const scheduleMutation = useMutation({
    mutationFn: async () => {
      setErrorMessage(null);
      if (!selectedDate) throw new Error('Tanggal test drive wajib dipilih.');
      const [hours, minutes] = selectedTime.split(':').map(Number);
      const scheduledDateTime = new Date(selectedDate);
      scheduledDateTime.setHours(hours, minutes, 0, 0);
      const isoDate = scheduledDateTime.toISOString();

      if (isReschedule && testDrive) {
        if (!salesNotes.trim()) throw new Error('Alasan jadwal ulang wajib dicatat.');
        return testDriveApi.updateTestDriveStatus(testDrive.id, {
          status: 'RESCHEDULED',
          rescheduledDate: isoDate,
          salesNotes: salesNotes.trim(),
        });
      }

      if (!vehicleId) throw new Error('Pilih unit armada kendaraan yang tersedia.');
      if (!customerId) throw new Error('Pilih calon pembeli / pelanggan.');
      if (driverLicenseNo.trim().length < 10) {
        throw new Error('Nomor SIM A wajib diisi minimal 10 karakter alfanumerik.');
      }

      return testDriveApi.createTestDrive({
        vehicleId: Number(vehicleId),
        customerId: Number(customerId),
        scheduledDate: isoDate,
        driverLicenseNo: driverLicenseNo.trim(),
        bookingSource: initialBookingSource,
        assignedSalesId: assignedSalesId ? Number(assignedSalesId) : undefined,
        salesNotes: salesNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-drives'] });
      toast.success(
        isReschedule
          ? 'Jadwal test drive berhasil diubah.'
          : 'Jadwal test drive baru berhasil dibuat.'
      );
      onOpenChange(false);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || err?.message || 'Gagal menyimpan jadwal.';
      setErrorMessage(msg);
      toast.error(msg);
    },
  });

  const hasRescheduleChanges = useMemo(() => {
    if (!isReschedule) return true;
    const dateChanged = (selectedDate?.toDateString() || '') !== initialDateStr;
    const timeChanged = selectedTime !== initialTimeStr;
    const notesChanged = salesNotes.trim() !== initialNotesStr.trim();
    return dateChanged || timeChanged || notesChanged;
  }, [isReschedule, selectedDate, initialDateStr, selectedTime, initialTimeStr, salesNotes, initialNotesStr]);

  const isSubmitDisabled = isReschedule
    ? scheduleMutation.isPending || !selectedDate || !selectedTime || !salesNotes.trim() || !hasRescheduleChanges
    : scheduleMutation.isPending || !customerId || !vehicleId || driverLicenseNo.trim().length < 10 || !selectedDate || !selectedTime;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" strokeWidth={1.75} />
            {isReschedule ? 'Jadwal Ulang Test Drive' : 'Jadwalkan Test Drive Baru'}
          </DialogTitle>
          <DialogDescription>
            {isReschedule
              ? 'Pilih tanggal dan waktu baru dengan mematuhi jeda buffer minimal 2 jam.'
              : 'Daftarkan janji temu uji kendara armada showroom berstatus tersedia.'}
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div className="flex items-start gap-2 p-3 text-xs rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="space-y-4 py-2">
          {isReschedule && testDrive ? (
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Pelanggan:</span>
                <span className="font-semibold text-foreground">{testDrive.customer?.fullName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Unit Mobil:</span>
                <span className="font-semibold text-foreground font-mono tabular-nums">
                  {(testDrive.vehicle as any)?.brand?.name || (testDrive.vehicle as any)?.variant?.model?.brand?.name || ''}{' '}
                  {(testDrive.vehicle as any)?.model?.name || (testDrive.vehicle as any)?.variant?.model?.name || ''}{' '}
                  ({testDrive.vehicle?.plateNumber})
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Calon Pembeli / Pelanggan *</Label>
                  {customerId && (
                    <Badge variant="success" className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                      Pelanggan Terpilih
                    </Badge>
                  )}
                </div>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih atau cari pelanggan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c: any) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.fullName} ({c.phone})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Unit Kendaraan (Tersedia) *</Label>
                <Select value={vehicleId} onValueChange={setVehicleId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih unit armada showroom..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map((v: any) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.brand?.name || v.variant?.model?.brand?.name || ''}{' '}
                        {v.model?.name || v.variant?.model?.name || ''}{' '}
                        {v.manufactureYear || v.year ? `(${v.manufactureYear || v.year})` : ''} - {v.plateNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Nomor SIM A Pengemudi *</Label>
                <Input
                  placeholder="Contoh: SIM-327101230495 (Min. 10 karakter)"
                  value={driverLicenseNo}
                  onChange={(e) => setDriverLicenseNo(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tanggal Pengujian *</Label>
              <DatePicker value={selectedDate} onChange={setSelectedDate} />
            </div>
            <div className="space-y-2">
              <Label>Waktu Sesi *</Label>
              <Select value={selectedTime} onValueChange={setSelectedTime}>
                <SelectTrigger>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" strokeWidth={1.75} />
                    <SelectValue placeholder="Pilih jam" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {TIME_SLOTS.map((slot) => (
                    <SelectItem key={slot} value={slot}>{slot} WIB</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {!isReschedule && (
            <div className="space-y-2">
              <Label>Sales Pendamping (Opsional)</Label>
              <Select value={assignedSalesId} onValueChange={setAssignedSalesId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih staf sales..." />
                </SelectTrigger>
                <SelectContent>
                  {salesUsers.map((u: any) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.fullName || u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>{isReschedule ? 'Alasan Jadwal Ulang *' : 'Catatan Operasional (Opsional)'}</Label>
            <Textarea
              placeholder={isReschedule ? 'Tuliskan alasan penyesuaian jadwal...' : 'Catatan rute uji kendara, preferensi jalan tol, dll...'}
              value={salesNotes}
              onChange={(e) => setSalesNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={scheduleMutation.isPending}>
            Batal
          </Button>
          <Button
            onClick={() => scheduleMutation.mutate()}
            disabled={isSubmitDisabled}
          >
            {scheduleMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {isReschedule ? 'Simpan Jadwal Baru' : 'Jadwalkan Sesi'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export const CreateTestDriveModal = TestDriveScheduleModal;
