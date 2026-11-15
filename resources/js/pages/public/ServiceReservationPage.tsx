import React, { useState } from 'react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { workshopApi } from '../../services/api';
import { CustomerShowroomVehicleItem, ServiceReservationItem } from '../../types/workshop';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { DatePicker } from '../../components/ui/date-picker';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import {
  Wrench,
  Car,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  LogIn,
  UserPlus,
  XCircle,
  AlertCircle,
} from 'lucide-react';

export const ServiceReservationPage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [mode, setMode] = useState<'SHOWROOM' | 'EXTERNAL'>('EXTERNAL');
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | undefined>();
  const [vehicleName, setVehicleName] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [preferredDate, setPreferredDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [preferredTime, setPreferredTime] = useState('09:30');
  const [complaint, setComplaint] = useState('');

  const { data: vehiclesRes } = useQuery({
    queryKey: ['my-showroom-vehicles'],
    queryFn: () => workshopApi.getMyShowroomVehicles(),
    enabled: isAuthenticated,
  });

  const { data: myReservationsRes, isLoading: isReservationsLoading } = useQuery({
    queryKey: ['my-service-reservations'],
    queryFn: () => workshopApi.getMyReservations(),
    enabled: isAuthenticated,
  });

  const showroomVehicles: CustomerShowroomVehicleItem[] = Array.isArray(vehiclesRes?.data)
    ? vehiclesRes.data
    : [];
  const reservations: ServiceReservationItem[] = Array.isArray(myReservationsRes?.data)
    ? myReservationsRes.data
    : [];

  const createMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createReservation(payload),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['my-service-reservations'] });
      const code = res?.data?.reservation_code || '';
      toast.success(
        `Kode Reservasi ${code} berhasil dibuat. Tunjukkan kode ini saat tiba di bengkel.`,
        'Reservasi Servis Berhasil'
      );
      setComplaint('');
      if (mode === 'EXTERNAL') {
        setVehicleName('');
        setLicensePlate('');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membuat reservasi servis.', 'Reservasi Gagal');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelMyReservation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-service-reservations'] });
      toast.success('Reservasi servis berhasil dibatalkan.', 'Dibatalkan');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal membatalkan reservasi.', 'Gagal');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint.trim()) {
      toast.error('Mohon isi keluhan atau layanan servis yang diinginkan.', 'Form Belum Lengkap');
      return;
    }

    if (mode === 'SHOWROOM') {
      if (!selectedVehicleId) {
        toast.error('Pilih unit mobil showroom Anda terlebih dahulu.', 'Form Belum Lengkap');
        return;
      }
      createMutation.mutate({
        serviceType: 'AFTERSALES_SHOWROOM',
        vehicleId: selectedVehicleId,
        customerPhone: customerPhone || undefined,
        preferredDate,
        preferredTime,
        complaint: complaint.trim(),
      });
    } else {
      if (!vehicleName.trim() || !licensePlate.trim()) {
        toast.error('Isi nama/merk mobil dan nomor polisi kendaraan Anda.', 'Form Belum Lengkap');
        return;
      }
      createMutation.mutate({
        serviceType: 'GENERAL_SERVICE_EXTERNAL',
        vehicleName: vehicleName.trim(),
        licensePlate: licensePlate.toUpperCase().trim(),
        customerPhone: customerPhone || undefined,
        preferredDate,
        preferredTime,
        complaint: complaint.trim(),
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
      case 'CONFIRMED':
        return <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[11px]">Menunggu Kedatangan</Badge>;
      case 'CHECKED_IN':
        return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px]">Sudah Check-In di Bengkel</Badge>;
      case 'CANCELLED':
        return <Badge className="bg-rose-50 text-rose-700 border-rose-200 text-[11px]">Dibatalkan</Badge>;
      default:
        return <Badge variant="outline" className="text-[11px]">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-[80vh] bg-zinc-50/50 py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <Wrench className="w-3.5 h-3.5" />
            <span>Bengkel & Service Center AutoMobil</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900">
            Reservasi Jadwal Servis Bengkel
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 max-w-2xl mx-auto leading-relaxed">
            Pesan jadwal servis lebih awal agar tidak mengantre lama di bengkel. Terbuka untuk pemilik mobil umum maupun pelanggan showroom (aftersales & klaim garansi).
          </p>
        </div>

        {!isAuthenticated ? (
          <Card className="rounded-2xl border-zinc-200 shadow-sm overflow-hidden">
            <CardContent className="p-8 text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <Wrench className="w-6 h-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-zinc-900">Masuk atau Daftar Akun untuk Reservasi</h2>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Reservasi online mewajibkan akun agar riwayat servis & kode booking Anda tersimpan rapi. Belum pernah beli mobil di showroom? Anda tetap bisa mendaftar akun baru dalam 1 menit.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button asChild className="rounded-xl h-10 px-5 text-xs font-semibold gap-2">
                  <Link to="/login">
                    <LogIn className="w-4 h-4" />
                    Masuk ke Akun
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-xl h-10 px-5 text-xs font-semibold gap-2">
                  <Link to="/register">
                    <UserPlus className="w-4 h-4" />
                    Daftar Akun Baru (Publik)
                  </Link>
                </Button>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-100/80 border border-zinc-200 text-[11px] text-zinc-600 max-w-lg mx-auto flex items-start gap-2 text-left">
                <AlertCircle className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Datang langsung tanpa reservasi (Walk-In)?</strong> Anda tidak perlu membuat akun — langsung datang ke bengkel dan Service Advisor kami akan membuatkan nomor antrean di tempat.
                </span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <Card className="lg:col-span-7 rounded-2xl border-zinc-200 shadow-sm">
              <CardHeader className="p-5 pb-3 border-b border-zinc-100">
                <CardTitle className="text-base font-bold text-zinc-900">Formulir Reservasi Servis</CardTitle>
                <CardDescription className="text-xs">
                  Atas nama: <strong>{user?.fullName}</strong> ({user?.email})
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  {showroomVehicles.length > 0 && (
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Pilih Kategori Kendaraan</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant={mode === 'SHOWROOM' ? 'default' : 'outline'}
                          onClick={() => setMode('SHOWROOM')}
                          className="h-9 rounded-xl text-xs gap-1.5"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Mobil Showroom Saya ({showroomVehicles.length})
                        </Button>
                        <Button
                          type="button"
                          variant={mode === 'EXTERNAL' ? 'default' : 'outline'}
                          onClick={() => setMode('EXTERNAL')}
                          className="h-9 rounded-xl text-xs gap-1.5"
                        >
                          <Car className="w-3.5 h-3.5" />
                          Mobil Lain / Umum
                        </Button>
                      </div>
                    </div>
                  )}

                  {mode === 'SHOWROOM' && showroomVehicles.length > 0 ? (
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Pilih Unit Mobil Showroom *</Label>
                      <div className="space-y-2">
                        {showroomVehicles.map((v) => {
                          const isSelected = selectedVehicleId === v.id;
                          return (
                            <div
                              key={v.id}
                              onClick={() => setSelectedVehicleId(v.id)}
                              className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                                  : 'border-zinc-200 hover:border-zinc-300'
                              }`}
                            >
                              <div>
                                <div className="font-bold text-zinc-900">{v.name}</div>
                                <div className="text-[11px] font-mono text-zinc-500">
                                  Plat: {v.plateNumber} &bull; SPK: {v.orderNumber}
                                </div>
                              </div>
                              {v.hasActiveWarranty && (
                                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                                  Garansi Aktif
                                </Badge>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Merek & Tipe Mobil *</Label>
                        <Input
                          value={vehicleName}
                          onChange={(e) => setVehicleName(e.target.value)}
                          placeholder="cth: Toyota Avanza 1.3 G 2022"
                          className="h-9 rounded-xl text-xs"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Nomor Polisi (Plat) *</Label>
                        <Input
                          value={licensePlate}
                          onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                          placeholder="cth: B 1234 XYZ"
                          className="h-9 rounded-xl text-xs font-mono font-bold uppercase"
                          required
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">No. WhatsApp / HP</Label>
                      <Input
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0812..."
                        className="h-9 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Tanggal Kedatangan *</Label>
                      <DatePicker
                        value={preferredDate}
                        minDate={new Date(new Date().setHours(0, 0, 0, 0))}
                        onChange={(date) => setPreferredDate(format(date, 'yyyy-MM-dd'))}
                        className="h-9 rounded-xl text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-semibold">Jam Kedatangan *</Label>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full h-9 rounded-xl border border-zinc-200 bg-white px-2.5 text-xs"
                      >
                        <option value="08:30">08:30 WIB</option>
                        <option value="09:30">09:30 WIB</option>
                        <option value="10:30">10:30 WIB</option>
                        <option value="13:00">13:00 WIB</option>
                        <option value="14:30">14:30 WIB</option>
                        <option value="16:00">16:00 WIB</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Keluhan / Kebutuhan Servis *</Label>
                    <Textarea
                      rows={3}
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="cth: Servis berkala 20.000 KM, ganti oli mesin, dan cek rem depan berdecit."
                      className="rounded-xl text-xs resize-none"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="w-full h-10 rounded-xl text-xs font-semibold gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {createMutation.isPending ? 'Mengirim Reservasi...' : 'Konfirmasi Reservasi Servis'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5 rounded-2xl border-zinc-200 shadow-sm">
              <CardHeader className="p-5 pb-3 border-b border-zinc-100">
                <CardTitle className="text-base font-bold text-zinc-900">Reservasi Servis Saya</CardTitle>
                <CardDescription className="text-xs">
                  Tunjukkan kode reservasi saat tiba di bengkel untuk check-in antrean.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {isReservationsLoading ? (
                  <p className="text-xs text-zinc-500 text-center py-6">Memuat riwayat reservasi...</p>
                ) : reservations.length === 0 ? (
                  <p className="text-xs text-zinc-500 text-center py-8">
                    Belum ada reservasi servis pada akun Anda.
                  </p>
                ) : (
                  reservations.map((r) => (
                    <div key={r.id} className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-primary">{r.reservation_code}</span>
                        {getStatusBadge(r.status)}
                      </div>
                      <div>
                        <div className="font-bold text-zinc-900">{r.vehicle_name}</div>
                        <div className="text-[11px] font-mono text-zinc-500">{r.license_plate}</div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-zinc-600">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(r.preferred_date).toLocaleDateString('id-ID')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {r.preferred_time} WIB
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 italic line-clamp-2">
                        &ldquo;{r.complaint}&rdquo;
                      </p>
                      {r.work_order && (
                        <div className="text-[11px] font-mono bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg">
                          Antrean: <strong>{r.work_order.queue_number}</strong> &bull; SPK: {r.work_order.order_number}
                        </div>
                      )}
                      {(r.status === 'PENDING' || r.status === 'CONFIRMED') && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={cancelMutation.isPending}
                          onClick={() => cancelMutation.mutate(r.id)}
                          className="w-full h-7 text-[11px] text-rose-600 border-rose-200 hover:bg-rose-50 rounded-lg"
                        >
                          <XCircle className="w-3 h-3 mr-1" />
                          Batalkan Reservasi
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceReservationPage;

