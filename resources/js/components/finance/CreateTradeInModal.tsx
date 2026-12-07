import React, { useState, useEffect, useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { tradeInApi, salesApi } from '../../services/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Car, Loader2, RefreshCw, Tag } from 'lucide-react';

interface CreateTradeInModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTradeIn?: any;
}

const INSPECTION_QUICK_TAGS = [
  'Bebas Banjir & Bebas Tabrak',
  'Mesin Kering Bebas Rembes',
  'Ketebalan Ban >80%',
  'Kelistrikan & AC Normal Dingin',
  'Bodi Mulus Cat Orisinil',
  'Dokumen BPKB & STNK Lengkap Asli',
  'Kunci Cadangan & Buku Servis Ada',
  'Perlu Rekondisi Ringan Bumper/Spet',
];

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getVehicleFullName = (v?: any) => {
  if (!v) return 'Unit Mobil';
  const brand = v.variant?.model?.brand?.name || v.brand || '';
  const model = v.variant?.model?.name || v.model || '';
  const variant = v.variant?.name || v.variant || '';
  return `${brand} ${model} ${variant}`.trim() || 'Unit Mobil';
};

export const CreateTradeInModal: React.FC<CreateTradeInModalProps> = ({
  isOpen,
  onClose,
  initialTradeIn,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>();
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [manufactureYear, setManufactureYear] = useState<string>(String(new Date().getFullYear()));
  const [odometerReading, setOdometerReading] = useState<string>('0');
  const [licensePlate, setLicensePlate] = useState('');
  const [overallCondition, setOverallCondition] = useState('');
  const [inspectionReport, setInspectionReport] = useState('');
  const [appraisedValue, setAppraisedValue] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialTradeIn) {
      const soId =
        initialTradeIn.salesOrderId ||
        initialTradeIn.sales_order_id ||
        initialTradeIn.salesOrder?.id ||
        initialTradeIn.sales_order?.id;
      setSalesOrderId(soId ? Number(soId) : undefined);
      setVehicleBrand(initialTradeIn.vehicleBrand || initialTradeIn.vehicle_brand || '');
      setVehicleModel(initialTradeIn.vehicleModel || initialTradeIn.vehicle_model || '');
      setManufactureYear(
        String(Number(initialTradeIn.manufactureYear || initialTradeIn.manufacture_year) || new Date().getFullYear())
      );
      setOdometerReading(
        String(Number(initialTradeIn.odometerReading ?? initialTradeIn.odometer_reading ?? 0))
      );
      setLicensePlate(initialTradeIn.licensePlate || initialTradeIn.license_plate || '');
      setOverallCondition(initialTradeIn.overallCondition || initialTradeIn.overall_condition || 'Good');
      setInspectionReport(initialTradeIn.inspectionReport || initialTradeIn.inspection_report || '');
      const val = Number(initialTradeIn.appraisedValue ?? initialTradeIn.appraised_value ?? 0);
      setAppraisedValue(val > 0 ? String(val) : '');
    } else {
      setSalesOrderId(undefined);
      setVehicleBrand('');
      setVehicleModel('');
      setManufactureYear(String(new Date().getFullYear()));
      setOdometerReading('0');
      setLicensePlate('');
      setOverallCondition('');
      setInspectionReport('');
      setAppraisedValue('');
    }
  }, [initialTradeIn, isOpen]);

  const {
    data: soData,
    isLoading: isSoLoading,
    isError: isSoError,
    refetch: refetchSo,
  } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const rawList = Array.isArray(soData?.data) ? soData.data : soData?.data?.items || [];
  const salesOrders = rawList.filter(
    (so: any) => so.status !== 'CANCELLED' && so.status !== 'REFUNDED' && so.status !== 'PAID'
  );

  const selectedSO = useMemo(() => {
    if (!salesOrderId) return undefined;
    return rawList.find((s: any) => s.id === salesOrderId);
  }, [rawList, salesOrderId]);

  const currentOutstanding = Number(
    selectedSO?.outstanding_balance ??
      selectedSO?.outstandingBalance ??
      selectedSO?.total_order_price ??
      selectedSO?.totalOrderPrice ??
      0
  );

  const parsedYear = Number(manufactureYear || 0);
  const parsedOdo = Number(odometerReading || 0);
  const parsedAppraised = appraisedValue.trim() === '' ? 0 : Number(appraisedValue);
  const projectedRemaining = Math.max(0, currentOutstanding - parsedAppraised);

  const isRequestOnlyMode = !overallCondition && appraisedValue.trim() === '';

  const isFormInvalid =
    !salesOrderId ||
    !vehicleBrand.trim() ||
    !vehicleModel.trim() ||
    !licensePlate.trim() ||
    parsedYear < 1980 ||
    parsedOdo < 0 ||
    parsedAppraised < 0 ||
    (!isRequestOnlyMode && !overallCondition);

  const createMutation = useMutation({
    mutationFn: () => {
      const basePayload = {
        salesOrderId: salesOrderId!,
        vehicleBrand: vehicleBrand.trim(),
        vehicleModel: vehicleModel.trim(),
        manufactureYear: parsedYear,
        odometerReading: parsedOdo,
        licensePlate: licensePlate.trim().toUpperCase(),
        inspectionReport: inspectionReport.trim() || undefined,
      };

      if (isRequestOnlyMode) {
        return tradeInApi.requestTradeIn(basePayload);
      }

      return tradeInApi.recordAppraisal({
        ...basePayload,
        overallCondition: overallCondition || 'Good',
        appraisedValue: parsedAppraised,
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['trade-in-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-cashier-master'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['financial-summary'] });
      toast.success(
        res.message || 'Data appraisal berhasil disimpan.',
        isRequestOnlyMode ? 'Permohonan Trade-In Dicatat' : 'Inspeksi Appraisal Dicatat'
      );
      onClose();
    },
    onError: (err: any) => {
      const errors = err.response?.data?.errors as Record<string, string[]> | undefined;
      const firstFieldError = errors ? Object.values(errors).flat()[0] : undefined;
      toast.error(
        firstFieldError || err.response?.data?.message || 'Terjadi kesalahan sistem saat menyimpan appraisal.',
        'Gagal Mencatat Appraisal'
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isFormInvalid) return;
    createMutation.mutate();
  };

  const handleToggleTag = (tag: string) => {
    if (inspectionReport.includes(tag)) {
      setInspectionReport(
        inspectionReport
          .replace(tag, '')
          .replace(/,\s*,/g, ',')
          .trim()
          .replace(/^,|,$/g, '')
      );
    } else {
      setInspectionReport((prev) => (prev ? `${prev.trim()}, ${tag}` : tag));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl overflow-hidden border border-border bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-flush-orange-600 shrink-0" strokeWidth={1.75} />
            <span>{initialTradeIn ? 'Input Hasil Cek Lapangan' : 'Input Appraisal Tukar Tambah Baru'}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Catat permohonan atau hasil inspeksi unit mobil lama pelanggan sebagai pengurang tagihan SPK.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Sales Order (SPK) Tujuan <span className="text-rose-600">*</span>
              </Label>

              {isSoError ? (
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700">
                  <span>Gagal memuat daftar SPK</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => refetchSo()} className="h-7 text-xs">
                    Coba Lagi
                  </Button>
                </div>
              ) : !isSoLoading && salesOrders.length === 0 && !initialTradeIn ? (
                <div className="p-2.5 rounded-lg border border-border bg-stone-50 text-xs text-muted-foreground">
                  Tidak ada SPK aktif tersedia
                </div>
              ) : (
                <Select
                  value={salesOrderId ? String(salesOrderId) : ''}
                  onValueChange={(val) => setSalesOrderId(val ? Number(val) : undefined)}
                  disabled={Boolean(initialTradeIn) || isSoLoading}
                >
                  <SelectTrigger className="w-full font-mono text-xs border-border bg-background rounded-lg">
                    <SelectValue placeholder={isSoLoading ? 'Memuat daftar SPK...' : '-- Pilih Surat Pesanan (SPK) --'} />
                  </SelectTrigger>
                  <SelectContent className="max-h-56 rounded-lg">
                    {salesOrders.map((so: any) => {
                      const orderNum = so.order_number || so.orderNumber || `#SO-${so.id}`;
                      const custName = so.customer?.full_name || so.customer?.fullName || 'Pelanggan';
                      const balance = Number(
                        so.outstanding_balance ?? so.outstandingBalance ?? so.total_order_price ?? so.totalOrderPrice ?? 0
                      );
                      const vName = getVehicleFullName(so.vehicle);
                      return (
                        <SelectItem key={so.id} value={String(so.id)} className="text-xs">
                          {orderNum} &bull; {custName} &bull; {vName} (Sisa: {formatRupiah(balance)})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              )}
            </div>

            {selectedSO && (
              <div className="p-3 bg-stone-50 rounded-xl border border-border text-xs space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-stone-500" strokeWidth={1.75} />
                    Unit Pembelian Baru:
                  </span>
                  <span className="font-semibold text-foreground">{getVehicleFullName(selectedSO.vehicle)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Sisa Tagihan Saat Ini:</span>
                  <span className="font-mono font-semibold tabular-nums text-flush-orange-700">
                    {formatRupiah(currentOutstanding)}
                  </span>
                </div>
                {parsedAppraised > 0 && (
                  <div className="flex justify-between items-center pt-1.5 border-t border-border">
                    <span className="text-muted-foreground font-medium">Estimasi Sisa Setelah Appraisal:</span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-700">
                      {formatRupiah(projectedRemaining)}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Merek Kendaraan Lama <span className="text-rose-600">*</span>
                </Label>
                <Input
                  placeholder="cth. Honda, Toyota, Mitsubishi"
                  value={vehicleBrand}
                  onChange={(e) => setVehicleBrand(e.target.value)}
                  className="rounded-lg text-xs h-9 border-border bg-background"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Model &amp; Varian <span className="text-rose-600">*</span>
                </Label>
                <Input
                  placeholder="cth. CR-V 1.5 Turbo, Avanza Veloz"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  className="rounded-lg text-xs h-9 border-border bg-background"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Tahun Pembuatan <span className="text-rose-600">*</span>
                </Label>
                <NumericInput
                  value={manufactureYear}
                  onValueChange={setManufactureYear}
                  placeholder="2021"
                  className="rounded-lg text-xs h-9 border-border bg-background"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Odometer (KM) <span className="text-rose-600">*</span>
                </Label>
                <NumericInput
                  value={odometerReading}
                  onValueChange={setOdometerReading}
                  placeholder="0"
                  className="rounded-lg text-xs h-9 border-border bg-background"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  No. Polisi <span className="text-rose-600">*</span>
                </Label>
                <Input
                  placeholder="B 1234 XYZ"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                  className="rounded-lg text-xs h-9 font-mono font-semibold border-border bg-background"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Kondisi Umum</Label>
                <Select value={overallCondition || 'NONE'} onValueChange={(val) => setOverallCondition(val === 'NONE' ? '' : val)}>
                  <SelectTrigger className="w-full h-9 text-xs border-border bg-background rounded-lg">
                    <SelectValue placeholder="Pilih Kondisi (Opsional u/ Antrean)" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg">
                    <SelectItem value="NONE" className="text-xs">Belum Diinspeksi (Antrean Cek)</SelectItem>
                    <SelectItem value="Excellent" className="text-xs">Excellent (Istimewa)</SelectItem>
                    <SelectItem value="Good" className="text-xs">Good (Terawat)</SelectItem>
                    <SelectItem value="Fair" className="text-xs">Fair (Perlu Rekondisi Ringan)</SelectItem>
                    <SelectItem value="Poor" className="text-xs">Poor (Kondisi Berat)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">Nilai Taksiran (Rp)</Label>
                  <span className="text-[11px] font-mono font-semibold tabular-nums text-emerald-700">
                    {formatRupiah(parsedAppraised)}
                  </span>
                </div>
                <NumericInput
                  value={appraisedValue}
                  onValueChange={setAppraisedValue}
                  placeholder="Kosongkan jika belum ditaksir"
                  className="rounded-lg text-xs h-9 font-semibold border-border bg-background"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-stone-500" strokeWidth={1.75} />
                <span>Tag Cepat Hasil Cek Lapangan</span>
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {INSPECTION_QUICK_TAGS.map((tag) => {
                  const isSelected = inspectionReport.includes(tag);
                  return (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => handleToggleTag(tag)}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition-colors text-left ${
                        isSelected
                          ? 'bg-flush-orange-600 text-white border-flush-orange-600 font-medium'
                          : 'bg-stone-50 text-stone-600 border-border hover:bg-stone-100'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Laporan Inspeksi Teknis</Label>
              <Textarea
                placeholder="cth. Kondisi bodi orisinil, mesin kering tanpa rembes, ban tebal 85%, dokumen BPKB/STNK lengkap..."
                value={inspectionReport}
                onChange={(e) => setInspectionReport(e.target.value)}
                className="rounded-lg text-xs min-h-[72px] border-border bg-background font-mono"
              />
            </div>
          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-lg">
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || isFormInvalid}
              className="rounded-lg font-semibold"
            >
              {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" strokeWidth={1.75} />}
              <span>{createMutation.isPending ? 'Menyimpan...' : 'Simpan Appraisal'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
