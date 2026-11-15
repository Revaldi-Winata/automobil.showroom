import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { workshopApi, crmApi, vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import { WorkOrderServiceType } from '../../../types/workshop';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Textarea } from '../../../components/ui/textarea';
import { Badge } from '../../../components/ui/badge';
import { Card } from '../../../components/ui/card';
import {
  ArrowLeft,
  Car,
  User,
  ShieldCheck,
  MapPin,
  Clock,
  Sparkles,
  CheckCircle2,
  FileText,
} from 'lucide-react';

export const NewIntakeTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Form states
  const [serviceType, setServiceType] = useState<WorkOrderServiceType>('GENERAL_SERVICE_EXTERNAL');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | undefined>();
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | undefined>();
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInVehicle, setWalkInVehicle] = useState('');
  const [walkInPlate, setWalkInPlate] = useState('');
  const [currentMileage, setCurrentMileage] = useState<number>(15000);
  const [customerComplaint, setCustomerComplaint] = useState('');
  const [parkingBay, setParkingBay] = useState('Parkiran Antrean A');
  const [isAftersalesWarranty, setIsAftersalesWarranty] = useState(false);

  // Queries for showroom customers & vehicles if linked
  const { data: customersRes } = useQuery({
    queryKey: ['customers-intake-select'],
    queryFn: () => crmApi.getCustomers({ limit: 100 }),
    enabled: serviceType !== 'GENERAL_SERVICE_EXTERNAL',
  });

  const { data: vehiclesRes } = useQuery({
    queryKey: ['vehicles-intake-select'],
    queryFn: () => vehicleApi.getVehicles({ limit: 100 }),
    enabled: serviceType !== 'GENERAL_SERVICE_EXTERNAL',
  });

  const rawCust = customersRes?.data;
  const customersList = Array.isArray(rawCust?.items) ? rawCust.items : Array.isArray(rawCust) ? rawCust : [];

  const rawVeh = vehiclesRes?.data;
  const vehiclesList = Array.isArray(rawVeh?.items) ? rawVeh.items : Array.isArray(rawVeh) ? rawVeh : [];

  const intakeMutation = useMutation({
    mutationFn: (payload: any) => workshopApi.createIntakeTicket(payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['workshop-active-orders'] });
      toast.success(
        res.message || `Nomor Antrean ${res.data?.queue_number || ''} berhasil dibuat.`,
        'Tiket Antrean Dibuat'
      );
      navigate('/dashboard/workshop/orders');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Gagal menerbitkan Tiket Masuk Servis.', 'Gagal');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerComplaint.trim()) {
      toast.error('Mohon isi keluhan pelanggan atau rincian servis yang diinginkan.', 'Form Belum Lengkap');
      return;
    }

    const payload: any = {
      serviceType,
      currentMileage: Number(currentMileage) || 0,
      customerComplaint,
      parkingBayLocation: parkingBay,
      isAftersalesWarranty,
    };

    if (serviceType === 'AFTERSALES_SHOWROOM') {
      if (!selectedCustomerId) {
        toast.error('Pilih data customer pembeli mobil dari showroom AutoMobil.', 'Form Belum Lengkap');
        return;
      }
      payload.customerId = selectedCustomerId;
      payload.vehicleId = selectedVehicleId;
    } else if (serviceType === 'INTERNAL_RECONDITION') {
      if (!selectedVehicleId) {
        toast.error('Pilih unit kendaraan stok showroom untuk direkondisi.', 'Form Belum Lengkap');
        return;
      }
      payload.vehicleId = selectedVehicleId;
    } else {
      if (!walkInName || !walkInVehicle || !walkInPlate) {
        toast.error('Mohon lengkapi Nama Pelanggan, Nama Kendaraan, dan Nomor Polisi.', 'Form Belum Lengkap');
        return;
      }
      payload.customerName = walkInName;
      payload.customerPhone = walkInPhone;
      payload.externalVehicleName = walkInVehicle;
      payload.externalLicensePlate = walkInPlate;
    }

    intakeMutation.mutate(payload);
  };

  return (
    <div className="space-y-6 font-sans max-w-5xl mx-auto pb-12">
      {/* 1. Breadcrumbs & Top Navigation */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="rounded-[10px] text-xs h-8 text-muted-foreground hover:text-foreground">
            <Link to="/dashboard/workshop/queue">
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Kembali ke Antrean
            </Link>
          </Button>
          <span className="text-muted-foreground/50">/</span>
          <span className="text-xs font-semibold text-foreground">
            Pendaftaran Antrean Servis Baru
          </span>
        </div>
      </div>

      {/* Page Title */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
          Pendaftaran Antrean Servis Kendaraan
        </h1>
        <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
          Formulir penerimaan kendaraan masuk ke bengkel. Data kendaraan akan masuk ke daftar Antrean Service untuk diproses ke Surat Perintah Kerja (SPK).
        </p>
      </div>

      {/* 2. Spacious Two-Column Form Layout */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (Main Form - 2 Cols) */}
        <div className="lg:col-span-2 space-y-5">
          {/* Section 1: Service Category */}
          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm border-b border-border/60 pb-2">
              <Car className="w-4 h-4 text-primary" />
              <span>1. Kategori Pelayanan Servis</span>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1 text-xs">
                Pilih Tipe Pelayanan Kendaraan *
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as any)}
                className="w-full h-10 rounded-[10px] border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="GENERAL_SERVICE_EXTERNAL">Servis Umum Kendaraan Luar (Walk-In Customer)</option>
                <option value="AFTERSALES_SHOWROOM">Garansi Servis After-Sales Showroom AutoMobil (1 Tahun)</option>
                <option value="INTERNAL_RECONDITION">Rekondisi Internal Stok Showroom</option>
              </select>
              <p className="text-[11px] text-muted-foreground mt-1">
                Servis umum terbuka untuk semua jenis kendaraan penumpang. Bukan perbaikan bodi/cat.
              </p>
            </div>
          </div>

          {/* Section 2: Customer & Vehicle Information */}
          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm border-b border-border/60 pb-2">
              <User className="w-4 h-4 text-primary" />
              <span>2. Identitas Pelanggan & Spesifikasi Kendaraan</span>
            </div>

            {serviceType === 'GENERAL_SERVICE_EXTERNAL' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Nama Lengkap Pemilik Mobil *</label>
                  <Input
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    placeholder="cth: Bapak Budi Santoso"
                    className="h-10 text-xs rounded-[10px]"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground block mb-1">Nomor Telepon / WhatsApp</label>
                  <Input
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    placeholder="cth: 081234567890"
                    className="h-10 text-xs rounded-[10px]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground block mb-1">Merek & Nama Tipe Mobil *</label>
                  <Input
                    value={walkInVehicle}
                    onChange={(e) => setWalkInVehicle(e.target.value)}
                    placeholder="cth: Toyota Avanza 1.3 G 2026 / Honda HR-V"
                    className="h-10 text-xs rounded-[10px]"
                    required
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground block mb-1">Nomor Polisi (Plat Nomor) *</label>
                  <Input
                    value={walkInPlate}
                    onChange={(e) => setWalkInPlate(e.target.value)}
                    placeholder="cth: B 1234 AUTO"
                    className="h-10 text-xs rounded-[10px] uppercase font-mono font-bold"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Pilih Data Pelanggan Terdaftar</label>
                  <select
                    value={selectedCustomerId || ''}
                    onChange={(e) => setSelectedCustomerId(Number(e.target.value) || undefined)}
                    className="w-full h-10 rounded-[10px] border border-border bg-background px-3 text-xs"
                  >
                    <option value="">-- Pilih Customer Showroom --</option>
                    {customersList.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName || c.full_name} ({c.phone || '-'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Pilih Mobil Stok / Pembelian AutoMobil</label>
                  <select
                    value={selectedVehicleId || ''}
                    onChange={(e) => setSelectedVehicleId(Number(e.target.value) || undefined)}
                    className="w-full h-10 rounded-[10px] border border-border bg-background px-3 text-xs"
                  >
                    <option value="">-- Pilih Kendaraan AutoMobil --</option>
                    {vehiclesList.map((v: any) => (
                      <option key={v.id} value={v.id}>
                        {v.variant?.name || v.brand?.name || 'Mobil'} (Plat: {v.plateNumber || v.vin})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Odometer & Parking Bay */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60 text-xs">
              <div>
                <label className="font-semibold text-foreground block mb-1">Kilometer Odometer (KM)</label>
                <Input
                  type="number"
                  value={currentMileage}
                  onChange={(e) => setCurrentMileage(Number(e.target.value))}
                  placeholder="KM saat ini"
                  className="h-10 text-xs rounded-[10px] font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Alokasi Bay Parkiran Antrean</label>
                <select
                  value={parkingBay}
                  onChange={(e) => setParkingBay(e.target.value)}
                  className="w-full h-10 rounded-[10px] border border-border bg-background px-3 text-xs"
                >
                  <option value="Parkiran Antrean A">Parkiran Antrean A (Dekat Pintu Kasir)</option>
                  <option value="Parkiran Antrean B">Parkiran Antrean B (Samping Showroom)</option>
                  <option value="Parkiran Antrean C">Parkiran Antrean C (Lobi Depan)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 3: Customer Complaint & Warranty */}
          <div className="p-5 rounded-[16px] bg-card border border-border/80 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm border-b border-border/60 pb-2">
              <FileText className="w-4 h-4 text-primary" />
              <span>3. Uraian Keluhan & Permintaan Servis</span>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1 text-xs">
                Keluhan Pelanggan / Paket Servis yang Diminta *
              </label>
              <Textarea
                rows={4}
                value={customerComplaint}
                onChange={(e) => setCustomerComplaint(e.target.value)}
                placeholder="Tuliskan keluhan pengemudi, misal: Servis berkala 15.000 KM, cek getaran rem saat kecepatan tinggi, dan ganti oli mesin."
                className="text-xs rounded-[10px]"
                required
              />
            </div>

            {/* Warranty Checkbox */}
            <div className="p-3.5 rounded-[12px] bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-emerald-950">
                    Klaim Garansi Servis 1 Tahun Showroom AutoMobil
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    Bebas biaya ongkos kerja jasa perawatan & pembersihan berkala
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isAftersalesWarranty}
                onChange={(e) => setIsAftersalesWarranty(e.target.checked)}
                className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right Column (Instructions, Summary, Actions - 1 Col) */}
        <div className="space-y-4">
          {/* Card: SOP Alur Kerja Service Advisor */}
          <Card className="rounded-[16px] bg-card border-border/80 p-4 shadow-xs space-y-3 text-xs">
            <div className="font-bold text-foreground flex items-center gap-2 border-b border-border/60 pb-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Alur Kerja Service Advisor</span>
            </div>
            <div className="space-y-2 text-muted-foreground leading-relaxed text-[11px]">
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">1</span>
                <span>Tiket diterbitkan dengan nomor antrean otomatis (`A-01`, `A-02`).</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">2</span>
                <span>Mobil diarahkan ke {parkingBay} atau langsung naik Car Lift Pit Servis.</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">3</span>
                <span>Mekanik melakukan pemeriksaan fisik dengan lembar checklist kertas standar.</span>
              </div>
            </div>
          </Card>

          {/* Card: Actions */}
          <Card className="rounded-[16px] bg-card border-border/80 p-4 shadow-xs space-y-3">
            <Button
              type="submit"
              disabled={intakeMutation.isPending}
              className="w-full h-11 rounded-[12px] text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" />
              {intakeMutation.isPending ? 'Menerbitkan Tiket...' : 'Simpan & Terbitkan Tiket'}
            </Button>

            <Button
              asChild
              type="button"
              variant="outline"
              className="w-full h-10 rounded-[10px] text-xs"
            >
              <Link to="/dashboard/workshop/intake">
                Batal & Kembali
              </Link>
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default NewIntakeTicketPage;

