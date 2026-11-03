import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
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
import { RefreshCw, CheckCircle2 } from 'lucide-react';

interface CreateTradeInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateTradeInModal: React.FC<CreateTradeInModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>();
  const [vehicleBrand, setVehicleBrand] = useState('Honda');
  const [vehicleModel, setVehicleModel] = useState('HR-V 1.5 E CVT');
  const [manufactureYear, setManufactureYear] = useState<number>(2021);
  const [odometerReading, setOdometerReading] = useState<number>(45000);
  const [licensePlate, setLicensePlate] = useState('B 1234 XYZ');
  const [overallCondition, setOverallCondition] = useState('Good');
  const [inspectionReport, setInspectionReport] = useState('');
  const [appraisedValue, setAppraisedValue] = useState<number>(240000000);

  // Ambil data Sales Order aktif
  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const salesOrders = soData?.data?.items || [];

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
      toast.success(
        res.message || 'Data telah tercatat berstatus APPRAISED menunggu persetujuan manager.',
        'Inspeksi Appraisal Dicatat',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Mencatat Appraisal',
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!salesOrderId || appraisedValue <= 0) {
      toast.error('Pilih Sales Order dan cantumkan nilai taksiran valid.', 'Formulir Belum Lengkap');
      return;
    }
    createMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[540px] p-0 overflow-hidden rounded-[28px] border-border bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-4 bg-muted/30 border-b border-border/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-[12px] bg-primary/10 flex items-center justify-center text-primary">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                Input Appraisal Tukar Tambah Baru
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Catat hasil inspeksi unit mobil lama pelanggan untuk pengajuan kredit tukar tambah.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.orderNumber')}</Label>
            <select
              value={salesOrderId || ''}
              onChange={(e) => setSalesOrderId(Number(e.target.value) || undefined)}
              className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-mono font-medium"
              required
            >
              <option value="">-- Pilih Sales Order Tujuan --</option>
              {salesOrders.map((so: any) => (
                <option key={so.id} value={so.id}>
                  {so.orderNumber} - {so.customer?.fullName} (Sisa: Rp{' '}
                  {Number(so.outstandingBalance).toLocaleString('id-ID')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Merek Kendaraan</Label>
              <Input
                value={vehicleBrand}
                onChange={(e) => setVehicleBrand(e.target.value)}
                className="rounded-[12px] text-xs h-10"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Model & Tipe</Label>
              <Input
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="rounded-[12px] text-xs h-10"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.year')}</Label>
              <Input
                type="number"
                value={manufactureYear}
                onChange={(e) => setManufactureYear(Number(e.target.value))}
                className="rounded-[12px] text-xs h-10 font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">KM Tempuh</Label>
              <Input
                type="number"
                value={odometerReading}
                onChange={(e) => setOdometerReading(Number(e.target.value))}
                className="rounded-[12px] text-xs h-10 font-mono"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.licensePlate')}</Label>
              <Input
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                className="rounded-[12px] text-xs h-10 font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Kondisi Fisik / Mesin</Label>
              <select
                value={overallCondition}
                onChange={(e) => setOverallCondition(e.target.value)}
                className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-semibold"
              >
                <option value="Excellent">Excellent (Sempurna)</option>
                <option value="Good">Good (Bagus / Terawat)</option>
                <option value="Fair">Fair (Perlu Rekondisi Ringan)</option>
                <option value="Poor">Poor (Kondisi Berat)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('tradeIn.appraisedValue')}</Label>
              <Input
                type="number"
                min={1000000}
                step={1000000}
                value={appraisedValue}
                onChange={(e) => setAppraisedValue(Number(e.target.value))}
                className="rounded-[12px] text-xs h-10 font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('tradeIn.notes')}</Label>
            <Textarea
              placeholder="e.g. Kondisi bodi mulus orisinil, mesin kering bebas rembes, ban tebal 85%..."
              value={inspectionReport}
              onChange={(e) => setInspectionReport(e.target.value)}
              className="rounded-[12px] text-xs min-h-[60px]"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-[12px] text-xs h-9"
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-[12px] text-xs h-9 font-bold gap-2"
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
