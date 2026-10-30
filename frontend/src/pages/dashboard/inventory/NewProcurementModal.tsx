import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { procurementApi } from '../../../services/api';
import { VehicleVariant, ProcurementType, VehicleConditionType, BpkbLegalStatus, StnkStatus } from '../../../types/vehicle';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../../components/ui/dialog';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Badge } from '../../../components/ui/badge';
import { Checkbox } from '../../../components/ui/checkbox';
import { Truck, ShieldCheck, Car, FileText } from 'lucide-react';

interface NewProcurementModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variants: VehicleVariant[];
}

export const NewProcurementModal: React.FC<NewProcurementModalProps> = ({
  open,
  onOpenChange,
  variants,
}) => {
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    procurementType: 'BRAND_NEW_FACTORY' as ProcurementType,
    conditionType: 'BRAND_NEW' as VehicleConditionType,
    vendorName: '',
    vendorContactPhone: '',
    towingExpeditionName: '',
    towingPlateNumber: '',
    towingDriverName: '',
    towingDriverPhone: '',
    scheduledArrivalDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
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
    taxExpiryDate: '',
    plateExpiryYear: 2031,
    hasFakturOriginal: true,
    hasFormA: false,
    hasSpareKey: true,
    hasServiceBook: true,
  });

  const mutation = useMutation({
    mutationFn: () => procurementApi.createProcurement({
      ...formData,
      variantId: Number(formData.variantId),
      manufactureYear: Number(formData.manufactureYear),
      purchaseCost: Number(formData.purchaseCost),
      estimatedRepairCost: Number(formData.estimatedRepairCost),
      targetSellingPrice: Number(formData.targetSellingPrice),
      expectedOdometer: Number(formData.expectedOdometer),
      plateExpiryYear: formData.plateExpiryYear ? Number(formData.plateExpiryYear) : undefined,
      scheduledArrivalDate: formData.scheduledArrivalDate ? new Date(formData.scheduledArrivalDate).toISOString() : undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['procurements-list'] });
      queryClient.invalidateQueries({ queryKey: ['admin-vehicles'] });
      onOpenChange(false);
      alert('Manifes pengadaan berhasil didaftarkan ke antrean staging!');
    },
    onError: (err: any) => {
      alert(err.response?.data?.message || 'Gagal mendaftarkan pengadaan unit.');
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-[#FAFAFA] dark:bg-[#141517] border-zinc-200 dark:border-zinc-800 rounded-[24px] p-6 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-[10px] uppercase border-zinc-300 dark:border-zinc-700">
              Two-Man Rule: Tahap 1 Pendaftaran Kantor
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <Truck className="h-5 w-5 text-zinc-700 dark:text-zinc-300" />
            Manifes Pengadaan Unit Masuk (Inbound Staging)
          </DialogTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Daftarkan manifes mobil masuk dari pabrikan, pembelian langsung konsumen, lelang, atau tukar tambah ke area staging sebelum inspeksi fisik.
          </p>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-6 pt-2"
        >
          {/* Section 1: Sumber & Logistik Towing */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[16px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              <Truck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              1. Asal Usul Pengadaan & Armada Towing
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Tipe Sumber</Label>
                <Select
                  value={formData.procurementType}
                  onValueChange={(val) => setFormData({ ...formData, procurementType: val as ProcurementType })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900">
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
                <Label className="text-xs">Kondisi Unit</Label>
                <Select
                  value={formData.conditionType}
                  onValueChange={(val) => setFormData({ ...formData, conditionType: val as VehicleConditionType })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRAND_NEW">Mobil Baru (Brand New)</SelectItem>
                    <SelectItem value="USED_CERTIFIED">Bekas Bersertifikat (Certified)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Estimasi Tiba di Bay</Label>
                <Input
                  type="datetime-local"
                  value={formData.scheduledArrivalDate}
                  onChange={(e) => setFormData({ ...formData, scheduledArrivalDate: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nama Vendor / Pemilik Lama</Label>
                <Input
                  placeholder="Contoh: PT Toyota Astra Motor / Bpk. Hendra"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>
              <div>
                <Label className="text-xs">Kontak Telepon Vendor / Penjual</Label>
                <Input
                  placeholder="081234567890"
                  value={formData.vendorContactPhone}
                  onChange={(e) => setFormData({ ...formData, vendorContactPhone: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Nama Ekspedisi Derek / Driver</Label>
                <Input
                  placeholder="PT Satria Derek / Agus"
                  value={formData.towingDriverName}
                  onChange={(e) => setFormData({ ...formData, towingDriverName: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
              <div>
                <Label className="text-xs">Nomor Plat Truk Towing</Label>
                <Input
                  placeholder="B 9876 TKL"
                  value={formData.towingPlateNumber}
                  onChange={(e) => setFormData({ ...formData, towingPlateNumber: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Spesifikasi & Identitas Fisik */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[16px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              <Car className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              2. Spesifikasi Unit & Identitas Rangka
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <Label className="text-xs">Master Model & Varian Kendaraan</Label>
                <Select
                  value={String(formData.variantId)}
                  onValueChange={(val) => setFormData({ ...formData, variantId: Number(val) })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {variants.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {v.model?.brand?.name} {v.model?.name} - {v.name} ({v.transmission}, {v.fuelType})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-mono">Nomor Rangka (VIN)</Label>
                <Input
                  placeholder="MHFK1234567890..."
                  value={formData.vin}
                  onChange={(e) => setFormData({ ...formData, vin: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-mono">Nomor Mesin</Label>
                <Input
                  placeholder="2NR-FE-987654..."
                  value={formData.engineNumber}
                  onChange={(e) => setFormData({ ...formData, engineNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Warna Eksterior</Label>
                <Input
                  placeholder="Contoh: Attitude Black Mica"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Tahun Pembuatan (Perakitan)</Label>
                <Input
                  type="number"
                  min="2000"
                  max="2030"
                  value={formData.manufactureYear}
                  onChange={(e) => setFormData({ ...formData, manufactureYear: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Plat Nomor (Jika ada)</Label>
                <Input
                  placeholder="B 1234 AUT"
                  value={formData.plateNumber}
                  onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase() })}
                  className="h-9 text-xs font-mono uppercase rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>

              <div>
                <Label className="text-xs">Odometer Masuk (KM)</Label>
                <Input
                  type="number"
                  min="0"
                  value={formData.expectedOdometer}
                  onChange={(e) => setFormData({ ...formData, expectedOdometer: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Legalitas Dokumen & Pajak Indonesia */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[16px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              <FileText className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              3. Kelengkapan Berkas & Legalitas Pajak
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Status Fisik BPKB</Label>
                <Select
                  value={formData.bpkbStatus}
                  onValueChange={(val) => setFormData({ ...formData, bpkbStatus: val as BpkbLegalStatus })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN_HAND">On-Hand di Kasir</SelectItem>
                    <SelectItem value="LEASING_COLLATERAL">Agunan Leasing (Perlu Pelunasan)</SelectItem>
                    <SelectItem value="IN_PROCESS">Proses Balik Nama / Samsat</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Status Pajak STNK</Label>
                <Select
                  value={formData.stnkStatus}
                  onValueChange={(val) => setFormData({ ...formData, stnkStatus: val as StnkStatus })}
                >
                  <SelectTrigger className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Aktif Hidup</SelectItem>
                    <SelectItem value="EXPIRED">Mati Pajak</SelectItem>
                    <SelectItem value="BLOCKED">Terblokir Samsat</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs">Tahun Plat 5-Tahunan</Label>
                <Input
                  type="number"
                  placeholder="2031"
                  value={formData.plateExpiryYear}
                  onChange={(e) => setFormData({ ...formData, plateExpiryYear: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={formData.hasFakturOriginal}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasFakturOriginal: Boolean(checked) })}
                />
                Faktur Asli Ada
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={formData.hasSpareKey}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasSpareKey: Boolean(checked) })}
                />
                Kunci Cadangan
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={formData.hasServiceBook}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasServiceBook: Boolean(checked) })}
                />
                Buku Servis
              </label>

              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <Checkbox
                  checked={formData.hasFormA}
                  onCheckedChange={(checked) => setFormData({ ...formData, hasFormA: Boolean(checked) })}
                />
                Form A (CBU)
              </label>
            </div>
          </div>

          {/* Section 4: Finansial & Target OTR */}
          <div className="bg-white dark:bg-[#18181B] p-4 rounded-[16px] border border-zinc-200/80 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              <ShieldCheck className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              4. Finansial HPP & Target Penawaran OTR
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Harga Tebus / Beli Bersih (IDR)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000000"
                  value={formData.purchaseCost}
                  onChange={(e) => setFormData({ ...formData, purchaseCost: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900 font-mono"
                  required
                />
              </div>

              <div>
                <Label className="text-xs">Estimasi Poles / Rekondisi (IDR)</Label>
                <Input
                  type="number"
                  min="0"
                  step="500000"
                  value={formData.estimatedRepairCost}
                  onChange={(e) => setFormData({ ...formData, estimatedRepairCost: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs">Target Penawaran OTR Showroom (IDR)</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000000"
                  value={formData.targetSellingPrice}
                  onChange={(e) => setFormData({ ...formData, targetSellingPrice: Number(e.target.value) })}
                  className="h-9 text-xs rounded-[10px] mt-1 bg-zinc-50 dark:bg-zinc-900 font-mono font-semibold"
                  required
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-[12px] h-9 text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-[12px] h-9 text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800"
            >
              {mutation.isPending ? 'Mendaftarkan...' : 'Daftarkan ke Staging'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
