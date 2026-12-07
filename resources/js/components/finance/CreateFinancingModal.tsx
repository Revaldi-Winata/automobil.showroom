import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Car, Loader2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { financingApi, LeasingProvider, salesApi } from '../../services/api';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Label } from '../ui/label';
import { NumericInput } from '../ui/numeric-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Textarea } from '../ui/textarea';

interface CreateFinancingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formatRupiah = (val?: number | string | null) =>
  `Rp ${(Number(val) || 0).toLocaleString('id-ID')}`;

const getVehicleFullName = (v?: any) => {
  if (!v) return 'Unit Mobil';
  const brand = v.variant?.model?.brand?.name || v.brand || '';
  const model = v.variant?.model?.name || v.model || '';
  const variant = v.variant?.name || v.variant || '';
  return `${brand} ${model} ${variant}`.trim() || 'Unit Mobil';
};

export const CreateFinancingModal: React.FC<CreateFinancingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>();
  const [leasingProviderId, setLeasingProviderId] = useState<number | undefined>();
  const [downPaymentStr, setDownPaymentStr] = useState<string>('0');
  const [financedAmountStr, setFinancedAmountStr] = useState<string>('0');
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [interestRateStr, setInterestRateStr] = useState<string>('4.5');
  const [rateTouched, setRateTouched] = useState<boolean>(false);
  const [approvalNotes, setApprovalNotes] = useState<string>('');

  const {
    data: soData,
    isLoading: isSoLoading,
    isError: isSoError,
    refetch: refetchSo,
  } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 100 }),
    enabled: isOpen,
  });

  const {
    data: providersData,
    isLoading: isProvidersLoading,
    isError: isProvidersError,
    refetch: refetchProviders,
  } = useQuery({
    queryKey: ['leasing-providers', 'active'],
    queryFn: () => financingApi.getProviders({ activeOnly: true }),
    enabled: isOpen,
  });

  const salesOrders = useMemo(() => {
    const raw = Array.isArray(soData?.data) ? soData.data : soData?.data?.items || [];
    return raw.filter(
      (s: any) => s.status !== 'CANCELLED' && !s.financing && !s.financingApplication
    );
  }, [soData]);

  const providers: LeasingProvider[] = providersData?.data?.items || [];

  const selectedSO = useMemo(() => {
    if (!salesOrderId) return undefined;
    return salesOrders.find((s: any) => s.id === salesOrderId);
  }, [salesOrders, salesOrderId]);

  const selectedProvider = useMemo(() => {
    if (!leasingProviderId) return undefined;
    return providers.find((p) => p.id === leasingProviderId);
  }, [providers, leasingProviderId]);

  const selectedSOPrice = Number(selectedSO?.total_order_price ?? selectedSO?.totalOrderPrice ?? 0);
  const downPayment = Number(downPaymentStr) || 0;
  const financedAmount = Number(financedAmountStr) || 0;
  const annualInterestRate = Number(interestRateStr) || 0;

  const totalInterest = Math.round(
    financedAmount * (annualInterestRate / 100) * (tenorMonths / 12)
  );
  const estimatedMonthlyCost =
    tenorMonths > 0 ? Math.round((financedAmount + totalInterest) / tenorMonths) : 0;

  const handleClose = () => {
    setSalesOrderId(undefined);
    setLeasingProviderId(undefined);
    setDownPaymentStr('0');
    setFinancedAmountStr('0');
    setTenorMonths(36);
    setInterestRateStr('4.5');
    setRateTouched(false);
    setApprovalNotes('');
    onClose();
  };

  const createMutation = useMutation({
    mutationFn: () =>
      financingApi.createApplication({
        salesOrderId: salesOrderId!,
        leasingProviderId: leasingProviderId!,
        leasingProviderName: selectedProvider?.name,
        downPayment,
        financedAmount,
        tenorMonths,
        annualInterestRate,
        estimatedMonthlyCost,
        approvalNotes: approvalNotes.trim() || undefined,
      }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['financing-applications'] });
      queryClient.invalidateQueries({ queryKey: ['cashier-daily-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['sales-orders-dropdown'] });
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

  const isFormValid =
    Boolean(salesOrderId) &&
    Boolean(leasingProviderId) &&
    financedAmount >= 1 &&
    downPayment >= 0 &&
    annualInterestRate >= 0;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid || createMutation.isPending) return;
    createMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-lg overflow-hidden border bg-card flex flex-col max-h-[85vh]">
        <DialogHeader className="p-5 pb-4 bg-stone-50 border-b border-border shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
            <Building2 className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
            <span>Ajukan Pembiayaan Leasing</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kirim pengajuan kredit SPK pembelian mobil ke mitra lembaga leasing dealer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Surat Pesanan Kendaraan (SPK) <span className="text-rose-600">*</span>
              </Label>
              <Select
                disabled={isSoLoading}
                value={salesOrderId ? String(salesOrderId) : ''}
                onValueChange={(val) => {
                  const soId = Number(val);
                  setSalesOrderId(soId || undefined);
                  const selected = salesOrders.find((s: any) => s.id === soId);
                  if (selected) {
                    const price = Number(
                      selected.total_order_price ?? selected.totalOrderPrice ?? 0
                    );
                    const dp = Math.round(price * 0.2);
                    setDownPaymentStr(String(dp));
                    setFinancedAmountStr(String(Math.max(0, price - dp)));
                  }
                }}
              >
                <SelectTrigger className="w-full font-mono">
                  <SelectValue
                    placeholder={isSoLoading ? 'Memuat data...' : '-- Pilih Surat Pesanan (SPK) --'}
                  />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {salesOrders.map((so: any) => {
                    const orderNum = so.order_number || so.orderNumber || `#SO-${so.id}`;
                    const custName = so.customer?.full_name || so.customer?.fullName || 'Pelanggan';
                    const price = Number(so.total_order_price ?? so.totalOrderPrice ?? 0);
                    const vName = getVehicleFullName(so.vehicle);
                    return (
                      <SelectItem key={so.id} value={String(so.id)} className="text-xs">
                        {orderNum} &bull; {custName} &bull; {vName} ({formatRupiah(price)})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {isSoError && (
                <div className="flex items-center justify-between gap-2 text-xs text-rose-600">
                  <span>Gagal memuat daftar SPK.</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => refetchSo()}>
                    Muat Ulang
                  </Button>
                </div>
              )}
            </div>

            {selectedSO && (
              <div className="p-3 bg-stone-50 rounded-xl border border-border text-xs space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-muted-foreground" strokeWidth={1.75} />
                    Unit Kendaraan:
                  </span>
                  <span className="font-semibold text-foreground">
                    {getVehicleFullName(selectedSO.vehicle)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Harga Total OTR:</span>
                  <span className="font-mono font-semibold tabular-nums text-foreground">
                    {formatRupiah(selectedSOPrice)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Nama Pelanggan:</span>
                  <span className="text-foreground">
                    {selectedSO.customer?.full_name || selectedSO.customer?.fullName}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Mitra Lembaga Leasing <span className="text-rose-600">*</span>
                </Label>
                <Select
                  disabled={isProvidersLoading}
                  value={leasingProviderId ? String(leasingProviderId) : ''}
                  onValueChange={(val) => {
                    const id = Number(val);
                    setLeasingProviderId(id || undefined);
                    const found = providers.find((p) => p.id === id);
                    if (found && !rateTouched) {
                      setInterestRateStr(String(found.defaultInterestRate));
                    }
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={isProvidersLoading ? 'Memuat data...' : 'Pilih Mitra Leasing'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)} className="text-xs">
                        {p.name} {p.code ? `(${p.code})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isProvidersError && (
                  <div className="flex items-center justify-between gap-2 text-xs text-rose-600">
                    <span>Gagal memuat mitra leasing.</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => refetchProviders()}
                    >
                      Muat Ulang
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Jangka Waktu (Tenor) <span className="text-rose-600">*</span>
                </Label>
                <Select
                  value={String(tenorMonths)}
                  onValueChange={(val) => setTenorMonths(Number(val))}
                >
                  <SelectTrigger className="w-full">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label className="text-xs font-medium text-foreground">
                    Uang Muka (DP) <span className="text-rose-600">*</span>
                  </Label>
                  <span className="text-xs text-muted-foreground font-mono tabular-nums">
                    {selectedSOPrice > 0 ? `${Math.round((downPayment / selectedSOPrice) * 100)}%` : ''}
                  </span>
                </div>
                <NumericInput
                  value={downPaymentStr}
                  onValueChange={(val) => {
                    setDownPaymentStr(val);
                    const numericDp = Number(val) || 0;
                    if (selectedSOPrice > 0) {
                      setFinancedAmountStr(String(Math.max(0, selectedSOPrice - numericDp)));
                    }
                  }}
                  placeholder="0"
                  disabled={createMutation.isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Pokok Pembiayaan <span className="text-rose-600">*</span>
                </Label>
                <NumericInput
                  value={financedAmountStr}
                  onValueChange={setFinancedAmountStr}
                  placeholder="0"
                  disabled={createMutation.isPending}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Suku Bunga Tahunan (% / Tahun) <span className="text-rose-600">*</span>
                </Label>
                <NumericInput
                  allowDecimal
                  value={interestRateStr}
                  onValueChange={(val) => {
                    setRateTouched(true);
                    setInterestRateStr(val);
                  }}
                  placeholder="4.5"
                  disabled={createMutation.isPending}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  Estimasi Angsuran per Bulan
                </Label>
                <div className="h-9 px-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center font-mono font-semibold tabular-nums text-emerald-800 text-xs">
                  {formatRupiah(estimatedMonthlyCost)} / bln
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Catatan Analisis Kredit</Label>
              <Textarea
                placeholder="Mis. Syarat dokumen lengkap: KTP, KK, Rekening Koran 3 bulan terakhir, slip gaji..."
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                className="min-h-[64px]"
                disabled={createMutation.isPending}
              />
            </div>
          </div>

          <DialogFooter className="p-4 px-5 bg-card border-t border-border shrink-0 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={createMutation.isPending || !isFormValid}>
              {createMutation.isPending && (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} />
              )}
              <span>{createMutation.isPending ? 'Mengajukan...' : 'Ajukan Aplikasi'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
