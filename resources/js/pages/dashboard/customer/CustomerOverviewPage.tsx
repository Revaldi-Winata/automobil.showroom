import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { workshopApi, salesApi, testDriveApi } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Badge } from '../../../components/ui/badge';
import {
  Car,
  Wrench,
  Receipt,
  ShieldCheck,
  Calendar,
  KeyRound,
  RefreshCw,
  Phone,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  HelpCircle,
  Truck,
  MessageSquare,
  Bell,
} from 'lucide-react';

export const CustomerOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // 1. Ambil data mobil showroom yang dimiliki konsumen
  const { data: myVehiclesRes, isLoading: isVehiclesLoading } = useQuery({
    queryKey: ['customer-my-vehicles'],
    queryFn: () => workshopApi.getMyShowroomVehicles(),
  });
  const myVehicles = Array.isArray(myVehiclesRes?.data) ? myVehiclesRes.data : [];

  // 2. Ambil pesanan SPK berjalan milik konsumen
  const { data: ordersRes, isLoading: isOrdersLoading } = useQuery({
    queryKey: ['customer-my-orders'],
    queryFn: () => salesApi.getSalesOrders(),
  });
  const myOrders = Array.isArray(ordersRes?.data) ? ordersRes.data : [];
  const activeOrder = myOrders.find((so: any) => so.status !== 'DELIVERED' && so.status !== 'CANCELLED') || myOrders[0];

  // 3. Ambil reservasi servis mandiri
  const { data: reservationsRes, isLoading: isReservationsLoading } = useQuery({
    queryKey: ['customer-my-reservations'],
    queryFn: () => workshopApi.getMyReservations(),
  });
  const myReservations = Array.isArray(reservationsRes?.data) ? reservationsRes.data : [];
  const upcomingReservation = myReservations.find((r: any) => r.status === 'PENDING' || r.status === 'CONFIRMED');

  // 4. Ambil jadwal Test Drive
  const { data: testDrivesRes } = useQuery({
    queryKey: ['customer-my-test-drives'],
    queryFn: () => testDriveApi.getTestDrives(),
  });
  const myTestDrives = Array.isArray(testDrivesRes?.data) ? testDrivesRes.data : [];
  const activeTestDrive = myTestDrives.find((td: any) => td.status === 'REQUESTED' || td.status === 'CONFIRMED');

  // Metrik Ringkas
  const activeWarrantiesCount = myVehicles.filter((v: any) => v.hasActiveWarranty).length;
  const activeOrdersCount = myOrders.filter((o: any) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length;
  const pendingReservationsCount = myReservations.filter((r: any) => r.status === 'PENDING' || r.status === 'CONFIRMED').length;

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  return (
    <div className="space-y-6">
      {/* ========================================================
          1. HEADER BAR RINGKAS (DESIGN.md Section 8.1)
          ======================================================== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50 text-orange-800 border border-orange-200 text-[11px] font-semibold select-text mb-1">
            <Sparkles className="h-3.5 w-3.5 text-orange-600" />
            <span>Garasi Resmi Pelanggan</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Halo, {user?.fullName || 'Pelanggan Setia'}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pantau status unit kendaraan, kemajuan pesanan SPK resmi, dan agenda servis berkala Anda di satu tempat.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => navigate('/dashboard/chat')}
            variant="outline"
            size="sm"
            className="h-9 px-3 text-xs font-semibold rounded-lg border-border cursor-pointer"
          >
            <MessageSquare className="h-4 w-4 mr-1.5" />
            <span>Chat Advisor</span>
          </Button>
          <Button
            onClick={() => navigate('/dashboard/catalog')}
            variant="outline"
            size="sm"
            className="h-9 px-3 text-xs font-semibold rounded-lg border-border cursor-pointer"
          >
            <Car className="h-4 w-4 mr-1.5" />
            <span>Katalog</span>
          </Button>
          <Button
            onClick={() => navigate('/dashboard/my-services')}
            size="sm"
            className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
          >
            <Wrench className="h-4 w-4 mr-1.5" />
            <span>Booking Servis</span>
          </Button>
        </div>
      </div>

      {/* ========================================================
          2. STRIP METRIK KPI KOMPAK MENGGUNAKAN REUSABLE CARD
          ======================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Mobil di Garasi</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Car className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{myVehicles.length} Unit</div>
            <span className="text-[11px] text-emerald-700 font-medium">
              {activeWarrantiesCount > 0 ? `${activeWarrantiesCount} Bergaransi Aktif` : 'Terdaftar di Showroom'}
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Pesanan Aktif (SPK)</span>
              <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                <Receipt className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{activeOrdersCount}</div>
            <span className="text-[11px] text-blue-700 font-medium">
              {activeOrdersCount > 0 ? 'Sedang Diproses Dealer' : 'Tidak Ada Pesanan Aktif'}
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Reservasi Servis</span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{pendingReservationsCount}</div>
            <span className="text-[11px] text-amber-700 font-medium">
              {pendingReservationsCount > 0 ? 'Menunggu Tanggal Servis' : 'Semua Servis Tuntas'}
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Sesi Uji Kendara</span>
              <div className="h-8 w-8 rounded-lg bg-orange-50 text-orange-700 flex items-center justify-center">
                <KeyRound className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground mt-2">{myTestDrives.length}</div>
            <span className="text-[11px] text-muted-foreground">
              {activeTestDrive ? '1 Sesi Menunggu Konfirmasi' : 'Riwayat Pengajuan'}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================
          3. KARTU PESANAN AKTIF (JIKA ADA SPK AKTIF)
          ======================================================== */}
      {activeOrder && (
        <Card className="rounded-[14px] border border-border/80 bg-card shadow-xs overflow-hidden">
          <div className="p-4 pb-3 border-b border-border/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-slate-50/50">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">Pesanan Berjalan Anda</span>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[11px] font-mono font-medium">
                  #{activeOrder.order_number || activeOrder.orderNumber}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Surat Pesanan Kendaraan (SPK) resmi tercatat dalam sistem terpadu showroom.
              </p>
            </div>
            <Link
              to="/dashboard/my-orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              <span>Lacak Detail Progres</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <CardContent className="p-4 space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-base font-bold text-foreground">
                  {activeOrder.vehicle?.variant?.model?.brand?.name} {activeOrder.vehicle?.variant?.model?.name}{' '}
                  {activeOrder.vehicle?.variant?.name} ({activeOrder.vehicle?.year || activeOrder.vehicle?.manufacture_year})
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono">
                  <span>Warna: {activeOrder.vehicle?.color || '-'}</span>
                  <span>•</span>
                  <span>Plat: {activeOrder.vehicle?.plate_number || 'Proses BBN'}</span>
                  <span>•</span>
                  <span>Total: <strong className="text-foreground">{formatRupiah(activeOrder.total_order_price || activeOrder.totalPrice)}</strong></span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs px-2.5 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                  <span>Status: {activeOrder.status || 'DIPROSES'}</span>
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ========================================================
          4. DUA KOLOM: GARASI MOBIL SAYA & LAYANAN CEPAT
          ======================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Kolom Kiri (2 Span): Garasi Mobil Saya */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">Garasi Mobil Saya</h2>
              <p className="text-xs text-muted-foreground">
                Unit kendaraan fisik yang Anda miliki dari AutoMobil Showroom.
              </p>
            </div>
            <Link
              to="/dashboard/my-services"
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1"
            >
              <span>Riwayat Servis</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {myVehicles.length === 0 ? (
            <Card className="rounded-[14px] border border-dashed border-border bg-card text-center p-8 space-y-3">
              <div className="h-10 w-10 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
                <Car className="h-5 w-5" />
              </div>
              <div className="max-w-sm mx-auto">
                <p className="text-xs font-bold text-foreground">Belum Ada Mobil Terdaftar di Garasi</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Saat transaksi pembelian mobil Anda selesai, armada kendaraan Anda akan otomatis muncul di sini lengkap dengan kartu garansi digital.
                </p>
              </div>
              <Button
                onClick={() => navigate('/dashboard/catalog')}
                variant="outline"
                size="sm"
                className="rounded-lg text-xs"
              >
                Jelajahi Katalog Showroom
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {myVehicles.map((v: any, idx: number) => (
                <Card
                  key={idx}
                  className="rounded-[14px] border border-border/80 bg-card hover:border-zinc-300 transition-colors shadow-xs"
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-foreground">{v.name}</p>
                        {v.hasActiveWarranty && (
                          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] font-semibold">
                            <ShieldCheck className="h-3 w-3 mr-0.5" />
                            Garansi Aktif
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
                        <span>Plat: {v.plateNumber}</span>
                        <span>•</span>
                        <span>VIN: {v.vin}</span>
                      </div>
                      {v.warrantyCode && (
                        <p className="text-[11px] text-muted-foreground">
                          Kode Garansi: <strong className="font-mono text-zinc-800">{v.warrantyCode}</strong> (Berlaku s.d. {v.warrantyEndDate})
                        </p>
                      )}
                    </div>

                    <Button
                      onClick={() => navigate(`/dashboard/my-services?vehicleId=${v.id || ''}`)}
                      size="sm"
                      variant="outline"
                      className="h-8 px-3 text-xs font-semibold rounded-lg shrink-0 border-border cursor-pointer"
                    >
                      <Wrench className="h-3.5 w-3.5 mr-1 text-orange-600" />
                      <span>Jadwalkan Servis</span>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Kolom Kanan (1 Span): Layanan Cepat Pelanggan */}
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-foreground">Pintasan Layanan</h2>
            <p className="text-xs text-muted-foreground">
              Akses cepat bantuan & notifikasi pesan akun.
            </p>
          </div>

          <div className="space-y-2.5">
            {/* 1. Pusat Pesan & Notifikasi */}
            <Card
              onClick={() => navigate('/dashboard/messages')}
              className="rounded-[14px] border border-border/80 bg-card hover:bg-slate-50/80 transition-colors cursor-pointer group shadow-xs"
            >
              <CardContent className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Pesan & Notifikasi Akun</p>
                    <p className="text-[11px] text-muted-foreground">Cek pengumuman SPK & jadwal</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </CardContent>
            </Card>

            {/* 2. Chat Showroom */}
            <Card
              onClick={() => navigate('/dashboard/chat')}
              className="rounded-[14px] border border-border/80 bg-card hover:bg-slate-50/80 transition-colors cursor-pointer group shadow-xs"
            >
              <CardContent className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center transition-colors">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Chat Advisor Showroom</p>
                    <p className="text-[11px] text-muted-foreground">Tanya spesifikasi & kredit langsung</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </CardContent>
            </Card>

            {/* 3. Reservasi Servis */}
            <Card
              onClick={() => navigate('/dashboard/my-services')}
              className="rounded-[14px] border border-border/80 bg-card hover:bg-slate-50/80 transition-colors cursor-pointer group shadow-xs"
            >
              <CardContent className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                    <Wrench className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Reservasi Servis Bengkel</p>
                    <p className="text-[11px] text-muted-foreground">Pilih stall & jam kedatangan mandiri</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </CardContent>
            </Card>

            {/* 4. Uji Kendara Test Drive */}
            <Card
              onClick={() => navigate('/dashboard/my-activity')}
              className="rounded-[14px] border border-border/80 bg-card hover:bg-slate-50/80 transition-colors cursor-pointer group shadow-xs"
            >
              <CardContent className="p-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-orange-50 text-orange-700 flex items-center justify-center group-hover:bg-orange-100 transition-colors">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground">Ajukan Uji Kendara (Test Drive)</p>
                    <p className="text-[11px] text-muted-foreground">Coba mobil impian di jalan raya</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
              </CardContent>
            </Card>

            {/* 5. Konsultasi Sales via WhatsApp */}
            <a
              href="https://wa.me/6281234567890?text=Halo%20AutoMobil,%20saya%20ingin%20berkonsultasi%20terkait%20layanan%20showroom."
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              <Card className="rounded-[14px] border border-emerald-200/80 bg-emerald-50/40 hover:bg-emerald-50/80 transition-colors cursor-pointer group shadow-xs">
                <CardContent className="p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-emerald-950">Chat Sales via WhatsApp</p>
                      <p className="text-[11px] text-emerald-800">Konsultasi simulasi kredit & unit</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-emerald-700 group-hover:text-emerald-900 group-hover:translate-x-0.5 transition-all" />
                </CardContent>
              </Card>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerOverviewPage;
