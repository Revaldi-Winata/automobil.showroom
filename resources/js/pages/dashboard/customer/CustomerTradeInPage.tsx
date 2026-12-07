import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useToast } from '../../../context/ToastContext';
import { salesApi, tradeInApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { NumericInput } from '../../../components/ui/numeric-input';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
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
  formatCustomerRupiah,
  mapCustomerStatus,
} from '../../../components/customer/customerStatusMapper';
import { Info, Loader2, MessageSquare, Plus, RefreshCw } from 'lucide-react';

export const CustomerTradeInPage: React.FC = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [salesOrderId, setSalesOrderId] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [manufactureYear, setManufactureYear] = useState('');
  const [odometerReading, setOdometerReading] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const { data: tradeInRes, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customer-my-trade-ins'],
    queryFn: () => tradeInApi.getAppraisals(),
  });

  const { data: ordersRes } = useQuery({
    queryKey: ['customer-active-orders-for-trade-in'],
    queryFn: () => salesApi.getSalesOrders(),
  });

  const tradeIns = useMemo(() => {
    const raw = tradeInRes?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.items)) return raw.items;
    return [];
  }, [tradeInRes]);

  const activeSalesOrders = useMemo(() => {
    const raw = ordersRes?.data;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
    return list.filter((so: any) => !['CANCELLED', 'PAID', 'REFUNDED'].includes(so.status));
  }, [ordersRes]);

  const hasActiveOrder = activeSalesOrders.length > 0;

  const requestMutation = useMutation({
    mutationFn: (payload: {
      salesOrderId: number;
      vehicleBrand: string;
      vehicleModel: string;
      manufactureYear: number;
      odometerReading: number;
      licensePlate: string;
    }) => tradeInApi.requestTradeIn(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-trade-ins'] });
      setIsDialogOpen(false);
      setSalesOrderId('');
      setVehicleBrand('');
      setVehicleModel('');
      setManufactureYear('');
      setOdometerReading('');
      setLicensePlate('');
      setFieldErrors({});
      toast.success('Pengajuan tukar tambah berhasil dicatat untuk inspeksi.', 'Pengajuan Terkirim');
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
      if (axiosErr?.response?.status === 422 && axiosErr.response.data?.errors) {
        setFieldErrors(axiosErr.response.data.errors);
      }
      toast.error(axiosErr?.response?.data?.message || 'Gagal mengajukan tukar tambah.', 'Pengajuan Gagal');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    if (!salesOrderId) {
      setFieldErrors({ salesOrderId: ['Pilih Surat Pesanan Kendaraan (SPK) aktif.'] });
      return;
    }

    requestMutation.mutate({
      salesOrderId: Number(salesOrderId),
      vehicleBrand: vehicleBrand.trim(),
      vehicleModel: vehicleModel.trim(),
      manufactureYear: Number(manufactureYear),
      odometerReading: Number(odometerReading),
      licensePlate: licensePlate.trim().toUpperCase(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Tukar Tambah</h1>
          <p className="text-sm text-muted-foreground">
            Ajukan taksiran kendaraan lama Anda dan pantau hasil inspeksi tim appraisal showroom.
          </p>
        </div>

        <Button onClick={() => setIsDialogOpen(true)} disabled={!hasActiveOrder}>
          <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Ajukan Tukar Tambah
        </Button>
      </div>

      {!hasActiveOrder && (
        <Alert className="rounded-xl border-flush-orange-200 bg-flush-orange-50/70">
          <Info className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
          <AlertTitle className="text-sm font-semibold text-foreground">
            Taksiran Awal Pra-SPK Ditangani Tim Sales Appraisal
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground space-y-3 mt-1">
            <p>
              Pengajuan tukar tambah langsung di portal memerlukan Surat Pesanan Kendaraan (SPK) aktif. Jika Anda belum memiliki SPK, konsultasikan taksiran unit lama Anda terlebih dahulu dengan sales kami.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => navigate('/dashboard/chat')}>
                <MessageSquare className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                Konsultasi Taksir via Chat Sales
              </Button>
              <Link to="/tukar-tambah">
                <Button size="sm" variant="outline">
                  Buka Form Publik Tukar Tambah
                </Button>
              </Link>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <CustomerDataViewState
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={tradeIns.length === 0}
        onRetry={() => refetch()}
        emptyIcon={<RefreshCw className="h-5 w-5" strokeWidth={1.75} />}
        emptyTitle="Belum Ada Pengajuan Tukar Tambah"
        emptyDescription="Riwayat pengajuan taksiran kendaraan lama Anda akan tampil di sini setelah diajukan."
      >
        <Card className="rounded-xl border border-border bg-card overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="h-12 bg-stone-50/70">
                  <TableHead>Kendaraan Lama</TableHead>
                  <TableHead>No. Polisi</TableHead>
                  <TableHead className="text-right">Odometer</TableHead>
                  <TableHead className="text-right">Nilai Taksiran</TableHead>
                  <TableHead>Tanggal Pengajuan</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tradeIns.map((ti: any) => {
                  const statusInfo = mapCustomerStatus(ti.status);
                  const appraised = Number(ti.appraised_value ?? ti.appraisedValue ?? 0);
                  return (
                    <TableRow key={ti.id} className="h-12">
                      <TableCell className="font-medium text-foreground">
                        {ti.vehicle_brand || ti.vehicleBrand} {ti.vehicle_model || ti.vehicleModel} (
                        {ti.manufacture_year || ti.manufactureYear})
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {ti.license_plate || ti.licensePlate || '-'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs">
                        {Number(ti.odometer_reading ?? ti.odometerReading ?? 0).toLocaleString('id-ID')} KM
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {appraised > 0 ? formatCustomerRupiah(appraised) : 'Menunggu Penilaian'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {formatCustomerDate(ti.created_at || ti.createdAt)}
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
            <DialogTitle>Ajukan Tukar Tambah</DialogTitle>
            <DialogDescription>
              Lengkapi data kendaraan lama Anda untuk dijadwalkan inspeksi oleh tim appraisal.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ti-order">SPK Aktif *</Label>
              <Select value={salesOrderId} onValueChange={setSalesOrderId}>
                <SelectTrigger id="ti-order" className="rounded-lg">
                  <SelectValue placeholder="Pilih nomor SPK aktif" />
                </SelectTrigger>
                <SelectContent>
                  {activeSalesOrders.map((so: any) => (
                    <SelectItem key={so.id} value={String(so.id)}>
                      {so.order_number || so.orderNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.salesOrderId?.[0] && (
                <p className="text-xs text-rose-600">{fieldErrors.salesOrderId[0]}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ti-brand">Merek *</Label>
                <Input
                  id="ti-brand"
                  value={vehicleBrand}
                  onChange={(e) => setVehicleBrand(e.target.value)}
                  placeholder="Toyota"
                  className="rounded-lg"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ti-model">Model *</Label>
                <Input
                  id="ti-model"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="Avanza 1.5 G"
                  className="rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ti-year">Tahun *</Label>
                <NumericInput
                  id="ti-year"
                  value={manufactureYear}
                  onValueChange={setManufactureYear}
                  placeholder="2020"
                  maxLength={4}
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ti-odo">Odometer (KM) *</Label>
                <NumericInput
                  id="ti-odo"
                  value={odometerReading}
                  onValueChange={setOdometerReading}
                  placeholder="45000"
                  className="rounded-lg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ti-plate">No. Polisi *</Label>
                <Input
                  id="ti-plate"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="B 1234 XYZ"
                  className="rounded-lg"
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={requestMutation.isPending}>
                {requestMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />}
                Kirim Pengajuan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerTradeInPage;
