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
import { Textarea } from '../ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { RefreshCw, CheckCircle2, Tag, Car } from 'lucide-react';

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
  const [manufactureYear, setManufactureYear] = useState<number>(new Date().getFullYear());
  const [odometerReading, setOdometerReading] = useState<number>(0);
  const [licensePlate, setLicensePlate] = useState('');
  const [overallCondition, setOverallCondition] = useState('Good');
  const [inspectionReport, setInspectionReport] = useState('');
  const [appraisedValue, setAppraisedValue] = useState<number>(0);

  useEffect(() => {
    if (initialTradeIn) {
      const soId =
        initialTradeIn.salesOrderId ||
        initialTradeIn.sales_order_id ||
        initialTradeIn.salesOrder?.id ||
        initialTradeIn.sales_order?.id;
      setSalesOrderId(soId ? Number(soId) : undefined);
      setVehicleBrand(initialTradeIn.vehicleBrand || initialTradeIn.vehicle_brand || '');
      setVehicleModel(initialTradeIn.vehicleModel || initialTradeIn.vehicle_model || '');
      setManufactureYear(Number(initialTradeIn.manufactureYear || initialTradeIn.manufacture_year) || new Date().getFullYear());
      setOdometerReading(Number(initialTradeIn.odometerReading || initialTradeIn.odometer_reading) || 0);
      setLicensePlate(initialTradeIn.licensePlate || initialTradeIn.license_plate || '');
      setOverallCondition(initialTradeIn.overallCondition || initialTradeIn.overall_condition || 'Good');
      setInspectionReport(initialTradeIn.inspectionReport || initialTradeIn.inspection_report || '');
      setAppraisedValue(Number(initialTradeIn.appraisedValue || initialTradeIn.appraised_value) || 0);
    } else {
      setSalesOrderId(undefined);
      setVehicleBrand('');
      setVehicleModel('');
      setManufactureYear(new Date().getFullYear());
      setOdometerReading(0);
      setLicensePlate('');
      setOverallCondition('Good');
      setInspectionReport('');
      setAppraisedValue(0);
    }
  }, [initialTradeIn, isOpen]);

  // Ambil data Sales Order aktif
  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const rawList = Array.isArray(soData?.data) ? soData.data : (soData?.data?.items || []);
  const salesOrders = rawList.filter(
    (so: any) => so.status !== 'CANCELLED' && so.status !== 'REFUNDED'
  );

  const selectedSO = useMemo(() => {
    if (!salesOrderId) return undefined;
    return salesOrders.find((s: any) => s.id === salesOrderId);
  }, [salesOrders, salesOrderId]);

  const currentOutstanding = Number(
    selectedSO?.outstanding_balance ??
    selectedSO?.outstandingBalance ??
    selectedSO?.total_order_price ??
    selectedSO?.totalOrderPrice ??
    0
  );

  const projectedRemaining = Math.max(0, currentOutstanding - Number(appraisedValue || 0));

  const createMutation = useMutation({
    mutationFn: () =>
      tradeInApi.recordAppraisal({
        salesOrderId: salesOrderId!,
        vehicleBrand,
        vehicleModel,
        manufactureYear,
        odometerReading,
        licensePlate,
        overallCondition,
        inspectionReport: inspectionReport || undefined,
        appraisedValue,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['trade-in-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });
      toast.success(
        res.message || 'Data telah tercatat berstatus APPRAISED menunggu persetujuan manager.',
        'Inspeksi Appraisal Dicatat'
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem saat menyimpan appraisal.',
        'Gagal Mencatat Appraisal'
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!salesOrderId || appraisedValue <= 0) {
      toast.error('Pilih Sales Order dan cantumkan nilai taksiran valid lebih dari 0.', 'Formulir Belum Lengkap');
      return;
    }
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

  const formatRupiah = (val?: number | string | null) =>
    `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

  const getVehicleFullName = (v?: any) => {
    if (!v) return 'Unit Mobil';
    const brand = v.variant?.model?.brand?.name || v.brand || '';
    const model = v.variant?.model?.name || v.model || '';
    const variant = v.variant?.name || v.variant || '';
    return `${brand} ${model} ${variant}`.trim() || 'Unit Mobil';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-muted/30 border-b border-border/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0">
              <RefreshCw className="h-4.5 w-4.5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold tracking-tight text-foreground font-heading">
                {initialTradeIn ? 'Input Hasil Inspeksi Appraisal' : 'Input Appraisal Tukar Tambah Baru'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Catat hasil inspeksi unit mobil lama pelanggan untuk pengajuan kredit pemotong SPK.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Target SPK */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">
              Surat Pesanan Kendaraan (SPK) Tujuan <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={salesOrderId ? String(salesOrderId) : ''}
              onValueChange={(val) => setSalesOrderId(val ? Number(val) : undefined)}
              disabled={!!initialTradeIn}
            >
              <SelectTrigger className="w-full h-10 rounded-lg text-xs font-mono border-zinc-200 bg-white">
                <SelectValue placeholder="-- Pilih Surat Pesanan (SPK) --" />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                {salesOrders.map((so: any) => {
                  const orderNum = so.order_number || so.orderNumber || `#SO-${so.id}`;
                  const custName = so.customer?.full_name || so.customer?.fullName || 'Pelanggan';
                  const balance = Number(
                    so.outstanding_balance ??
                    so.outstandingBalance ??
                    so.total_order_price ??
                    so.totalOrderPrice ??
                    0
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
          </div>

          {/* Rangkuman SPK Terpilih */}
          {selectedSO && (
            <div className="p-3 bg-zinc-50 rounded-xl border border-zinc-200/80 text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-zinc-400" />
                  Unit Pembelian Baru:
                </span>
                <span className="font-semibold text-zinc-900">{getVehicleFullName(selectedSO.vehicle)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Sisa Tagihan Saat Ini:</span>
                <span className="font-mono font-bold text-amber-700">{formatRupiah(currentOutstanding)}</span>
              </div>
              {Number(appraisedValue || 0) > 0 && (
                <div className="flex justify-between items-center pt-1 border-t border-zinc-200">
                  <span className="text-zinc-500 font-medium">Estimasi Sisa Setelah Appraisal:</span>
                  <span className="font-mono font-bold text-emerald-700">{formatRupiah(projectedRemaining)}</span>
                </div>
              )}
            </div>
          )}

          {/* Merek & Model */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Merek Kendaraan Lama <span className="text-rose-500">*</span>
              </Label>
              <Input
                placeholder="e.g. Honda, Toyota, Mitsubishi"
                value={vehicleBrand}
                onChange={(e) => setVehicleBrand(e.target.value)}
                className="rounded-lg text-xs h-10 border-zinc-200 bg-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Model & Varian <span className="text-rose-500">*</span>
              </Label>
              <Input
                placeholder="e.g. HR-V 1.5 E CVT, Avanza Veloz"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="rounded-lg text-xs h-10 border-zinc-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Tahun, KM, Plat */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Tahun Pembuatan <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                min={1995}
                max={new Date().getFullYear() + 1}
                value={manufactureYear || ''}
                onChange={(e) => setManufactureYear(Number(e.target.value))}
                className="rounded-lg text-xs h-10 font-mono border-zinc-200 bg-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Kilometer (Odo) <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                min={0}
                value={odometerReading || ''}
                onChange={(e) => setOdometerReading(Number(e.target.value))}
                placeholder="0"
                className="rounded-lg text-xs h-10 font-mono border-zinc-200 bg-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Nomor Polisi (Plat) <span className="text-rose-500">*</span>
              </Label>
              <Input
                placeholder="B 1234 XYZ"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                className="rounded-lg text-xs h-10 font-mono font-bold border-zinc-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Kondisi Fisik & Nilai Taksiran */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Kondisi Fisik / Mesin <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={overallCondition}
                onValueChange={(val) => setOverallCondition(val)}
              >
                <SelectTrigger className="w-full h-10 rounded-lg text-xs border-zinc-200 bg-white">
                  <SelectValue placeholder="Pilih Kondisi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Excellent" className="text-xs">Excellent (Sempurna / Istimewa)</SelectItem>
                  <SelectItem value="Good" className="text-xs">Good (Bagus / Terawat)</SelectItem>
                  <SelectItem value="Fair" className="text-xs">Fair (Perlu Rekondisi Ringan)</SelectItem>
                  <SelectItem value="Poor" className="text-xs">Poor (Kondisi Berat)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-zinc-700">
                  Nilai Taksiran (Appraisal) <span className="text-rose-500">*</span>
                </Label>
                <span className="text-[11px] font-mono font-bold text-emerald-700">
                  {formatRupiah(appraisedValue)}
                </span>
              </div>
              <Input
                type="number"
                min={1000000}
                step={1000000}
                value={appraisedValue || ''}
                onChange={(e) => setAppraisedValue(Number(e.target.value))}
                placeholder="Rp 0"
                className="rounded-lg text-xs h-10 font-mono font-bold border-zinc-200 bg-white"
                required
              />
            </div>
          </div>

          {/* Quick Tags 150-Point Inspection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-zinc-500" />
              <span>Tag Cepat Hasil Cek Fisik Lapangan</span>
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {INSPECTION_QUICK_TAGS.map((tag) => {
                const isSelected = inspectionReport.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => handleToggleTag(tag)}
                    className={`text-[11px] px-2.5 py-1 rounded-md border transition-all text-left ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900 font-medium'
                        : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Laporan Teknis */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Catatan Kondisi / Laporan Lengkap</Label>
            <Textarea
              placeholder="e.g. Kondisi bodi orisinil bebas benturan apron, mesin kering tanpa rembes oli, ban tebal 85%, dokumen BPKB/STNK lengkap asli..."
              value={inspectionReport}
              onChange={(e) => setInspectionReport(e.target.value)}
              className="rounded-lg text-xs min-h-[72px] border-zinc-200 bg-white font-mono"
            />
          </div>

          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border/80 shrink-0 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-lg text-xs h-9 border-border"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !salesOrderId}
              className="rounded-lg text-xs h-9 font-semibold gap-1.5 bg-zinc-900 text-white hover:bg-zinc-800 shadow-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{createMutation.isPending ? 'Menyimpan...' : 'Simpan Data Appraisal'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
