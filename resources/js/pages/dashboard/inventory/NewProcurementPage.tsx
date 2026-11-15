import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi, vehicleApi } from '../../../services/api';
import { useToast } from '../../../context/ToastContext';
import {
  ProcurementType,
  ProcurementPaymentStatus,
  VehicleConditionType,
  BpkbLegalStatus,
  StnkStatus,
  TransmissionType,
  FuelType,
} from '../../../types/vehicle';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Badge } from '../../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Checkbox } from '../../../components/ui/checkbox';
import { DatePicker } from '../../../components/ui/date-picker';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Wallet,
} from 'lucide-react';

const TYPE_META: Record<
  ProcurementType,
  { label: string; shortLabel: string; desc: string }
> = {
  BRAND_NEW_FACTORY: {
    label: 'Unit Baru (Pabrik / ATPM)',
    shortLabel: 'Unit Baru',
    desc: 'Penerimaan unit baru dari pabrik/distributor resmi lengkap dengan No. DO dan skema pelunasan.',
  },
  USED_DIRECT_BUY: {
    label: 'Unit Bekas (Beli Putus)',
    shortLabel: 'Unit Bekas',
    desc: 'Pembelian langsung unit bekas dari perorangan/vendor dengan pencairan pembayaran via Kasir Showroom.',
  },
  USED_TRADE_IN: {
    label: 'Trade-In (Tukar Tambah)',
    shortLabel: 'Trade-In',
    desc: 'Unit bekas dari tukar tambah konsumen yang nilainya memotong tagihan SPK mobil baru.',
  },
  CONSIGNMENT: {
    label: 'Titip Jual (Konsinyasi)',
    shortLabel: 'Titip Jual',
    desc: 'Unit titipan pemilik dengan perjanjian komisi dan pencairan hasil penjualan setelah unit terjual.',
  },
};

export const NewProcurementPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  const initialTypeParam = searchParams.get('type') as ProcurementType | null;
  const validTypes: ProcurementType[] = ['BRAND_NEW_FACTORY', 'USED_DIRECT_BUY', 'USED_TRADE_IN', 'CONSIGNMENT'];
  const initialType: ProcurementType =
    initialTypeParam && validTypes.includes(initialTypeParam) ? initialTypeParam : 'BRAND_NEW_FACTORY';

  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });
  const variants = variantsData?.data || [];

  const [useInlineVariant, setUseInlineVariant] = useState<boolean>(false);
  const [inlineSpec, setInlineSpec] = useState({
    brandName: '',
    modelName: '',
    category: 'MPV',
    variantName: '',
    transmission: 'AUTOMATIC' as TransmissionType,
    fuelType: 'PETROL' as FuelType,
    engineCapacity: 1500,
    seatCapacity: 5,
  });

  const [formData, setFormData] = useState({
    procurementType: initialType,
    conditionType: (initialType === 'BRAND_NEW_FACTORY' ? 'BRAND_NEW' : 'USED_CERTIFIED') as VehicleConditionType,
    doReferenceNumber: '',
    vendorName: '',
    vendorContactPhone: '',
    vendorBankAccount: '',
    towingExpeditionName: '',
    towingPlateNumber: '',
    towingDriverName: '',
    scheduledArrivalDate: new Date(),
    variantId: variants[0]?.id || 0,
    vin: '',
    engineNumber: '',
    color: '',
    manufactureYear: new Date().getFullYear(),
    plateNumber: '',
    expectedOdometer: 0,
    purchaseCost: 0,
    estimatedRepairCost: 0,
    targetSellingPrice: 0,
    paymentStatus: 'UNPAID' as ProcurementPaymentStatus,
    dpAmount: 0,
    bpkbStatus: 'IN_HAND' as BpkbLegalStatus,
    stnkStatus: 'ACTIVE' as StnkStatus,
    taxExpiryDate: new Date(Date.now() + 31536000000),
    plateExpiryYear: new Date().getFullYear() + 5,
    hasFakturOriginal: true,
    hasFormA: false,
    hasSpareKey: true,
    hasServiceBook: true,
  });

  const [consignmentData, setConsignmentData] = useState({
    consignorName: '',
    consignorPhone: '',
    consignorIdNumber: '',
    consignorBankAccount: '',
    agreedOwnerPayout: 0,
    commissionType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
    commissionValue: 5,
    contractStartDate: new Date(),
    contractEndDate: new Date(Date.now() + 90 * 86400000),
  });

  useEffect(() => {
    if (variants.length > 0 && !formData.variantId) {
      setFormData((prev) => ({ ...prev, variantId: variants[0].id }));
    }
  }, [variants, formData.variantId]);

  const mutation = useMutation({
    mutationFn: () => {
      const isConsignment = formData.procurementType === 'CONSIGNMENT';
      const vendorDisplayName = isConsignment
        ? consignmentData.consignorName.trim() || formData.vendorName.trim()
        : formData.vendorName.trim();

      return procurementApi.createProcurement({
        ...formData,
        vendorName: vendorDisplayName,
        variantId: useInlineVariant ? undefined : Number(formData.variantId),
        ...(useInlineVariant
          ? {
              brandName: inlineSpec.brandName.trim(),
              modelName: inlineSpec.modelName.trim(),
              category: inlineSpec.category,
              variantName: inlineSpec.variantName.trim() || 'Standard',
              transmission: inlineSpec.transmission,
              fuelType: inlineSpec.fuelType,
              engineCapacity: Number(inlineSpec.engineCapacity),
              seatCapacity: Number(inlineSpec.seatCapacity),
            }
          : {}),
        ...(isConsignment
          ? {
              consignorName: consignmentData.consignorName.trim() || vendorDisplayName,
              consignorPhone: consignmentData.consignorPhone.trim() || formData.vendorContactPhone.trim() || '-',
              consignorIdNumber: consignmentData.consignorIdNumber.trim() || undefined,
              consignorBankAccount: consignmentData.consignorBankAccount.trim() || undefined,
              agreedOwnerPayout: Number(consignmentData.agreedOwnerPayout),
              commissionType: consignmentData.commissionType,
              commissionValue: Number(consignmentData.commissionValue),
              contractStartDate: consignmentData.contractStartDate.toISOString().split('T')[0],
              contractEndDate: consignmentData.contractEndDate.toISOString().split('T')[0],
            }
          : {}),
        purchaseCost: isConsignment ? 0 : Number(formData.purchaseCost || 0),
        estimatedRepairCost: Number(formData.estimatedRepairCost || 0),
        targetSellingPrice: Number(formData.targetSellingPrice || 0),
        dpAmount: formData.paymentStatus === 'DP_PAID' ? Number(formData.dpAmount || 0) : 0,
        manufactureYear: Number(formData.manufactureYear),
        expectedOdometer: Number(formData.expectedOdometer || 0),
        plateExpiryYear:
          formData.procurementType === 'BRAND_NEW_FACTORY' ? undefined : Number(formData.plateExpiryYear || 0) || undefined,
        scheduledArrivalDate: formData.scheduledArrivalDate.toISOString(),
        taxExpiryDate:
          formData.procurementType === 'BRAND_NEW_FACTORY' ? undefined : formData.taxExpiryDate?.toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['variants-list'] });
      toast.success('Pengadaan unit berhasil didaftarkan dan masuk antrean inspeksi!');
      navigate('/dashboard/inventory/procurement');
    },
    onError: (err: any) => {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors).flat()[0] : null;
      toast.error(String(firstError || err.response?.data?.message || 'Gagal mendaftarkan pengadaan unit.'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isConsignment = formData.procurementType === 'CONSIGNMENT';

    if (isConsignment && (!consignmentData.consignorName.trim() || !consignmentData.consignorPhone.trim())) {
      toast.error('Lengkapi nama dan nomor HP pemilik (konsinyor) untuk unit Titip Jual.');
      return;
    }
    if (!isConsignment && !formData.vendorName.trim()) {
      toast.error('Nama distributor / penjual / konsumen wajib diisi.');
      return;
    }
    if (useInlineVariant && (!inlineSpec.brandName.trim() || !inlineSpec.modelName.trim())) {
      toast.error('Isi nama merek dan model kendaraan untuk membuat varian baru.');
      return;
    }
    if (!formData.vin.trim() || !formData.engineNumber.trim() || !formData.color.trim()) {
      toast.error('Nomor rangka (VIN), nomor mesin, dan warna kendaraan wajib diisi.');
      return;
    }
    if (
      (formData.procurementType === 'BRAND_NEW_FACTORY' || formData.procurementType === 'USED_DIRECT_BUY') &&
      Number(formData.purchaseCost) <= 0
    ) {
      toast.error('Masukkan nominal harga beli / tebus dealer yang valid.');
      return;
    }
    if (isConsignment && Number(consignmentData.agreedOwnerPayout) <= 0) {
      toast.error('Masukkan nominal hak bersih pemilik (Net Payout) untuk unit Titip Jual.');
      return;
    }

    mutation.mutate();
  };

  const selectedVariant = variants.find((v) => v.id === Number(formData.variantId));
  const currentMeta = TYPE_META[formData.procurementType];
  const isNewUnit = formData.procurementType === 'BRAND_NEW_FACTORY';
  const isUsedBuy = formData.procurementType === 'USED_DIRECT_BUY';
  const isTradeIn = formData.procurementType === 'USED_TRADE_IN';
  const isConsignment = formData.procurementType === 'CONSIGNMENT';

  const isFormDirty = Boolean(
    formData.vendorName.trim() ||
      formData.vendorContactPhone.trim() ||
      formData.vendorBankAccount.trim() ||
      formData.doReferenceNumber.trim() ||
      formData.towingDriverName.trim() ||
      formData.vin.trim() ||
      formData.engineNumber.trim() ||
      formData.color.trim() ||
      formData.plateNumber.trim() ||
      Number(formData.expectedOdometer) > 0 ||
      Number(formData.purchaseCost) > 0 ||
      Number(formData.estimatedRepairCost) > 0 ||
      Number(formData.dpAmount) > 0 ||
      inlineSpec.brandName.trim() ||
      inlineSpec.modelName.trim() ||
      inlineSpec.variantName.trim() ||
      consignmentData.consignorName.trim() ||
      consignmentData.consignorPhone.trim() ||
      consignmentData.consignorIdNumber.trim() ||
      consignmentData.consignorBankAccount.trim() ||
      Number(consignmentData.agreedOwnerPayout) > 0
  );

  const handleAttemptCancel = () => {
    if (isFormDirty) {
      setConfirmDiscardOpen(true);
      return;
    }
    navigate('/dashboard/inventory/procurement');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl mx-auto pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleAttemptCancel}
            className="text-xs text-muted-foreground hover:text-foreground -ml-2 mb-1 gap-1 h-7"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Pengadaan Unit</span>
          </Button>
          <h1 className="text-xl font-bold tracking-tight text-foreground">{currentMeta.label}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{currentMeta.desc}</p>
        </div>
      </div>

      {/* SECTION 1: ASAL UNIT / PEMILIK / KONTRAK (Berbeda per 4 Tipe) */}
      <div className="bg-card rounded-[14px] border border-border/80 p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {isNewUnit && '1. Distributor ATPM & Surat Jalan (DO)'}
              {isUsedBuy && '1. Data Penjual & Penjemputan Unit'}
              {isTradeIn && '1. Referensi Konsumen & SPK Tukar Tambah'}
              {isConsignment && '1. Data Pemilik (Konsinyor) & Masa Kontrak'}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isConsignment
                ? 'Identitas pemilik unit dan rekening tujuan pencairan oleh Kasir Showroom.'
                : 'Informasi asal unit serta jadwal kedatangan ke bay showroom.'}
            </p>
          </div>
          <Badge className="bg-zinc-100 text-zinc-700 border-zinc-200 text-[10px] font-mono select-text">
            {formData.conditionType === 'BRAND_NEW' ? 'UNIT BARU' : 'UNIT BEKAS'}
          </Badge>
        </div>

        {isConsignment ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nama Pemilik (Konsinyor) *</Label>
                <Input
                  placeholder="Budi Santoso"
                  value={consignmentData.consignorName}
                  onChange={(e) => setConsignmentData({ ...consignmentData, consignorName: e.target.value })}
                  className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">No. HP / WhatsApp Pemilik *</Label>
                <Input
                  placeholder="081234567890"
                  value={consignmentData.consignorPhone}
                  onChange={(e) => setConsignmentData({ ...consignmentData, consignorPhone: e.target.value })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">No. KTP / NIK Pemilik</Label>
                <Input
                  placeholder="3171xxxxxxxxxxxx"
                  value={consignmentData.consignorIdNumber}
                  onChange={(e) => setConsignmentData({ ...consignmentData, consignorIdNumber: e.target.value })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
              <div>
                <Label className="text-xs">Rekening Pencairan Pemilik (untuk Kasir)</Label>
                <Input
                  placeholder="BCA 1234567890 a.n. Budi Santoso"
                  value={consignmentData.consignorBankAccount}
                  onChange={(e) => setConsignmentData({ ...consignmentData, consignorBankAccount: e.target.value })}
                  className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Tanggal Unit Masuk</Label>
                <div className="mt-1">
                  <DatePicker
                    value={formData.scheduledArrivalDate}
                    onChange={(d) => d && setFormData({ ...formData, scheduledArrivalDate: d })}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Tanggal Mulai Kontrak</Label>
                <div className="mt-1">
                  <DatePicker
                    value={consignmentData.contractStartDate}
                    onChange={(d) => d && setConsignmentData({ ...consignmentData, contractStartDate: d })}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Tanggal Berakhir Kontrak</Label>
                <div className="mt-1">
                  <DatePicker
                    value={consignmentData.contractEndDate}
                    onChange={(d) => d && setConsignmentData({ ...consignmentData, contractEndDate: d })}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">
                  {isNewUnit ? 'Nama ATPM / Main Dealer *' : isTradeIn ? 'Nama Konsumen Trade-In *' : 'Nama Penjual / Vendor *'}
                </Label>
                <Input
                  placeholder={isNewUnit ? 'PT Toyota Astra Motor' : 'Bpk. Hendra'}
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">No. Telepon / WhatsApp</Label>
                <Input
                  placeholder="081234567890"
                  value={formData.vendorContactPhone}
                  onChange={(e) => setFormData({ ...formData, vendorContactPhone: e.target.value })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
              <div>
                <Label className="text-xs">Tanggal Estimasi Tiba</Label>
                <div className="mt-1">
                  <DatePicker
                    value={formData.scheduledArrivalDate}
                    onChange={(d) => d && setFormData({ ...formData, scheduledArrivalDate: d })}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">
                  {isNewUnit ? 'No. DO / Surat Jalan Pabrik' : isTradeIn ? 'No. Referensi SPK Mobil Baru' : 'No. Kwitansi / Referensi Beli'}
                </Label>
                <Input
                  placeholder={isNewUnit ? 'DO-2026-00189' : isTradeIn ? 'SO-2026-0042' : 'INV-BELI-001'}
                  value={formData.doReferenceNumber}
                  onChange={(e) => setFormData({ ...formData, doReferenceNumber: e.target.value })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
              {(isNewUnit || isUsedBuy) && (
                <div>
                  <Label className="text-xs">Rekening Tujuan Pembayaran (Kasir)</Label>
                  <Input
                    placeholder="Mandiri 1230009876 a.n. Vendor"
                    value={formData.vendorBankAccount}
                    onChange={(e) => setFormData({ ...formData, vendorBankAccount: e.target.value })}
                    className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                  />
                </div>
              )}
              <div>
                <Label className="text-xs">{isNewUnit ? 'Ekspedisi / Car Carrier' : 'Supir / Kurir Pengantar (Opsional)'}</Label>
                <Input
                  placeholder="PT Satria Car Carrier / Agus"
                  value={formData.towingDriverName}
                  onChange={(e) => setFormData({ ...formData, towingDriverName: e.target.value })}
                  className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: SPESIFIKASI & IDENTITAS FISIK */}
      <div className="bg-card rounded-[14px] border border-border/80 p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">2. Spesifikasi & Identitas Kendaraan</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pilih dari Master Mobil atau buat merek/model baru langsung secara inline.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setUseInlineVariant(!useInlineVariant)}
            className="h-8 text-xs rounded-lg border-border/80"
          >
            {useInlineVariant ? 'Pilih dari Master Mobil' : '+ Input Merek/Model Baru (Inline)'}
          </Button>
        </div>

        {!useInlineVariant ? (
          <div>
            <Select
              value={String(formData.variantId)}
              onValueChange={(val) => setFormData({ ...formData, variantId: Number(val) })}
            >
              <SelectTrigger className="h-9 text-xs rounded-lg bg-background border-border/80">
                <SelectValue placeholder="Pilih model dan varian..." />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {variants.map((v) => (
                  <SelectItem key={v.id} value={String(v.id)} className="text-xs rounded-md">
                    {v.model?.brand?.name} {v.model?.name} - {v.name} ({v.transmission}, {v.fuelType})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedVariant && (
              <div className="mt-2 p-3 rounded-[10px] bg-zinc-50 border border-border/80 text-xs text-zinc-600 flex flex-wrap items-center gap-4">
                <span>Merek: <strong className="text-foreground">{selectedVariant.model?.brand?.name}</strong></span>
                <span>Model: <strong className="text-foreground">{selectedVariant.model?.name}</strong></span>
                <span>Kategori: <strong className="text-foreground">{selectedVariant.model?.category || 'SUV'}</strong></span>
                <span>Transmisi: <strong className="text-foreground">{selectedVariant.transmission}</strong></span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-3.5 rounded-[10px] bg-blue-50/60 border border-blue-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Nama Merek *</Label>
                <Input
                  placeholder="Toyota / Honda / Mazda"
                  value={inlineSpec.brandName}
                  onChange={(e) => setInlineSpec({ ...inlineSpec, brandName: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"
                />
              </div>
              <div>
                <Label className="text-xs">Nama Model *</Label>
                <Input
                  placeholder="Innova Zenix / CX-5"
                  value={inlineSpec.modelName}
                  onChange={(e) => setInlineSpec({ ...inlineSpec, modelName: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"
                />
              </div>
              <div>
                <Label className="text-xs">Nama Varian / Tipe</Label>
                <Input
                  placeholder="2.0 V Hybrid / Elite"
                  value={inlineSpec.variantName}
                  onChange={(e) => setInlineSpec({ ...inlineSpec, variantName: e.target.value })}
                  className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs">Kategori Bodi</Label>
                <Select value={inlineSpec.category} onValueChange={(v) => setInlineSpec({ ...inlineSpec, category: v })}>
                  <SelectTrigger className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MPV">MPV</SelectItem>
                    <SelectItem value="SUV">SUV</SelectItem>
                    <SelectItem value="Sedan">Sedan</SelectItem>
                    <SelectItem value="Hatchback">Hatchback</SelectItem>
                    <SelectItem value="EV / Hybrid">EV / Hybrid</SelectItem>
                    <SelectItem value="Commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Transmisi</Label>
                <Select value={inlineSpec.transmission} onValueChange={(v) => setInlineSpec({ ...inlineSpec, transmission: v as TransmissionType })}>
                  <SelectTrigger className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AUTOMATIC">Automatic</SelectItem>
                    <SelectItem value="CVT">CVT</SelectItem>
                    <SelectItem value="MANUAL">Manual</SelectItem>
                    <SelectItem value="DUAL_CLUTCH">Dual Clutch</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Bahan Bakar</Label>
                <Select value={inlineSpec.fuelType} onValueChange={(v) => setInlineSpec({ ...inlineSpec, fuelType: v as FuelType })}>
                  <SelectTrigger className="h-8 text-xs rounded-lg mt-1 bg-white border-border/80"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PETROL">Bensin</SelectItem>
                    <SelectItem value="DIESEL">Diesel</SelectItem>
                    <SelectItem value="HYBRID">Hybrid</SelectItem>
                    <SelectItem value="ELECTRIC">Electric (EV)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Kapasitas (CC)</Label>
                <Input
                  type="number"
                  value={inlineSpec.engineCapacity}
                  onChange={(e) => setInlineSpec({ ...inlineSpec, engineCapacity: Number(e.target.value) })}
                  className="h-8 text-xs font-mono rounded-lg mt-1 bg-white border-border/80"
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <Label className="text-xs font-mono">Nomor Rangka (VIN) *</Label>
            <Input
              placeholder="MHFK1234567890..."
              value={formData.vin}
              onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })}
              className="h-9 text-xs font-mono uppercase rounded-lg mt-1 bg-background border-border/80"
              required
            />
          </div>
          <div>
            <Label className="text-xs font-mono">Nomor Mesin *</Label>
            <Input
              placeholder="2NR-FE-987654..."
              value={formData.engineNumber}
              onChange={(e) => setFormData({ ...formData, engineNumber: e.target.value.toUpperCase() })}
              className="h-9 text-xs font-mono uppercase rounded-lg mt-1 bg-background border-border/80"
              required
            />
          </div>
        </div>

        <div className={`grid grid-cols-1 ${isNewUnit ? 'sm:grid-cols-2' : 'sm:grid-cols-4'} gap-3`}>
          <div>
            <Label className="text-xs">Warna Eksterior *</Label>
            <Input
              placeholder="Platinum White Pearl"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"
              required
            />
          </div>
          <div>
            <Label className="text-xs">Tahun Perakitan *</Label>
            <Input
              type="number"
              min="1995"
              max="2030"
              value={formData.manufactureYear}
              onChange={(e) => setFormData({ ...formData, manufactureYear: Number(e.target.value) })}
              className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
              required
            />
          </div>
          {!isNewUnit && (
            <>
              <div>
                <Label className="text-xs">Nomor Polisi (Nopol)</Label>
                <Input
                  placeholder="B 1234 AUT"
                  value={formData.plateNumber}
                  onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
              <div>
                <Label className="text-xs">Odometer Masuk (KM)</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.expectedOdometer}
                  onChange={(e) => setFormData({ ...formData, expectedOdometer: Number(e.target.value) })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* SECTION 3: KELENGKAPAN DOKUMEN & LEGALITAS SAMSAT */}
      <div className="bg-card rounded-[14px] border border-border/80 p-4 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-zinc-700" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {isNewUnit ? '3. Kelengkapan Dokumen Pabrikan' : '3. Legalitas BPKB, STNK, Pajak & Kelengkapan'}
            </h2>
          </div>
        </div>

        {!isNewUnit && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs">Status Fisik BPKB</Label>
              <Select
                value={formData.bpkbStatus}
                onValueChange={(val) => setFormData({ ...formData, bpkbStatus: val as BpkbLegalStatus })}
              >
                <SelectTrigger className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="IN_HAND">On-Hand (Tersedia)</SelectItem>
                  <SelectItem value="LEASING_COLLATERAL">Agunan Leasing</SelectItem>
                  <SelectItem value="IN_PROCESS">Proses Balik Nama</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Status STNK</Label>
              <Select
                value={formData.stnkStatus}
                onValueChange={(val) => setFormData({ ...formData, stnkStatus: val as StnkStatus })}
              >
                <SelectTrigger className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Aktif Hidup</SelectItem>
                  <SelectItem value="EXPIRED">Mati Pajak</SelectItem>
                  <SelectItem value="BLOCKED">Terblokir ETLE / Samsat</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Jatuh Tempo Pajak Tahunan</Label>
              <div className="mt-1">
                <DatePicker
                  value={formData.taxExpiryDate}
                  onChange={(d) => d && setFormData({ ...formData, taxExpiryDate: d })}
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Tahun Plat 5-Tahunan</Label>
              <Input
                type="number"
                value={formData.plateExpiryYear}
                onChange={(e) => setFormData({ ...formData, plateExpiryYear: Number(e.target.value) })}
                className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
              />
            </div>
          </div>
        )}

        <div className="p-3 rounded-[10px] bg-zinc-50 border border-border/80 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <Checkbox
              checked={formData.hasFakturOriginal}
              onCheckedChange={(c) => setFormData({ ...formData, hasFakturOriginal: Boolean(c) })}
            />
            <span>Faktur Asli</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <Checkbox
              checked={formData.hasSpareKey}
              onCheckedChange={(c) => setFormData({ ...formData, hasSpareKey: Boolean(c) })}
            />
            <span>Kunci Cadangan</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <Checkbox
              checked={formData.hasServiceBook}
              onCheckedChange={(c) => setFormData({ ...formData, hasServiceBook: Boolean(c) })}
            />
            <span>Buku Servis / Manual</span>
          </label>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <Checkbox
              checked={formData.hasFormA}
              onCheckedChange={(c) => setFormData({ ...formData, hasFormA: Boolean(c) })}
            />
            <span>Form A (CBU Impor)</span>
          </label>
        </div>
      </div>

      {/* SECTION 4: FINANSIAL & INTEGRASI KASIR SHOWROOM (Berbeda per 4 Tipe) */}
      <div className="bg-card rounded-[14px] border border-border/80 p-4 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-zinc-700" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {isConsignment
                  ? '4. Skema Komisi & Pencairan Titip Jual (Kasir Showroom)'
                  : isTradeIn
                    ? '4. Nilai Taksiran Trade-In & Estimasi Rekondisi'
                    : '4. Modal Pembelian & Status Pembayaran (Kasir Showroom)'}
              </h2>
            </div>
          </div>
          {isTradeIn && (
            <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-mono select-text">
              Settlement via SPK
            </Badge>
          )}
          {isConsignment && (
            <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-mono select-text">
              Cairkan Setelah Unit Terjual
            </Badge>
          )}
        </div>

        {isConsignment ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs">Hak Bersih Pemilik (Net Payout) *</Label>
              <Input
                type="number"
                min="0"
                step="1000000"
                value={consignmentData.agreedOwnerPayout}
                onChange={(e) => setConsignmentData({ ...consignmentData, agreedOwnerPayout: Number(e.target.value) })}
                className="h-9 text-xs font-mono font-bold rounded-lg mt-1 bg-background border-border/80"
                required
              />
              <span className="text-[11px] text-muted-foreground font-mono mt-1 block">
                Rp {Number(consignmentData.agreedOwnerPayout || 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div>
              <Label className="text-xs">Skema Komisi Dealer</Label>
              <Select
                value={consignmentData.commissionType}
                onValueChange={(v) => setConsignmentData({ ...consignmentData, commissionType: v as 'PERCENTAGE' | 'FIXED' })}
              >
                <SelectTrigger className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Persentase (%)</SelectItem>
                  <SelectItem value="FIXED">Nominal Tetap (Rp)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Nilai Komisi</Label>
              <Input
                type="number"
                min="0"
                value={consignmentData.commissionValue}
                onChange={(e) => setConsignmentData({ ...consignmentData, commissionValue: Number(e.target.value) })}
                className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
              />
            </div>
            <div>
              <Label className="text-xs">Estimasi Biaya Poles/Rekondisi</Label>
              <Input
                type="number"
                min="0"
                step="500000"
                value={formData.estimatedRepairCost}
                onChange={(e) => setFormData({ ...formData, estimatedRepairCost: Number(e.target.value) })}
                className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs">
                {isNewUnit ? 'Harga Tebus Dealer (HPP) *' : isTradeIn ? 'Nilai Taksiran Trade-In *' : 'Harga Beli Bersih (HPP) *'}
              </Label>
              <Input
                type="number"
                min="0"
                step="1000000"
                value={formData.purchaseCost}
                onChange={(e) => setFormData({ ...formData, purchaseCost: Number(e.target.value) })}
                className="h-9 text-xs font-mono font-bold rounded-lg mt-1 bg-background border-border/80"
                required
              />
              <span className="text-[11px] text-muted-foreground font-mono mt-1 block">
                Rp {Number(formData.purchaseCost || 0).toLocaleString('id-ID')}
              </span>
            </div>

            {!isNewUnit && (
              <div>
                <Label className="text-xs">Estimasi Biaya Rekondisi / Poles</Label>
                <Input
                  type="number"
                  min="0"
                  step="500000"
                  value={formData.estimatedRepairCost}
                  onChange={(e) => setFormData({ ...formData, estimatedRepairCost: Number(e.target.value) })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
                <span className="text-[11px] text-muted-foreground font-mono mt-1 block">
                  Rp {Number(formData.estimatedRepairCost || 0).toLocaleString('id-ID')}
                </span>
              </div>
            )}

            {(isNewUnit || isUsedBuy) && (
              <div>
                <Label className="text-xs">Status Pembayaran ke Vendor / Penjual</Label>
                <Select
                  value={formData.paymentStatus}
                  onValueChange={(v) => setFormData({ ...formData, paymentStatus: v as ProcurementPaymentStatus })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-lg mt-1 bg-background border-border/80"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNPAID">Belum Dibayar (Tagihan Kasir Showroom)</SelectItem>
                    <SelectItem value="DP_PAID">Sudah DP / Termin (Sisa via Kasir)</SelectItem>
                    <SelectItem value="PAID">Sudah Lunas Dibayar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {(isNewUnit || isUsedBuy) && formData.paymentStatus === 'DP_PAID' && (
              <div>
                <Label className="text-xs">Nominal DP yang Sudah Dibayar</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000000"
                  value={formData.dpAmount}
                  onChange={(e) => setFormData({ ...formData, dpAmount: Number(e.target.value) })}
                  className="h-9 text-xs font-mono rounded-lg mt-1 bg-background border-border/80"
                />
                <span className="text-[11px] text-amber-700 font-mono mt-1 block">
                  Sisa tagihan Kasir: Rp {Math.max(0, Number(formData.purchaseCost || 0) - Number(formData.dpAmount || 0)).toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>
        )}

        <p className="text-[11px] text-muted-foreground">
          Harga jual OTR Showroom akan ditentukan oleh Tim Management pada menu <strong>Persetujuan Masuk</strong> setelah hasil inspeksi fisik selesai.
        </p>
      </div>

      {/* Footer Submit Bar */}
      <div className="flex items-center justify-end gap-2 bg-card rounded-[14px] border border-border/80 p-4 shadow-xs">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAttemptCancel}
          className="rounded-lg h-9 text-xs"
        >
          Batal
        </Button>

        <Button
          type="submit"
          size="sm"
          disabled={mutation.isPending}
          className="rounded-lg h-9 text-xs gap-1.5 font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{mutation.isPending ? 'Menyimpan Pengadaan...' : `Simpan Pengadaan (${currentMeta.shortLabel})`}</span>
        </Button>
      </div>

      {/* Confirm Discard Draft Dialog */}
      <Dialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
        <DialogContent className="max-w-sm bg-white border border-border/80 rounded-[14px] p-5 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900">Batalkan Pengadaan Unit?</DialogTitle>
            <p className="text-xs text-muted-foreground pt-1">
              Anda sudah mengisi data pada form ini. Jika dibatalkan, seluruh data yang belum disimpan akan hilang.
            </p>
          </DialogHeader>
          <DialogFooter className="gap-2 pt-3">
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmDiscardOpen(false)} className="rounded-lg h-8 text-xs">
              Lanjut Mengisi
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => navigate('/dashboard/inventory/procurement')}
              className="rounded-lg h-8 text-xs bg-rose-600 hover:bg-rose-700 text-white"
            >
              Ya, Batalkan & Hapus Input
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
};

export default NewProcurementPage;
