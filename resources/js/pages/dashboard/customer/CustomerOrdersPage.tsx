import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useToast } from '../../../context/ToastContext';
import { afterSalesApi, financingApi, salesApi } from '../../../services/api';
import { Card, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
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
  getCustomerVehicleTitle,
  mapCustomerStatus,
} from '../../../components/customer/customerStatusMapper';
import {
  Building2,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  MoreHorizontal,
  Receipt,
  Truck,
  XCircle,
} from 'lucide-react';

const ORDER_STEPS = [
  { step: 1, label: 'SPK Diterbitkan' },
  { step: 2, label: 'Verifikasi Pembayaran & Leasing' },
  { step: 3, label: 'Alokasi Unit & PDI' },
  { step: 4, label: 'Berkas & STNK' },
  { step: 5, label: 'Serah Terima Kunci' },
];

const VALID_TABS = ['quotations', 'bookings', 'orders', 'financing', 'handovers'] as const;
type OrdersTab = (typeof VALID_TABS)[number];

const getStageStep = (status: string): number => {
  switch (status) {
    case 'PENDING_PAYMENT':
      return 1;
    case 'PAYMENT_VERIFIED':
    case 'FINANCING_APPROVED':
      return 2;
    case 'VEHICLE_ALLOCATED':
    case 'INSPECTION_PENDING':
      return 3;
    case 'READY_FOR_DELIVERY':
      return 4;
    case 'PAID':
    case 'DELIVERED':
      return 5;
    default:
      return 1;
  }
};

export const CustomerOrdersPage: React.FC = () => {
  const { toast } = useToast();
  const location = useLocation();
  const queryClient = useQueryClient();

  const initialTab = useMemo<OrdersTab>(() => {
    const param = new URLSearchParams(location.search).get('tab');
    return VALID_TABS.includes(param as OrdersTab) ? (param as OrdersTab) : 'orders';
  }, [location.search]);

  const [activeTab, setActiveTab] = useState<OrdersTab>(initialTab);
  const [cancelBookingId, setCancelBookingId] = useState<number | null>(null);

  const quotationsQuery = useQuery({
    queryKey: ['customer-quotations'],
    queryFn: () => salesApi.getQuotations(),
  });

  const bookingsQuery = useQuery({
    queryKey: ['customer-bookings'],
    queryFn: () => salesApi.getBookings(),
  });

  const ordersQuery = useQuery({
    queryKey: ['customer-orders-list'],
    queryFn: () => salesApi.getSalesOrders(),
  });

  const financingQuery = useQuery({
    queryKey: ['customer-financing-applications'],
    queryFn: () => financingApi.getApplications(),
  });

  const handoversQuery = useQuery({
    queryKey: ['customer-handovers'],
    queryFn: () => afterSalesApi.getHandovers(),
  });

  const cancelBookingMutation = useMutation({
    mutationFn: (id: number) => salesApi.cancelBooking(id, 'Dibatalkan oleh pelanggan melalui portal'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['customer-overview'] });
      setCancelBookingId(null);
      toast.success('Booking unit berhasil dibatalkan.', 'Booking Dibatalkan');
    },
    onError: (err) => {
      const axiosErr = err as AxiosError<{ message?: string }>;
      setCancelBookingId(null);
      bookingsQuery.refetch();
      toast.error(axiosErr?.response?.data?.message || 'Status transaksi tidak dapat dibatalkan.', 'Gagal Membatalkan');
    },
  });

  const quotations = Array.isArray(quotationsQuery.data?.data) ? quotationsQuery.data.data : [];
  const bookings = Array.isArray(bookingsQuery.data?.data) ? bookingsQuery.data.data : [];
  const orders = Array.isArray(ordersQuery.data?.data) ? ordersQuery.data.data : [];
  const financingApps = Array.isArray(financingQuery.data?.data?.items)
    ? financingQuery.data.data.items
    : Array.isArray(financingQuery.data?.data)
    ? financingQuery.data.data
    : [];
  const handovers = Array.isArray(handoversQuery.data?.data) ? handoversQuery.data.data : [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Pembelian Saya</h1>
        <p className="text-sm text-muted-foreground">
          Pantau penawaran harga, booking unit, Surat Pesanan Kendaraan (SPK), kredit leasing, dan jadwal serah terima.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as OrdersTab)} className="space-y-4">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="quotations">Penawaran ({quotations.length})</TabsTrigger>
          <TabsTrigger value="bookings">Booking Unit ({bookings.length})</TabsTrigger>
          <TabsTrigger value="orders">Pesanan (SPK) ({orders.length})</TabsTrigger>
          <TabsTrigger value="financing">Kredit &amp; Leasing ({financingApps.length})</TabsTrigger>
          <TabsTrigger value="handovers">Serah Terima ({handovers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="quotations">
          <CustomerDataViewState
            isLoading={quotationsQuery.isLoading}
            isError={quotationsQuery.isError}
            error={quotationsQuery.error}
            isEmpty={quotations.length === 0}
            onRetry={() => quotationsQuery.refetch()}
            emptyIcon={<FileText className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Penawaran Harga"
            emptyDescription="Penawaran resmi (Quotation) dari tim sales akan tampil di sini."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. Penawaran</TableHead>
                      <TableHead>Unit Kendaraan</TableHead>
                      <TableHead className="text-right">Harga Penawaran</TableHead>
                      <TableHead>Berlaku Hingga</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotations.map((q: any) => {
                      const statusInfo = mapCustomerStatus(q.status);
                      return (
                        <TableRow key={q.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {q.quotation_number || q.quotationNumber || '-'}
                          </TableCell>
                          <TableCell className="font-medium">{getCustomerVehicleTitle(q.vehicle)}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCustomerRupiah(q.final_price ?? q.vehicle_price)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {formatCustomerDate(q.valid_until || q.created_at)}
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

        <TabsContent value="bookings">
          <CustomerDataViewState
            isLoading={bookingsQuery.isLoading}
            isError={bookingsQuery.isError}
            error={bookingsQuery.error}
            isEmpty={bookings.length === 0}
            onRetry={() => bookingsQuery.refetch()}
            emptyIcon={<Lock className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Booking Unit"
            emptyDescription="Unit yang Anda booking dengan tanda jadi akan muncul pada daftar ini."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. Booking</TableHead>
                      <TableHead>Unit Kendaraan</TableHead>
                      <TableHead className="text-right">Tanda Jadi</TableHead>
                      <TableHead>Batas Waktu</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map((b: any) => {
                      const statusInfo = mapCustomerStatus(b.status);
                      const canCancel = ['PENDING', 'ACTIVE'].includes(b.status);
                      return (
                        <TableRow key={b.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {b.booking_number || b.bookingNumber}
                          </TableCell>
                          <TableCell className="font-medium">{getCustomerVehicleTitle(b.vehicle)}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCustomerRupiah(b.booking_fee ?? b.bookingFee)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {formatCustomerDate(b.expires_at || b.expiresAt)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {canCancel ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" aria-label="Aksi booking">
                                    <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    className="flex items-center justify-between gap-4 text-rose-600"
                                    onClick={() => setCancelBookingId(b.id)}
                                  >
                                    <span>Batalkan Booking</span>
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

        <TabsContent value="orders">
          <CustomerDataViewState
            isLoading={ordersQuery.isLoading}
            isError={ordersQuery.isError}
            error={ordersQuery.error}
            isEmpty={orders.length === 0}
            onRetry={() => ordersQuery.refetch()}
            emptyIcon={<Receipt className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Pesanan SPK"
            emptyDescription="Surat Pesanan Kendaraan (SPK) resmi yang diterbitkan showroom akan tampil di sini."
          >
            <div className="space-y-4">
              {orders.map((order: any) => {
                const statusInfo = mapCustomerStatus(order.status);
                const currentStage = getStageStep(order.status);
                return (
                  <Card key={order.id} className="rounded-xl border border-border bg-card">
                    <CardContent className="p-5 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs tabular-nums font-semibold text-flush-orange-700">
                              {order.order_number || order.orderNumber}
                            </span>
                            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                          </div>
                          <p className="text-base font-semibold text-foreground">
                            {getCustomerVehicleTitle(order.vehicle)}
                          </p>
                        </div>
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-muted-foreground">Total Harga SPK</p>
                          <p className="text-base font-semibold tabular-nums text-foreground">
                            {formatCustomerRupiah(order.total_order_price ?? order.totalPrice)}
                          </p>
                        </div>
                      </div>

                      {order.status !== 'CANCELLED' && (
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-2 border-t border-border">
                          {ORDER_STEPS.map((s) => {
                            const done = currentStage >= s.step;
                            return (
                              <div
                                key={s.step}
                                className={`rounded-lg border p-2.5 text-xs flex items-start gap-2 ${
                                  done
                                    ? 'border-flush-orange-200 bg-flush-orange-50/60 text-foreground'
                                    : 'border-border bg-stone-50 text-muted-foreground'
                                }`}
                              >
                                <CheckCircle2
                                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                                    done ? 'text-flush-orange-600' : 'text-stone-300'
                                  }`}
                                  strokeWidth={1.75}
                                />
                                <span className="font-medium leading-snug">{s.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CustomerDataViewState>
        </TabsContent>

        <TabsContent value="financing">
          <CustomerDataViewState
            isLoading={financingQuery.isLoading}
            isError={financingQuery.isError}
            error={financingQuery.error}
            isEmpty={financingApps.length === 0}
            onRetry={() => financingQuery.refetch()}
            emptyIcon={<Building2 className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Pengajuan Kredit"
            emptyDescription="Pengajuan pembiayaan atau leasing yang terhubung ke SPK Anda akan tampil di sini."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. SPK</TableHead>
                      <TableHead>Mitra Leasing</TableHead>
                      <TableHead className="text-right">DP / Pokok Kredit</TableHead>
                      <TableHead className="text-right">Estimasi Cicilan</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {financingApps.map((app: any) => {
                      const statusInfo = mapCustomerStatus(app.status);
                      return (
                        <TableRow key={app.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {app.salesOrder?.orderNumber || '-'}
                          </TableCell>
                          <TableCell className="font-medium">
                            {app.leasingProviderName} ({app.tenorMonths} bln)
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            <div>DP: {formatCustomerRupiah(app.downPayment)}</div>
                            <div className="text-muted-foreground">
                              Pokok: {formatCustomerRupiah(app.financedAmount)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatCustomerRupiah(app.estimatedMonthlyCost)}/bln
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

        <TabsContent value="handovers">
          <CustomerDataViewState
            isLoading={handoversQuery.isLoading}
            isError={handoversQuery.isError}
            error={handoversQuery.error}
            isEmpty={handovers.length === 0}
            onRetry={() => handoversQuery.refetch()}
            emptyIcon={<Truck className="h-5 w-5" strokeWidth={1.75} />}
            emptyTitle="Belum Ada Jadwal Serah Terima"
            emptyDescription="Jadwal Berita Acara Serah Terima Kendaraan (BAST) akan muncul setelah SPK siap dikirim."
          >
            <Card className="rounded-xl border border-border bg-card overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="h-12 bg-stone-50/70">
                      <TableHead>No. SPK</TableHead>
                      <TableHead>Unit Kendaraan</TableHead>
                      <TableHead>Jadwal BAST</TableHead>
                      <TableHead>Tanggal Selesai</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {handovers.map((h: any) => {
                      const statusInfo = mapCustomerStatus(h.status);
                      return (
                        <TableRow key={h.id} className="h-12">
                          <TableCell className="font-mono text-xs tabular-nums">
                            {h.salesOrder?.orderNumber || '-'}
                          </TableCell>
                          <TableCell className="font-medium">{getCustomerVehicleTitle(h.vehicle)}</TableCell>
                          <TableCell className="text-xs tabular-nums">
                            {formatCustomerDate(h.scheduledDate)}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {formatCustomerDate(h.actualHandoverDate)}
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
      </Tabs>

      <Dialog open={cancelBookingId !== null} onOpenChange={(open) => !open && setCancelBookingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan Booking Unit</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin membatalkan booking unit ini? Unit akan kembali tersedia untuk pelanggan lain.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCancelBookingId(null)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={cancelBookingMutation.isPending}
              onClick={() => cancelBookingId && cancelBookingMutation.mutate(cancelBookingId)}
            >
              {cancelBookingMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />
              )}
              Ya, Batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerOrdersPage;
