import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi, vehicleApi } from '../../../services/api';
import {
  ProcurementType,
  VehicleConditionType,
  BpkbLegalStatus,
  StnkStatus,
} from '../../../types/vehicle';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Checkbox } from '../../../components/ui/checkbox';
import { DatePicker } from '../../../components/ui/date-picker';
import {
  ArrowLeft,
  Truck,
  Car,
  FileText,
  DollarSign,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

export const NewProcurementPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch variants for vehicle selection
  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  const variants = variantsData?.data || [];

  const [step, setStep] = useState<number>(1);

  const [formData, setFormData] = useState({
    procurementType: 'BRAND_NEW_FACTORY' as ProcurementType,
    conditionType: 'BRAND_NEW' as VehicleConditionType,
    vendorName: '',
    vendorContactPhone: '',
    towingExpeditionName: '',
    towingPlateNumber: '',
    towingDriverName: '',
    towingDriverPhone: '',
    scheduledArrivalDate: new Date(Date.now() + 86400000),
    variantId: variants[0]?.id || 1,
    vin: '',
    engineNumber: '',
    color: 'Platinum White Pearl',
    manufactureYear: 2026,
    plateNumber: '',
    expectedOdometer: 0,
    purchaseCost: 500000000,
    estimatedRepairCost: 0,
    targetSellingPrice: 550000000,
    bpkbStatus: 'IN_HAND' as BpkbLegalStatus,
    stnkStatus: 'ACTIVE' as StnkStatus,
    taxExpiryDate: new Date(Date.now() + 31536000000), // +1 year
    plateExpiryYear: 2031,
    hasFakturOriginal: true,
    hasFormA: false,
    hasSpareKey: true,
    hasServiceBook: true,
  });

  // Keep variantId valid once variants load
  React.useEffect(() => {
    if (variants.length > 0 && !formData.variantId) {
      setFormData((prev) => ({ ...prev, variantId: variants[0].id }));
    }
  }, [variants]);

  const mutation = useMutation({
    mutationFn: () =>
      procurementApi.createProcurement({
        ...formData,
        variantId: Number(formData.variantId),
        manufactureYear: Number(formData.manufactureYear),
        purchaseCost: Number(formData.purchaseCost),
        estimatedRepairCost: Number(formData.estimatedRepairCost),
        targetSellingPrice: Number(formData.targetSellingPrice),
        expectedOdometer: Number(formData.expectedOdometer),
        plateExpiryYear: formData.plateExpiryYear ? Number(formData.plateExpiryYear) : undefined,
        scheduledArrivalDate: formData.scheduledArrivalDate.toISOString(),
        taxExpiryDate: formData.taxExpiryDate ? formData.taxExpiryDate.toISOString() : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      alert('Manifes pengadaan berhasil didaftarkan ke antrean staging!');
      navigate('/dashboard/inventory/procurement');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal mendaftarkan pengadaan unit.');
    },
  });

  const selectedVariant = variants.find((v) => v.id === Number(formData.variantId));

  const steps = [
    { num: 1, title: 'Asal Usul & Towing', icon: Truck },
    { num: 2, title: 'Spesifikasi & Identitas', icon: Car },
    { num: 3, title: 'Legalitas & Pajak', icon: FileText },
    { num: 4, title: 'Finansial & OTR', icon: DollarSign },
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Navigation Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/dashboard/inventory/procurement')}
            className="text-xs text-muted-foreground hover:text-foreground -ml-2 mb-1 gap-1 h-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Antrean Pengadaan</span>
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Daftarkan Manifes Pengadaan
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pendaftaran intake unit baru pabrikan, intake beli bekas konsumen, atau tukar tambah ke area staging.
          </p>
        </div>
      </div>

      {/* Stepper Progress Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-card p-2 rounded-[14px] border border-border/70 shadow-xs">
        {steps.map((s) => {
          const StepIcon = s.icon;
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2.5 p-2.5 rounded-[10px] text-left transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : isDone
                  ? 'text-foreground bg-muted/60 hover:bg-muted font-medium'
                  : 'text-muted-foreground hover:bg-muted/30'
              }`}
            >
              <div
                className={`h-7 w-7 rounded-[7px] flex items-center justify-center shrink-0 text-xs font-mono font-bold ${
                  isActive
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : isDone
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {isDone ? <CheckCircle2 className="h-4 w-4" /> : <StepIcon className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase font-mono opacity-80">Langkah {s.num}</div>
                <div className="text-xs truncate">{s.title}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Multi-Step Form Body */}
      <div className="bg-card rounded-[16px] border border-border/70 p-6 shadow-xs space-y-6">
        {/* Step 1: Asal Usul & Armada Towing */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">1. Asal Usul Pengadaan & Armada Towing</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pilih jalur pengadaan kendaraan dan estimasi logistik pengiriman ke bay showroom.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">Tipe Jalur Sumber</Label>
                <Select
                  value={formData.procurementType}
                  onValueChange={(val) => setFormData({ ...formData, procurementType: val as ProcurementType })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRAND_NEW_FACTORY">Mobil Baru (Pabrik ATPM)</SelectItem>
                    <SelectItem value="USED_DIRECT_BUY">Beli Langsung dari Konsumen</SelectItem>
                    <SelectItem value="USED_TRADE_IN">Tukar Tambah (Trade-In)</SelectItem>
                    <SelectItem value="CONSIGNMENT">Titip Jual (Konsinyasi)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Kondisi Fisik Awal</Label>
                <Select
                  value={formData.conditionType}
                  onValueChange={(val) => setFormData({ ...formData, conditionType: val as VehicleConditionType })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRAND_NEW">Mobil Baru (Brand New)</SelectItem>
                    <SelectItem value="USED_CERTIFIED">Bekas Bersertifikat (Certified)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Estimasi Tanggal Tiba di Showroom</Label>
                <div className="mt-1">
                  <DatePicker
                    value={formData.scheduledArrivalDate}
                    onChange={(date) => setFormData({ ...formData, scheduledArrivalDate: date })}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <Label className="text-xs">Nama Vendor / Penjual Lama</Label>
                <Input
                  placeholder="PT Toyota Astra Motor / Bpk. Hendra"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Nomor Telepon Vendor</Label>
                <Input
                  placeholder="081234567890"
                  value={formData.vendorContactPhone}
                  onChange={(e) => setFormData({ ...formData, vendorContactPhone: e.target.value })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Ekspedisi Derek / Nama Supir</Label>
                <Input
                  placeholder="PT Satria Derek / Agus"
                  value={formData.towingDriverName}
                  onChange={(e) => setFormData({ ...formData, towingDriverName: e.target.value })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70"
                />
              </div>

              <div>
                <Label className="text-xs font-mono">Nomor Plat Truk Derek</Label>
                <Input
                  placeholder="B 9876 TKL"
                  value={formData.towingPlateNumber}
                  onChange={(e) => setFormData({ ...formData, towingPlateNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs uppercase font-mono rounded-[8px] mt-1 bg-background border-border/70"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Spesifikasi & Identitas Kendaraan */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">2. Spesifikasi Teknis & Identitas Fisik</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Pastikan nomor rangka dan nomor mesin sesuai dengan Surat Jalan / BPKB fisik.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Master Model & Varian Kendaraan *</Label>
                <Link
                  to="/dashboard/inventory/master-data"
                  target="_blank"
                  className="text-[11px] text-primary hover:underline font-medium"
                >
                  + Daftarkan Model / Varian Baru di Master ↗
                </Link>
              </div>
              <Select
                value={String(formData.variantId)}
                onValueChange={(val) => setFormData({ ...formData, variantId: Number(val) })}
              >
                <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                  <SelectValue placeholder="Pilih model dan varian..." />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {variants.map((v) => (
                    <SelectItem key={v.id} value={String(v.id)}>
                      {v.model?.brand?.name} {v.model?.name} - {v.name} ({v.transmission}, {v.fuelType})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedVariant && (
                <div className="mt-2 p-3 rounded-[10px] bg-muted/40 border border-border/60 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Merek: <strong className="text-foreground">{selectedVariant.model?.brand?.name}</strong></span>
                  <span>Model: <strong className="text-foreground">{selectedVariant.model?.name}</strong></span>
                  <span>Kategori: <strong className="text-foreground">{selectedVariant.model?.category || 'SUV'}</strong></span>
                  <span>Transmisi: <strong className="text-foreground">{selectedVariant.transmission}</strong></span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-mono">Nomor Rangka (VIN) 17-Digit</Label>
                <Input
                  placeholder="MHFK1234567890..."
                  value={formData.vin}
                  onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[8px] mt-1 bg-background border-border/70"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-mono">Nomor Mesin</Label>
                <Input
                  placeholder="2NR-FE-987654..."
                  value={formData.engineNumber}
                  onChange={(e) => setFormData({ ...formData, engineNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[8px] mt-1 bg-background border-border/70"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs">Warna Eksterior</Label>
                <Input
                  placeholder="Attitude Black Mica"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Tahun Perakitan</Label>
                <Input
                  type="number"
                  min="2000"
                  max="2030"
                  value={formData.manufactureYear}
                  onChange={(e) => setFormData({ ...formData, manufactureYear: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Plat Nomor (Jika Ada)</Label>
                <Input
                  placeholder="B 1234 AUT"
                  value={formData.plateNumber}
                  onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[8px] mt-1 bg-background border-border/70"
                />
              </div>

              <div>
                <Label className="text-xs">Odometer Masuk (KM)</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.expectedOdometer}
                  onChange={(e) => setFormData({ ...formData, expectedOdometer: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70 font-mono"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Legalitas & Pajak Samsat */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">3. Kelengkapan Berkas & Legalitas Pajak</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Audit awal dokumen kantor: status kepemilikan BPKB, masa pajak STNK, dan kelengkapan aksesoris.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">Status Fisik BPKB</Label>
                <Select
                  value={formData.bpkbStatus}
                  onValueChange={(val) => setFormData({ ...formData, bpkbStatus: val as BpkbLegalStatus })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN_HAND">On-Hand di Kasir Showroom</SelectItem>
                    <SelectItem value="LEASING_COLLATERAL">Agunan Leasing (Perlu Pelunasan)</SelectItem>
                    <SelectItem value="IN_PROCESS">Proses Balik Nama Samsat</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Status Pajak STNK</Label>
                <Select
                  value={formData.stnkStatus}
                  onValueChange={(val) => setFormData({ ...formData, stnkStatus: val as StnkStatus })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Aktif Hidup</SelectItem>
                    <SelectItem value="EXPIRED">Mati Pajak Tahunan</SelectItem>
                    <SelectItem value="BLOCKED">Terblokir ETLE / Samsat</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Masa Berlaku Pajak (PKB)</Label>
                <div className="mt-1">
                  <DatePicker
                    value={formData.taxExpiryDate}
                    onChange={(date) => setFormData({ ...formData, taxExpiryDate: date })}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Tahun Plat 5-Tahunan</Label>
                <Input
                  type="number"
                  placeholder="2031"
                  value={formData.plateExpiryYear}
                  onChange={(e) => setFormData({ ...formData, plateExpiryYear: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70 font-mono"
                />
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-muted/30 border border-border/60 space-y-3">
              <span className="text-xs font-semibold text-foreground">Kelengkapan Bukti & Aksesoris Fisik:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <Checkbox
                    checked={formData.hasFakturOriginal}
                    onCheckedChange={(c) => setFormData({ ...formData, hasFakturOriginal: Boolean(c) })}
                  />
                  <span>Faktur Asli Ada</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <Checkbox
                    checked={formData.hasSpareKey}
                    onCheckedChange={(c) => setFormData({ ...formData, hasSpareKey: Boolean(c) })}
                  />
                  <span>Kunci Cadangan</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <Checkbox
                    checked={formData.hasServiceBook}
                    onCheckedChange={(c) => setFormData({ ...formData, hasServiceBook: Boolean(c) })}
                  />
                  <span>Buku Servis / Manual</span>
                </label>

                <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                  <Checkbox
                    checked={formData.hasFormA}
                    onCheckedChange={(c) => setFormData({ ...formData, hasFormA: Boolean(c) })}
                  />
                  <span>Form A (CBU Impor)</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Struktur Biaya & Target OTR */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">4. Struktur Biaya Finansial & Target OTR</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Struktur kalkulasi modal beli riil dealer (HPP), estimasi rekondisi, dan target penawaran ke pembeli.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs">Harga Tebus / Beli Bersih (HPP)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000000"
                  value={formData.purchaseCost}
                  onChange={(e) => setFormData({ ...formData, purchaseCost: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70 font-mono font-bold"
                  required
                />
                <span className="text-[11px] text-muted-foreground mt-1 block font-mono">
                  Rp {Number(formData.purchaseCost || 0).toLocaleString('id-ID')}
                </span>
              </div>

              <div>
                <Label className="text-xs">Estimasi Poles / Rekondisi</Label>
                <Input
                  type="number"
                  min="0"
                  step="500000"
                  value={formData.estimatedRepairCost}
                  onChange={(e) => setFormData({ ...formData, estimatedRepairCost: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70 font-mono"
                />
                <span className="text-[11px] text-muted-foreground mt-1 block font-mono">
                  Rp {Number(formData.estimatedRepairCost || 0).toLocaleString('id-ID')}
                </span>
              </div>

              <div>
                <Label className="text-xs">Target Penawaran OTR Showroom</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000000"
                  value={formData.targetSellingPrice}
                  onChange={(e) => setFormData({ ...formData, targetSellingPrice: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[8px] mt-1 bg-background border-border/70 font-mono font-bold text-emerald-600 dark:text-emerald-400"
                  required
                />
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-mono">
                  Rp {Number(formData.targetSellingPrice || 0).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Summary Review Card */}
            <div className="p-4 rounded-[12px] bg-muted/40 border border-border/70 space-y-2 mt-4 text-xs">
              <span className="font-semibold text-foreground">Ringkasan Konfirmasi Manifes:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-muted-foreground">
                <div>
                  <span>Jalur:</span> <strong className="text-foreground block">{formData.procurementType}</strong>
                </div>
                <div>
                  <span>VIN:</span> <strong className="text-foreground block font-mono">{formData.vin || '-'}</strong>
                </div>
                <div>
                  <span>Mesin:</span> <strong className="text-foreground block font-mono">{formData.engineNumber || '-'}</strong>
                </div>
                <div>
                  <span>Vendor:</span> <strong className="text-foreground block">{formData.vendorName || '-'}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step Navigation Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-border/60">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setStep((s) => s - 1)}
              className="rounded-[8px] h-9 text-xs gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Sebelumnya</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate('/dashboard/inventory/procurement')}
              className="rounded-[8px] h-9 text-xs"
            >
              Batal
            </Button>
          )}

          {step < 4 ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setStep((s) => s + 1)}
              className="rounded-[8px] h-9 text-xs gap-1.5 bg-primary text-primary-foreground font-semibold hover:bg-primary/90"
            >
              <span>Lanjut ke Langkah {step + 1}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={mutation.isPending || !formData.vin || !formData.engineNumber || !formData.vendorName}
              onClick={() => mutation.mutate()}
              className="rounded-[8px] h-9 text-xs gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{mutation.isPending ? 'Mendaftarkan Manifes...' : 'Submit Manifes ke Area Staging'}</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
export default NewProcurementPage;

