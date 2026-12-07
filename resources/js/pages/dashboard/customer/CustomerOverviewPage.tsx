import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { customerPortalApi } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import { UnauthorizedView } from '../../../layouts/components/UnauthorizedView';
import { formatCustomerDate, mapCustomerStatus } from '../../../components/customer/customerStatusMapper';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Car,
  KeyRound,
  Loader2,
  MessageSquare,
  Receipt,
  Wrench,
} from 'lucide-react';

interface CustomerOverviewPayload {
  ownedVehiclesCount: number;
  activeOrdersCount: number;
  upcomingSchedule: {
    type: 'TEST_DRIVE' | 'SERVICE';
    id: number;
    scheduledAt: string;
    title: string;
    status: string;
  } | null;
  nextServiceReminder: {
    id: number;
    reminderDate: string;
    serviceMileage: number | null;
    reminderNotes: string | null;
  } | null;
}

export const CustomerOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customer-overview'],
    queryFn: customerPortalApi.getOverview,
  });

  const httpStatus = (error as AxiosError | null)?.response?.status;
  if (isError && httpStatus === 401) {
    return <Navigate to="/login" replace />;
  }
  if (isError && httpStatus === 403) {
    return <UnauthorizedView />;
  }

  const overview: CustomerOverviewPayload = data?.data ?? {
    ownedVehiclesCount: 0,
    activeOrdersCount: 0,
    upcomingSchedule: null,
    nextServiceReminder: null,
  };

  const hasNoActivity =
    overview.ownedVehiclesCount === 0 &&
    overview.activeOrdersCount === 0 &&
    !overview.upcomingSchedule &&
    !overview.nextServiceReminder;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Beranda</h1>
          <p className="text-sm text-muted-foreground">
            Selamat datang, {user?.fullName || 'Pelanggan'}. Ringkasan kepemilikan unit, pesanan aktif, dan jadwal layanan Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => navigate('/dashboard/chat')}>
            <MessageSquare className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Chat Sales
          </Button>
          <Button onClick={() => navigate('/dashboard/my-test-drives')}>
            <KeyRound className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Ajukan Test Drive
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
            <span>Memuat ringkasan portal pelanggan...</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="h-28 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-28 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-28 rounded-xl bg-stone-100 animate-pulse" />
            <div className="h-28 rounded-xl bg-stone-100 animate-pulse" />
          </div>
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 border border-rose-200 text-rose-600">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-sm font-semibold text-foreground">Gagal Memuat Ringkasan</p>
          <p className="text-xs text-rose-600">Terjadi gangguan koneksi saat mengambil data ringkasan Anda.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Coba Lagi
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Unit Dimiliki</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-flush-orange-50 text-flush-orange-600">
                    <Car className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                </div>
                <div className="text-2xl font-semibold tabular-nums text-foreground">
                  {overview.ownedVehiclesCount}
                </div>
                <p className="text-xs text-muted-foreground">Kendaraan terdaftar atas nama Anda</p>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Pesanan Aktif</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700">
                    <Receipt className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                </div>
                <div className="text-2xl font-semibold tabular-nums text-foreground">
                  {overview.activeOrdersCount}
                </div>
                <p className="text-xs text-muted-foreground">SPK yang sedang diproses showroom</p>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Jadwal Terdekat</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700">
                    <Calendar className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                </div>
                {overview.upcomingSchedule ? (
                  <>
                    <div className="text-sm font-semibold text-foreground truncate">
                      {overview.upcomingSchedule.title}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {formatCustomerDate(overview.upcomingSchedule.scheduledAt, true)}
                      </span>
                      <Badge variant={mapCustomerStatus(overview.upcomingSchedule.status).variant}>
                        {mapCustomerStatus(overview.upcomingSchedule.status).label}
                      </Badge>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-semibold tabular-nums text-foreground">0</div>
                    <p className="text-xs text-muted-foreground">Belum ada jadwal test drive / servis</p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Pengingat Servis</span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-700">
                    <Bell className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                </div>
                {overview.nextServiceReminder ? (
                  <>
                    <div className="text-sm font-semibold text-foreground tabular-nums">
                      {formatCustomerDate(overview.nextServiceReminder.reminderDate)}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {overview.nextServiceReminder.reminderNotes ||
                        (overview.nextServiceReminder.serviceMileage
                          ? `Target ${overview.nextServiceReminder.serviceMileage.toLocaleString('id-ID')} KM`
                          : 'Jadwal servis berkala')}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-semibold tabular-nums text-foreground">0</div>
                    <p className="text-xs text-muted-foreground">Tidak ada pengingat servis mendesak</p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {hasNoActivity && (
            <Card className="rounded-xl border border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base font-semibold">Mulai Perjalanan Anda di AutoMobil</CardTitle>
                <CardDescription>
                  Anda belum memiliki unit atau transaksi aktif. Konsultasikan kebutuhan kendaraan Anda dengan tim sales atau jadwalkan test drive.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button onClick={() => navigate('/dashboard/chat')}>
                  <MessageSquare className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Mulai Chat Sales
                </Button>
                <Button variant="outline" onClick={() => navigate('/dashboard/my-test-drives')}>
                  <KeyRound className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Ajukan Test Drive
                </Button>
                <Button variant="outline" onClick={() => navigate('/showroom')}>
                  Jelajahi Katalog Showroom
                  <ArrowRight className="h-4 w-4 ml-1.5" strokeWidth={1.75} />
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Pembelian Saya</p>
                  <p className="text-xs text-muted-foreground">Pantau penawaran, booking, SPK, kredit, dan BAST.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/my-orders')}>
                  Buka
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Servis & Garansi</p>
                  <p className="text-xs text-muted-foreground">Reservasi bengkel, progres pengerjaan, dan kartu garansi.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/my-services')}>
                  <Wrench className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
                  Buka
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card">
              <CardContent className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">Pembayaran</p>
                  <p className="text-xs text-muted-foreground">Riwayat setoran showroom & bengkel serta kuitansi resmi.</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/my-payments')}>
                  Buka
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default CustomerOverviewPage;
