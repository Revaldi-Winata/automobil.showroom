import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../../context/ToastContext';
import { workshopApi } from '../../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { Badge } from '../../../components/ui/badge';
import { DatePicker } from '../../../components/ui/date-picker';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../../components/ui/dialog';
import {
  Wrench,
  Car,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Plus,
  AlertCircle,
  XCircle,
  FileText,
} from 'lucide-react';

export const CustomerServicesPage: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | undefined>();
  const [vehicleName, setVehicleName] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  
  // Tanggal default besok
  const [preferredDate, setPreferredDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  
  // Waktu kedatangan bebas
  const [preferredTime, setPreferredTime] = useState<string>('09:30');

  // Validasi Error Handling Jam Operasional Bengkel (08:00 - 17:00)
  const timeValidation = useMemo(() => {
    if (!preferredTime) {
      return { isValid: false, message: 'Waktu kedatangan wajib diisi.' };
    }
    const [h, m] = preferredTime.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) {
      return { isValid: false, message: 'Format waktu tidak valid.' };
    }
    const totalMinutes = h * 60 + m;
    const openMinutes = 8 * 60; // 08:00
    const closeMinutes = 17 * 60; // 17:00

    if (totalMinutes < openMinutes) {
      return {
        isValid: false,
        message: 'Bengkel belum buka pada jam ini. Jam operasional mulai pukul 08:00 WIB.',
      };
    }
    if (totalMinutes > closeMinutes) {
      return {
        isValid: false,
        message: 'Bengkel sudah tutup pada jam ini. Jam operasional berakhir pukul 17:00 WIB.',
      };
    }
    return { isValid: true, message: null };
  }, [preferredTime]);

  // 1. Ambil daftar mobil showroom milik konsumen
  const { data: myVehiclesRes } = useQuery({
    queryKey: ['customer-my-vehicles'],
    queryFn: () => workshopApi.getMyShowroomVehicles(),
  });
  const myVehicles = Array.isArray(myVehiclesRes?.data) ? myVehiclesRes.data : [];

  // 2. Ambil daftar reservasi servis
  const { data: reservationsRes, isLoading } = useQuery({
    queryKey: ['customer-my-reservations'],
    queryFn: () => workshopApi.getMyReservations(),
  });
  const reservations = Array.isArray(reservationsRes?.data) ? reservationsRes.data : [];

  // Mutasi: Buat Reservasi Baru
  const createReservationMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createReservation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-reservations'] });
      setIsModalOpen(false);
      setComplaint('');
      toast.success('Permohonan jadwal servis berhasil dikirimkan.', 'Reservasi Terkirim');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Gagal membuat reservasi.', 'Kesalahan');
    },
  });

  const [complaint, setComplaint] = useState('');

  // Mutasi: Batalkan Reservasi
  const cancelMutation = useMutation({
    mutationFn: (id: number) => workshopApi.cancelMyReservation(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customer-my-reservations'] });
      toast.info('Reservasi servis telah dibatalkan.', 'Dibatalkan');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!timeValidation.isValid) {
      toast.error(timeValidation.message || 'Waktu kedatangan di luar jam operasional bengkel.', 'Waktu Tidak Valid');
      return;
    }
    if (!complaint.trim()) {
      toast.error('Mohon isi keluhan atau kebutuhan servis Anda.', 'Form Belum Lengkap');
      return;
    }

    createReservationMutation.mutate({
      vehicleId: selectedVehicleId || undefined,
      vehicleName: selectedVehicleId ? undefined : vehicleName,
      licensePlate: selectedVehicleId ? undefined : licensePlate,
      preferredDate,
      preferredTime,
      complaint: complaint.trim(),
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            Dikonfirmasi Bengkel
          </Badge>
        );
      case 'COMPLETED':
        return (
          <Badge className="bg-blue-50 text-blue-800 border-blue-200 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            Servis Selesai
          </Badge>
        );
      case 'CANCELLED':
        return (
          <Badge className="bg-rose-50 text-rose-800 border-rose-200 text-xs">
            Dibatalkan
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-xs">
            <Clock className="h-3.5 w-3.5 mr-1" />
            Menunggu Verifikasi SA
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
            Servis & Perawatan Berkala
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Jadwalkan perawatan rutin di bengkel resmi AutoMobil dan pantau rekam medis kendaraan Anda.
          </p>
        </div>

        <Button
          onClick={() => {
            if (myVehicles.length > 0 && !selectedVehicleId) {
              setSelectedVehicleId(myVehicles[0].id);
            }
            setIsModalOpen(true);
          }}
          size="sm"
          className="h-9 px-3.5 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          <span>Buat Jadwal Servis</span>
        </Button>
      </div>

      {/* Daftar Reservasi Servis Aktif & Riwayat Menggunakan Reusable Card */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-foreground">Riwayat & Antrean Reservasi</h2>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-muted-foreground font-mono">
            Memuat data reservasi servis...
          </div>
        ) : reservations.length === 0 ? (
          <Card className="rounded-[14px] border border-dashed border-border bg-card text-center p-10 space-y-3">
            <div className="h-10 w-10 rounded-full bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
              <Wrench className="h-5 w-5" />
            </div>
            <div className="max-w-sm mx-auto">
              <p className="text-xs font-bold text-foreground">Belum Ada Reservasi Servis</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Jadwalkan ganti oli rutin, servis 10.000 km, atau pengecekan AC & rem dengan mudah tanpa perlu antre di bengkel.
              </p>
            </div>
            <Button
              onClick={() => setIsModalOpen(true)}
              size="sm"
              variant="outline"
              className="text-xs rounded-lg cursor-pointer"
            >
              Jadwalkan Servis Sekarang
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {reservations.map((item: any) => {
              const v = item.vehicle;
              const vehicleDisplayName = v
                ? `${v.variant?.model?.brand?.name || ''} ${v.variant?.model?.name || ''} ${v.variant?.name || ''}`
                : item.vehicle_name || 'Mobil Pelanggan';
              const plate = v?.plate_number || item.license_plate || '-';

              return (
                <Card
                  key={item.id}
                  className="rounded-[14px] border border-border/80 bg-card shadow-xs"
                >
                  <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-foreground">{vehicleDisplayName}</span>
                        <span className="text-xs font-mono text-muted-foreground">({plate})</span>
                        {getStatusBadge(item.status)}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                          <span>{item.preferred_date || item.preferredDate}</span>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-zinc-500" />
                          <span>Pukul {item.preferred_time || item.preferredTime} WIB</span>
                        </span>
                      </div>
                      <p className="text-xs text-foreground/90 pt-1">
                        Keluhan / Kebutuhan: <span className="text-muted-foreground">{item.complaint}</span>
                      </p>
                    </div>

                    {item.status === 'PENDING' && (
                      <Button
                        onClick={() => cancelMutation.mutate(item.id)}
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" />
                        <span>Batalkan Janji</span>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Dialog: Formulir Reservasi Servis Baru dengan Reusable DatePicker & Select */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md rounded-[14px] border border-border bg-card p-5 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              Booking Jadwal Servis Bengkel
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Tentukan tanggal dan jam kedatangan Anda. Jam operasional bengkel: 08:00 - 17:00 WIB.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2 text-xs">
            {myVehicles.length > 0 ? (
              <div className="space-y-1">
                <Label className="text-xs font-medium">Pilih Kendaraan Anda</Label>
                <Select
                  value={selectedVehicleId ? String(selectedVehicleId) : 'OTHER'}
                  onValueChange={(val) => setSelectedVehicleId(val === 'OTHER' ? undefined : Number(val))}
                >
                  <SelectTrigger className="w-full h-9">
                    <SelectValue placeholder="Pilih kendaraan..." />
                  </SelectTrigger>
                  <SelectContent>
                    {myVehicles.map((v: any) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.name} ({v.plateNumber})
                      </SelectItem>
                    ))}
                    <SelectItem value="OTHER">Mobil Lain (Luar Showroom)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {(!selectedVehicleId || myVehicles.length === 0) && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Nama / Tipe Mobil</Label>
                  <Input
                    placeholder="Contoh: Honda Civic Turbo"
                    value={vehicleName}
                    onChange={(e) => setVehicleName(e.target.value)}
                    className="h-9 text-xs"
                    required={!selectedVehicleId}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium">Nomor Plat Polisi</Label>
                  <Input
                    placeholder="B 1234 XYZ"
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value)}
                    className="h-9 text-xs font-mono"
                    required={!selectedVehicleId}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              {/* Pilihan Tanggal Menggunakan Reusable DatePicker */}
              <div className="space-y-1">
                <Label className="text-xs font-medium">Pilihan Tanggal</Label>
                <DatePicker
                  value={preferredDate}
                  onChange={(date) => {
                    const yyyy = date.getFullYear();
                    const mm = String(date.getMonth() + 1).padStart(2, '0');
                    const dd = String(date.getDate()).padStart(2, '0');
                    setPreferredDate(`${yyyy}-${mm}-${dd}`);
                  }}
                  minDate={new Date()}
                  placeholder="Pilih tanggal..."
                />
              </div>

              {/* Jam Kedatangan Bebas dengan Error Handling Jam Operasional */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">Jam Kedatangan</Label>
                  <span className="text-[10px] text-muted-foreground font-mono">08:00 - 17:00</span>
                </div>
                <Input
                  type="time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className={`h-9 text-xs font-mono ${
                    !timeValidation.isValid ? 'border-destructive focus-visible:ring-destructive' : ''
                  }`}
                  required
                />
              </div>
            </div>

            {/* Error Handling Visual Jam Operasional */}
            {!timeValidation.isValid && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-1.5 font-medium animate-in fade-in-50 duration-200">
                <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                <span>{timeValidation.message}</span>
              </div>
            )}

            {/* Shortcut Jam Populer */}
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-medium block">Pilihan Jam Cepat:</span>
              <div className="flex flex-wrap gap-1.5">
                {['08:30', '10:00', '11:30', '13:30', '15:00', '16:30'].map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setPreferredTime(slot)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-mono border transition-colors cursor-pointer ${
                      preferredTime === slot
                        ? 'bg-zinc-900 text-white border-zinc-900 font-semibold'
                        : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-medium">Keluhan / Jenis Servis yang Diinginkan</Label>
              <Textarea
                placeholder="Contoh: Ganti oli mesin berkala 10.000 KM, rem depan bunyi decit, cek tekanan ban..."
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                rows={3}
                className="text-xs resize-none"
                required
              />
            </div>

            <DialogFooter className="pt-2 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="h-8 text-xs rounded-lg cursor-pointer"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createReservationMutation.isPending || !timeValidation.isValid}
                size="sm"
                className="h-8 px-4 text-xs font-semibold rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
              >
                {createReservationMutation.isPending ? 'Mengirim...' : 'Konfirmasi Booking'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerServicesPage;
