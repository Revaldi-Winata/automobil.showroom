import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { DatePicker } from '../../../components/ui/date-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useToast } from '../../../context/ToastContext';
import { testDriveApi, vehicleApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import { CustomerDataViewState } from '../../../components/customer/CustomerDataViewState';
import {
  formatCustomerDate,
  getCustomerVehicleTitle,
  mapCustomerStatus,
} from '../../../components/customer/customerStatusMapper';
import { KeyRound, Loader2, Plus } from 'lucide-react';

export const CustomerTestDrivesPage: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [vehicleId, setVehicleId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [driverLicenseNo, setDriverLicenseNo] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const { data: testDrivesRes, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customer-my-test-drives'],
    queryFn: () => testDriveApi.getTestDrives(),
  });

  const { data: vehiclesRes } = useQuery({
    queryKey: ['customer-test-drive-vehicles'],
    queryFn: () => vehicleApi.getVehicles({ status: 'AVAILABLE', limit: 30 }),
    enabled: isDialogOpen,
  });

  const testDrives = Array.isArray(testDrivesRes?.data) ? testDrivesRes.data : [];
  const availableVehicles = useMemo(() => {
    const raw = vehiclesRes?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    return [];
  }, [vehiclesRes]);

  const createMutation = useMutation({
    mutationFn: (payload: {
      vehicleId: number;
      scheduledDate: string;
      scheduledTime?: string;
      driverLicenseNo?: string;
      notes?: string;
    }) => testDriveApi.createTestDrive(payload as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-test-drives'] });
      queryClient.invalidateQueries({ queryKey: ['customer-overview'] });
      setIsDialogOpen(false);
      setVehicleId('');
      setDriverLicenseNo('');
      setNotes('');
      setFieldErrors({});
      toast.success('Pengajuan jadwal test drive berhasil dikirim.', 'Test Drive Terjadwal');
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
      if (axiosErr?.response?.status === 422 && axiosErr.response.data?.errors) {
        setFieldErrors(axiosErr.response.data.errors);
      }
      toast.error(axiosErr?.response?.data?.message || 'Gagal mengajukan test drive.', 'Pengajuan Gagal');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!vehicleId) {
      setFieldErrors({ vehicleId: ['Pilih unit kendaraan terlebih dahulu.'] });
      return;
    }

    createMutation.mutate({
      vehicleId: Number(vehicleId),
      scheduledDate,
      scheduledTime,
      ...(driverLicenseNo.trim() ? { driverLicenseNo: driverLicenseNo.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Test Drive</h1>
          <p className="text-sm text-muted-foreground">
            Ajukan jadwal uji kendara unit showroom dan pantau status konfirmasi sales Anda.
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Ajukan Test Drive
        </Button>
      </div>

      <CustomerDataViewState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={testDrives.length === 0}
        onRetry={() => refetch()}
        emptyIcon={<KeyRound className="h-5 w-5" strokeWidth={1.75} />}
        emptyTitle="Belum Ada Jadwal Test Drive"
        emptyDescription="Anda belum pernah mengajukan uji kendara. Klik Ajukan Test Drive untuk memilih unit dan waktu kunjungan."
        emptyAction={
          <Button size="sm" onClick={() => setIsDialogOpen(true)}>
            Ajukan Test Drive
          </Button>
        }
      >
        <Card className="rounded-xl border border-border bg-card overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="h-12 bg-stone-50/70">
                  <TableHead>Unit Kendaraan</TableHead>
                  <TableHead>Jadwal</TableHead>
                  <TableHead>Sumber</TableHead>
                  <TableHead>Sales Pendamping</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {testDrives.map((td: any) => {
                  const statusInfo = mapCustomerStatus(td.status);
                  return (
                    <TableRow key={td.id} className="h-12">
                      <TableCell className="font-medium text-foreground">
                        {getCustomerVehicleTitle(td.vehicle)}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs text-muted-foreground">
                        {formatCustomerDate(td.scheduled_date, true)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {td.booking_source === 'CUSTOMER_SELF' ? 'Portal Pelanggan' : td.booking_source || '-'}
                      </TableCell>
                      <TableCell className="text-xs text-foreground">
                        {td.assigned_sales?.full_name || td.assignedSales?.fullName || 'Menunggu Penugasan'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </CustomerDataViewState>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajukan Test Drive</DialogTitle>
            <DialogDescription>
              Pilih unit showroom yang tersedia serta tanggal dan jam kunjungan Anda.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="td-vehicle">Unit Showroom *</Label>
              <Select value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger id="td-vehicle" className="rounded-lg">
                  <SelectValue placeholder="Pilih unit kendaraan" />
                </SelectTrigger>
                <SelectContent>
                  {availableVehicles.map((v: any) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {getCustomerVehicleTitle(v)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.vehicleId?.[0] && (
                <p className="text-xs text-rose-600">{fieldErrors.vehicleId[0]}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="td-date">Tanggal *</Label>
                <DatePicker
                  value={scheduledDate}
                  onChange={(date) => setScheduledDate(format(date, 'yyyy-MM-dd'))}
                  placeholder="Pilih tanggal test drive"
                  minDate={new Date()}
                />
                {fieldErrors.scheduledDate?.[0] && (
                  <p className="text-xs text-rose-600">{fieldErrors.scheduledDate[0]}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="td-time">Jam *</Label>
                <Input
                  id="td-time"
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="rounded-lg"
                  required
                />
                {fieldErrors.scheduledTime?.[0] && (
                  <p className="text-xs text-rose-600">{fieldErrors.scheduledTime[0]}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="td-sim">Nomor SIM A (Opsional, min. 10 karakter)</Label>
              <Input
                id="td-sim"
                value={driverLicenseNo}
                onChange={(e) => setDriverLicenseNo(e.target.value)}
                placeholder="Contoh: 123456789012"
                className="rounded-lg"
              />
              {fieldErrors.driverLicenseNo?.[0] && (
                <p className="text-xs text-rose-600">{fieldErrors.driverLicenseNo[0]}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="td-notes">Catatan</Label>
              <Textarea
                id="td-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Permintaan rute atau pertanyaan khusus untuk sales"
                className="rounded-lg"
                rows={3}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />}
                Kirim Pengajuan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerTestDrivesPage;
