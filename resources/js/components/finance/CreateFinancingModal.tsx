import React, { useState, useMemo } from 'react';
import { useToast } from '../../context/ToastContext';
import { financingApi, salesApi } from '../../services/api';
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
import { Building2, CheckCircle2, Car } from 'lucide-react';

interface CreateFinancingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateFinancingModal: React.FC<CreateFinancingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>();
  const [leasingProviderName, setLeasingProviderName] = useState('BCA Finance');
  const [downPayment, setDownPayment] = useState<number>(0);
  const [financedAmount, setFinancedAmount] = useState<number>(0);
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [annualInterestRate, setAnnualInterestRate] = useState<number>(4.5);
  const [approvalNotes, setApprovalNotes] = useState('');

  // Ambil data Sales Order aktif
  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const salesOrders = Array.isArray(soData?.data)
    ? soData.data
    : (soData?.data?.items || []);

  const selectedSO = useMemo(() => {
    if (!salesOrderId) return undefined;
    return salesOrders.find((s: any) => s.id === salesOrderId);
  }, [salesOrders, salesOrderId]);

  const selectedSOPrice = Number(selectedSO?.total_order_price ?? selectedSO?.totalOrderPrice ?? 0);

  // Perhitungan cicilan
  const totalInterest = Math.round(
    financedAmount * (annualInterestRate / 100) * (tenorMonths / 12),
  );
  const estimatedMonthlyCost = tenorMonths > 0 ? Math.round((financedAmount + totalInterest) / tenorMonths) : 0;

  const createMutation = useMutation({
    mutationFn: () =>
      financingApi.createApplication({
        salesOrderId: salesOrderId!,
        leasingProviderName,
        downPayment,
        financedAmount,
        tenorMonths,
        annualInterestRate,
        estimatedMonthlyCost,
        approvalNotes: approvalNotes || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['financing-applications'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });
      toast.success(
        res.message || 'Data telah tercatat dan menunggu verifikasi mitra leasing.',
        'Aplikasi Berhasil Diajukan'
      );
      handleClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Mengajukan Pembiayaan'
      );
    },
  });

  const handleClose = () => {
    setSalesOrderId(undefined);
    setDownPayment(0);
    setFinancedAmount(0);
    setApprovalNotes('');
    onClose();
  };

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!salesOrderId || financedAmount <= 0) {
      toast.error('Pilih Surat Pesanan (SPK) dan pastikan nilai pembiayaan lebih dari 0.', 'Formulir Belum Lengkap');
      return;
    }
    createMutation.mutate();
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
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden rounded-[14px] border border-border/80 bg-card shadow-xl flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-muted/30 border-b border-border/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
              <Building2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold tracking-tight text-foreground font-heading">
                Ajukan Pembiayaan Leasing
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Kirim pengajuan kredit SPK pembelian mobil ke mitra lembaga leasing dealer.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* 1. Pilih SPK */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">
              Surat Pesanan Kendaraan (SPK) <span className="text-rose-500">*</span>
            </Label>
            <Select
              value={salesOrderId ? String(salesOrderId) : ''}
              onValueChange={(val) => {
                const soId = Number(val);
                setSalesOrderId(soId || undefined);
                const selected = salesOrders.find((s: any) => s.id === soId);
                if (selected) {
                  const price = Number(selected.total_order_price ?? selected.totalOrderPrice ?? 0);
                  const dp = Math.round(price * 0.2);
                  setDownPayment(dp);
                  setFinancedAmount(Math.max(0, price - dp));
                }
              }}
            >
              <SelectTrigger className="w-full h-10 rounded-lg text-xs font-mono border-zinc-200 bg-white">
                <SelectValue placeholder="-- Pilih Surat Pesanan (SPK) --" />
              </SelectTrigger>
              <SelectContent className="max-h-56">
                {salesOrders.map((so: any) => {
                  const orderNum = so.order_number || so.orderNumber || `#SO-${so.id}`;
                  const custName = so.customer?.full_name || so.customer?.fullName || 'Pelanggan';
                  const price = Number(so.total_order_price ?? so.totalOrderPrice ?? 0);
                  const vName = getVehicleFullName(so.vehicle);
                  return (
                    <SelectItem key={so.id} value={String(so.id)} className="text-xs">
                      {orderNum} &bull; {custName} &bull; {vName} (Total: {formatRupiah(price)})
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
                  Unit Kendaraan:
                </span>
                <span className="font-semibold text-zinc-900">{getVehicleFullName(selectedSO.vehicle)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Harga Total OTR:</span>
                <span className="font-mono font-bold text-zinc-900">{formatRupiah(selectedSOPrice)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500">Nama Pelanggan:</span>
                <span className="text-zinc-800">{selectedSO.customer?.full_name || selectedSO.customer?.fullName}</span>
              </div>
            </div>
          )}

          {/* 2. Lembaga Leasing & Tenor */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Mitra Lembaga Leasing <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={leasingProviderName}
                onValueChange={(val) => setLeasingProviderName(val)}
              >
                <SelectTrigger className="w-full h-10 rounded-lg text-xs border-zinc-200 bg-white">
                  <SelectValue placeholder="Pilih Lembaga Leasing" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BCA Finance" className="text-xs">BCA Finance</SelectItem>
                  <SelectItem value="Mandiri Tunas Finance" className="text-xs">Mandiri Tunas Finance (MTF)</SelectItem>
                  <SelectItem value="Maybank Finance" className="text-xs">Maybank Finance</SelectItem>
                  <SelectItem value="CIMB Niaga Auto Finance" className="text-xs">CIMB Niaga Auto Finance</SelectItem>
                  <SelectItem value="Adira Finance" className="text-xs">Adira Finance</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Jangka Waktu (Tenor) <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={String(tenorMonths)}
                onValueChange={(val) => setTenorMonths(Number(val))}
              >
                <SelectTrigger className="w-full h-10 rounded-lg text-xs border-zinc-200 bg-white">
                  <SelectValue placeholder="Pilih Tenor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="12" className="text-xs">12 Bulan (1 Tahun)</SelectItem>
                  <SelectItem value="24" className="text-xs">24 Bulan (2 Tahun)</SelectItem>
                  <SelectItem value="36" className="text-xs">36 Bulan (3 Tahun)</SelectItem>
                  <SelectItem value="48" className="text-xs">48 Bulan (4 Tahun)</SelectItem>
                  <SelectItem value="60" className="text-xs">60 Bulan (5 Tahun)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 3. Uang Muka (DP) & Pokok Pembiayaan */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <Label className="text-xs font-semibold text-zinc-700">
                  Uang Muka (DP) <span className="text-rose-500">*</span>
                </Label>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {selectedSOPrice > 0 ? `${Math.round((downPayment / selectedSOPrice) * 100)}%` : ''}
                </span>
              </div>
              <Input
                type="number"
                min={0}
                step={1000000}
                value={downPayment || ''}
                onChange={(e) => {
                  const newDp = Number(e.target.value);
                  setDownPayment(newDp);
                  if (selectedSOPrice > 0) {
                    setFinancedAmount(Math.max(0, selectedSOPrice - newDp));
                  }
                }}
                placeholder="Rp 0"
                className="rounded-lg text-xs h-10 font-mono font-bold border-zinc-200 bg-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Pokok Pembiayaan <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                min={1000000}
                step={1000000}
                value={financedAmount || ''}
                onChange={(e) => setFinancedAmount(Number(e.target.value))}
                placeholder="Rp 0"
                className="rounded-lg text-xs h-10 font-mono font-bold border-zinc-200 bg-white"
                required
              />
            </div>
          </div>

          {/* 4. Suku Bunga & Estimasi Cicilan */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Suku Bunga Tahunan (% / Tahun) <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="number"
                step={0.1}
                min={1}
                max={25}
                value={annualInterestRate}
                onChange={(e) => setAnnualInterestRate(Number(e.target.value))}
                className="rounded-lg text-xs h-10 font-mono border-zinc-200 bg-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-zinc-700">
                Estimasi Angsuran per Bulan
              </Label>
              <div className="h-10 px-3 rounded-lg bg-emerald-50/60 border border-emerald-200/80 flex items-center font-mono font-bold text-emerald-800 text-xs">
                {formatRupiah(estimatedMonthlyCost)} / bln
              </div>
            </div>
          </div>

          {/* 5. Catatan Dokumen */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-zinc-700">Catatan Analisis Kredit</Label>
            <Textarea
              placeholder="e.g. Syarat dokumen lengkap: KTP, KK, Rekening Koran 3 Bulan terakhir, slip gaji..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              className="rounded-lg text-xs min-h-[64px] border-zinc-200 bg-white"
            />
          </div>

          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border/80 shrink-0 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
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
              <span>{createMutation.isPending ? 'Mengajukan...' : 'Ajukan Aplikasi'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
