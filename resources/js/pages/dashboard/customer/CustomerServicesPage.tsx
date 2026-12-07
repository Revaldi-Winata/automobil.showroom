import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { DatePicker } from '../../../components/ui/date-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useToast } from '../../../context/ToastContext';
import { afterSalesApi, workshopApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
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
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationJump,
  PaginationNext,
  PaginationPrevious,
} from '../../../components/ui/pagination';
import { CustomerDataViewState } from '../../../components/customer/CustomerDataViewState';
import {
  formatCustomerDate,
  formatCustomerRupiah,
  getCustomerVehicleTitle,
  mapCustomerStatus,
} from '../../../components/customer/customerStatusMapper';
import {
  Calendar,
  Car,
  FileText,
  History,
  Loader2,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-react';

const VALID_TABS = ['vehicles', 'reservations', 'work-orders', 'history', 'warranties'] as const;
type ServicesTab = (typeof VALID_TABS)[number];

export const CustomerServicesPage: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const queryClient = useQueryClient();

  const initialTab = useMemo<ServicesTab>(() => {
    const param = new URLSearchParams(location.search).get('tab');
    return VALID_TABS.includes(param as ServicesTab) ? (param as ServicesTab) : 'vehicles';
  }, [location.search]);

  const [activeTab, setActiveTab] = useState<ServicesTab>(initialTab);
  const [historyPage, setHistoryPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('external');
  const [vehicleName, setVehicleName] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [preferredTime, setPreferredTime] = useState('09:30');
  const [complaint, setComplaint] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const timeValidation = useMemo(() => {
    if (!preferredTime) return 'Jam kedatangan wajib diisi.';
    const [h, m] = preferredTime.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return 'Format jam tidak valid.';
    const mins = h * 60 + m;
    if (mins < 480 || mins > 1020) {
      return 'Jam operasional bengkel adalah pukul 08:00 - 17:00 WIB.';
    }
    return null;
  }, [preferredTime]);

  const vehiclesQuery = useQuery({
    queryKey: ['customer-owned-vehicles'],
    queryFn: () => afterSalesApi.getVehicles(),
  });

  const reservationsQuery = useQuery({
    queryKey: ['customer-my-reservations'],
    queryFn: () => workshopApi.getMyReservations(),
  });

  const workOrdersQuery = useQuery({
    queryKey: ['customer-work-orders'],
    queryFn: () => workshopApi.getWorkOrders(),
  });

  const serviceLogsQuery = useQuery({
    queryKey: ['customer-service-logs'],
    queryFn: () => workshopApi.getServiceLogs(),
  });

  const warrantiesQuery = useQuery({
    queryKey: ['customer-warranties'],
    queryFn: () => afterSalesApi.getWarranties(),
  });

  const createReservationMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createReservation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-reservations'] });
      queryClient.invalidateQueries({ queryKey: ['customer-overview'] });
      setIsModalOpen(false);
      setComplaint('');
      setVehicleName('');
      setLicensePlate('');
      setFieldErrors({});
      toast.success('Reservasi servis bengkel berhasil dibuat.', 'Reservasi Terkirim');
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
      if (axiosErr?.response?.status === 422 && axiosErr.response.data?.errors) {
        setFieldErrors(axiosErr.response.data.errors);
      }
      toast.error(axiosErr?.response?.data?.message || 'Gagal membuat reservasi servis.', 'Kesalahan');
    },
  });

  const cancelReservationMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelMyReservation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-reservations'] });
      toast.success('Reservasi servis berhasil dibatalkan.', 'Dibatalkan');
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<{ message?: string }>;
      reservationsQuery.refetch();
      toast.error(axiosErr?.response?.data?.message || 'Status transaksi tidak dapat dibatalkan.', 'Gagal');
    },
  });

  const vehicles = Array.isArray(vehiclesQuery.data?.data) ? vehiclesQuery.data.data : [];
  const reservations = Array.isArray(reservationsQuery.data?.data) ? reservationsQuery.data.data : [];
  const workOrders = Array.isArray(workOrdersQuery.data?.data) ? workOrdersQuery.data.data : [];
  const serviceLogs = Array.isArray(serviceLogsQuery.data?.data) ? serviceLogsQuery.data.data : [];
  const warranties = Array.isArray(warrantiesQuery.data?.data) ? warrantiesQuery.data.data : [];

  const perPage = 15;
  const totalHistoryPages = Math.max(1, Math.ceil(serviceLogs.length / perPage));
  const paginatedLogs = serviceLogs.slice((historyPage - 1) * perPage, historyPage * perPage);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (timeValidation) {
      setFieldErrors({ preferredTime: [timeValidation] });
      return;
    }

    const isShowroomVehicle = selectedVehicleId !== 'external';
    createReservationMutation.mutate({
      vehicleId: isShowroomVehicle ? Number(selectedVehicleId) : undefined,
      vehicleName: isShowroomVehicle ? undefined : vehicleName.trim(),
      licensePlate: isShowroomVehicle ? undefined : licensePlate.trim().toUpperCase(),
      preferredDate,
      preferredTime,
      complaint: complaint.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Servis &amp; Garansi</h1>
          <p className="text-sm text-muted-foreground">
            Kelola kendaraan Anda, buat reservasi bengkel, pantau progres pengerjaan, dan cek kartu garansi.
          </p>
        </div>

        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Booking Servis
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ServicesTab)} className="space-y-4">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="vehicles">Mobil Saya ({vehicles.length})</TabsTrigger>
          <TabsTrigger value="reservations">Booking Servis ({reservations.length})</TabsTrigger>
          <TabsTrigger value="work-orders">Progres Bengkel ({workOrders.length})</TabsTrigger>
          <TabsTrigger value="history">Riwayat Servis ({serviceLogs.length})</TabsTrigger>
          <TabsTrigger value="warranties">Kartu Garansi ({warranties.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="vehicles">
          <CustomerDataViewState
            isLoading={vehiclesQuery.isLoading}
            isError={vehiclesQuery.isError}
            error={vehiclesQuery.error}
            isEmpty={vehicles.length === 0}
            onRetry={() => vehiclesQuery.refetch()}
            emptyIcon={<Car className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Kendaraan Terdaftar"
            emptyDescription="Unit yang telah Anda beli di AutoMobil Showroom akan tampil di sini."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vehicles.map((v: any) => (
                <Card key={v.id} className="rounded-xl border border-border bg-card">
                  <CardContent className="p-5 flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-foreground">
                        {v.brand} {v.model} ({v.year})
                      </p>
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">
                        No. Polisi: {v.licensePlate || '-'} • VIN: {v.vin || '-'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Tanggal Beli: {formatCustomerDate(v.purchasedAt)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedVehicleId(String(v.id));
                        setIsModalOpen(true);
                      }}
                    >
                      Servis
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CustomerDataViewState>
        </TabsContent>

        <TabsContent value="reservations">
          <CustomerDataViewState
            isLoading={reservationsQuery.isLoading}
            isError={reservationsQuery.isError}
            error={reservationsQuery.error}
            isEmpty={reservations.length === 0}
            onRetry={() => reservationsQuery.refetch()}
            emptyIcon={<Calendar className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Booking Servis"
            emptyDescription="Buat reservasi servis berkala atau perbaikan tanpa perlu antre di bengkel."
            emptyAction={
              <Button size="sm" onClick={() => setIsModalOpen(true)}>
                Booking Servis
              </Button>
            }
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>Kode</TableHead>
                      <TableHead>Kendaraan</TableHead>
                      <TableHead>Jadwal</TableHead>
                      <TableHead>Keluhan</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reservations.map((r: any) => {
                      const statusInfo = mapCustomerStatus(r.status);
                      return (
                        <TableRow key={r.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {r.reservation_code}
                          </TableCell>
                          <TableCell className="font-medium">
                            {r.vehicle_name || getCustomerVehicleTitle(r.vehicle)}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {formatCustomerDate(r.preferred_date)} • {r.preferred_time}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {r.complaint}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {r.status === 'PENDING' ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="Aksi reservasi">
                                    <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    className="flex items-center justify-between gap-4 text-rose-600"
                                    onClick={() => cancelReservationMutation.mutate(r.id)}
                                  >
                                    <span>Batalkan Reservasi</span>
                                    <XCircle className="h-4 w-4" strokeWidth={1.75} />
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-xs text-muted-foreground">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </CustomerDataViewState>
        </TabsContent>

        <TabsContent value="work-orders">
          <CustomerDataViewState
            isLoading={workOrdersQuery.isLoading}
            isError={workOrdersQuery.isError}
            error={workOrdersQuery.error}
            isEmpty={workOrders.length === 0}
            onRetry={() => workOrdersQuery.refetch()}
            emptyIcon={<Wrench className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Progres Bengkel"
            emptyDescription="Work Order kendaraan Anda yang sedang diproses oleh mekanik bengkel akan tampil di sini secara read-only."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. Work Order</TableHead>
                      <TableHead>Kendaraan</TableHead>
                      <TableHead>Diagnosa / Keluhan</TableHead>
                      <TableHead className="text-right">Estimasi Jasa &amp; Part</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workOrders.map((wo: any) => {
                      const statusInfo = mapCustomerStatus(wo.status);
                      return (
                        <TableRow key={wo.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {wo.order_number}
                          </TableCell>
                          <TableCell className="font-medium">
                            {wo.vehicle ? getCustomerVehicleTitle(wo.vehicle) : wo.external_vehicle_name || '-'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                            {wo.diagnosis_notes || wo.customer_complaint || '-'}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCustomerRupiah(wo.total_cost)}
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
        </TabsContent>

        <TabsContent value="history">
          <CustomerDataViewState
            isLoading={serviceLogsQuery.isLoading}
            isError={serviceLogsQuery.isError}
            error={serviceLogsQuery.error}
            isEmpty={serviceLogs.length === 0}
            onRetry={() => serviceLogsQuery.refetch()}
            emptyIcon={<History className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Riwayat Servis"
            emptyDescription="Riwayat pengerjaan bengkel yang telah selesai beserta invoice resmi akan tampil di sini."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. Invoice / WO</TableHead>
                      <TableHead>Kendaraan</TableHead>
                      <TableHead>Tanggal Selesai</TableHead>
                      <TableHead className="text-right">Total Biaya</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedLogs.map((log: any) => (
                      <TableRow key={log.id} className="h-12">
                        <TableCell className="font-mono text-xs tabular-nums">
                          {log.invoice_number || log.order_number}
                        </TableCell>
                        <TableCell className="font-medium">
                          {log.vehicle ? getCustomerVehicleTitle(log.vehicle) : log.external_vehicle_name || '-'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatCustomerDate(log.completed_at || log.created_at)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCustomerRupiah(log.total_cost)}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" aria-label="Aksi riwayat servis">
                                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link
                                  to={`/dashboard/workshop/invoices/${log.id}`}
                                  className="flex items-center justify-between gap-4"
                                >
                                  <span>Lihat Invoice</span>
                                  <FileText className="h-4 w-4" strokeWidth={1.75} />
                                </Link>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border px-4 py-3">
                  <PaginationJump
                    currentPage={historyPage}
                    totalPages={totalHistoryPages}
                    onJump={setHistoryPage}
                  />
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          disabled={historyPage <= 1}
                          onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        />
                      </PaginationItem>
                      <PaginationItem>
                        <PaginationNext
                          disabled={historyPage >= totalHistoryPages}
                          onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              </CardContent>
            </Card>
          </CustomerDataViewState>
        </TabsContent>

        <TabsContent value="warranties">
          <CustomerDataViewState
            isLoading={warrantiesQuery.isLoading}
            isError={warrantiesQuery.isError}
            error={warrantiesQuery.error}
            isEmpty={warranties.length === 0}
            onRetry={() => warrantiesQuery.refetch()}
            emptyIcon={<ShieldCheck className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Kartu Garansi"
            emptyDescription="Kartu garansi resmi akan aktif otomatis setelah serah terima unit kendaraan selesai."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {warranties.map((w: any) => {
                const statusInfo = mapCustomerStatus(w.status);
                return (
                  <Card key={w.id} className="rounded-xl border border-border bg-card">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs tabular-nums font-semibold text-flush-orange-700">
                          {w.warrantyCode}
                        </span>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </div>
                      <p className="text-base font-semibold text-foreground">
                        {getCustomerVehicleTitle(w.vehicle)}
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>Durasi: {w.durationMonths} Bulan</div>
                        <div className="tabular-nums">Batas: {Number(w.maxMileage || 0).toLocaleString('id-ID')} KM</div>
                        <div className="tabular-nums">Mulai: {formatCustomerDate(w.startDate)}</div>
                        <div className="tabular-nums">Berakhir: {formatCustomerDate(w.endDate)}</div>
                      </div>
                      {w.terms && <p className="text-xs text-muted-foreground border-t border-border pt-2">{w.terms}</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CustomerDataViewState>
        </TabsContent>
      </Tabs>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Booking Servis Bengkel</DialogTitle>
            <DialogDescription>
              Pilih kendaraan dan jadwal kunjungan bengkel pada jam operasional 08:00 - 17:00 WIB.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="srv-vehicle">Kendaraan *</Label>
              <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                <SelectTrigger id="srv-vehicle" className="rounded-lg">
                  <SelectValue placeholder="Pilih kendaraan" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((v: any) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.brand} {v.model} ({v.licensePlate || v.vin})
                    </SelectItem>
                  ))}
                  <SelectItem value="external">Kendaraan Lainnya (Input Manual)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {selectedVehicleId === 'external' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="srv-vname">Nama Kendaraan *</Label>
                  <Input
                    id="srv-vname"
                    value={vehicleName}
                    onChange={(e) => setVehicleName(e.target.value)}
                    placeholder="Honda Civic RS 2022"
                    className="rounded-lg"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="srv-plate">No. Polisi *</Label>
                  <Input
                    id="srv-plate"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    placeholder="B 1234 ABC"
                    className="rounded-lg"
                    required
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="srv-date">Tanggal Kunjungan *</Label>
                <DatePicker
                  value={preferredDate}
                  onChange={(date) => setPreferredDate(format(date, 'yyyy-MM-dd'))}
                  placeholder="Pilih tanggal kunjungan"
                  minDate={new Date()}
                />
                {fieldErrors.preferredDate?.[0] && (
                  <p className="text-xs text-rose-600">{fieldErrors.preferredDate[0]}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="srv-time">Jam Kedatangan (08:00 - 17:00) *</Label>
                <Input
                  id="srv-time"
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="rounded-lg"
                  required
                />
                {(timeValidation || fieldErrors.preferredTime?.[0] || fieldErrors.reservationTime?.[0]) && (
                  <p className="text-xs text-rose-600">
                    {fieldErrors.preferredTime?.[0] || fieldErrors.reservationTime?.[0] || timeValidation}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="srv-complaint">Keluhan / Kebutuhan Servis *</Label>
              <Textarea
                id="srv-complaint"
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                placeholder="Contoh: Servis berkala 10.000 KM & ganti oli mesin"
                className="rounded-lg"
                rows={3}
                required
              />
              {fieldErrors.complaint?.[0] && (
                <p className="text-xs text-rose-600">{fieldErrors.complaint[0]}</p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createReservationMutation.isPending}>
                {createReservationMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
                )}
                Kirim Reservasi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerServicesPage;
