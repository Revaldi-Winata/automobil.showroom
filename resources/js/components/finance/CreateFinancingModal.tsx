import React, { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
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
import { Building2, CheckCircle2 } from 'lucide-react';

interface CreateFinancingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateFinancingModal: React.FC<CreateFinancingModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [salesOrderId, setSalesOrderId] = useState<number | undefined>();
  const [leasingProviderName, setLeasingProviderName] = useState('BCA Finance');
  const [downPayment, setDownPayment] = useState<number>(100000000);
  const [financedAmount, setFinancedAmount] = useState<number>(300000000);
  const [tenorMonths, setTenorMonths] = useState<number>(36);
  const [annualInterestRate, setAnnualInterestRate] = useState<number>(4.5);
  const [approvalNotes, setApprovalNotes] = useState('');

  // Perhitungan cicilan
  const totalInterest = Math.round(
    financedAmount * (annualInterestRate / 100) * (tenorMonths / 12),
  );
  const estimatedMonthlyCost = Math.round((financedAmount + totalInterest) / tenorMonths);

  // Ambil data Sales Order aktif
  const { data: soData } = useQuery({
    queryKey: ['sales-orders-dropdown'],
    queryFn: () => salesApi.getSalesOrders({ limit: 50 }),
    enabled: isOpen,
  });

  const salesOrders = soData?.data?.items || [];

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
      toast.success(
        res.message || 'Data telah tercatat dan menunggu persetujuan lembaga leasing.',
        'Aplikasi Leasing Berhasil Diajukan',
      );
      onClose();
    },
    onError: (err: any) => {
      toast.error(
        err.response?.data?.message || 'Terjadi kesalahan sistem.',
        'Gagal Mengajukan Pembiayaan',
      );
    },
  });

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!salesOrderId || financedAmount <= 0) {
      toast.error('Pilih Sales Order dan pastikan nilai pembiayaan valid.', 'Formulir Belum Lengkap');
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
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-extrabold tracking-tight">
                {t('financing.modalTitle')}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {t('financing.modalDesc')}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">{t('payments.orderNumber')}</Label>
            <select
              value={salesOrderId || ''}
              onChange={(e) => {
                const soId = Number(e.target.value);
                setSalesOrderId(soId || undefined);
                const selected = salesOrders.find((s: any) => s.id === soId);
                if (selected) {
                  const price = Number(selected.totalOrderPrice);
                  const dp = Math.round(price * 0.2);
                  setDownPayment(dp);
                  setFinancedAmount(Math.max(0, price - dp));
                }
              }}
              className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-mono font-medium"
              required
            >
              <option value="">-- Pilih Sales Order --</option>
              {salesOrders.map((so: any) => (
                <option key={so.id} value={so.id}>
                  {so.orderNumber} - {so.customer?.fullName} (Total: Rp{' '}
                  {Number(so.totalOrderPrice).toLocaleString('id-ID')})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('financing.providerLabel')}</Label>
              <select
                value={leasingProviderName}
                onChange={(e) => setLeasingProviderName(e.target.value)}
                className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-semibold"
              >
                <option value="BCA Finance">BCA Finance</option>
                <option value="Mandiri Tunas Finance">Mandiri Tunas Finance (MTF)</option>
                <option value="Maybank Finance">Maybank Finance</option>
                <option value="CIMB Niaga Auto Finance">CIMB Niaga Auto Finance</option>
                <option value="Adira Finance">Adira Finance</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">{t('financing.tenor')}</Label>
              <select
                value={tenorMonths}
                onChange={(e) => setTenorMonths(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-[12px] bg-background border border-border text-xs font-semibold font-mono"
              >
                <option value={12}>12 Bulan (1 Tahun)</option>
                <option value={24}>24 Bulan (2 Tahun)</option>
                <option value={36}>36 Bulan (3 Tahun)</option>
                <option value={48}>48 Bulan (4 Tahun)</option>
                <option value={60}>60 Bulan (5 Tahun)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Uang Muka (DP)</Label>
              <Input
                type="number"
                value={downPayment}
                onChange={(e) => setDownPayment(Number(e.target.value))}
                className="rounded-[12px] text-xs h-10 font-mono font-bold"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Pokok Dibiayai</Label>
              <Input
                type="number"
                value={financedAmount}
                onChange={(e) => setFinancedAmount(Number(e.target.value))}
                className="rounded-[12px] text-xs h-10 font-mono font-bold"
                required
              />
            </div>
          </div>

          {/* Suku Bunga & Rincian Angsuran */}
          <div className="p-4 rounded-[14px] bg-muted/40 border border-border flex justify-between items-center text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                {t('financing.monthlyInstallment')}
              </span>
              <span className="text-base font-extrabold font-mono text-emerald-500">
                Rp {estimatedMonthlyCost.toLocaleString('id-ID')} /bln
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Label className="text-[11px] font-mono text-muted-foreground">Bunga %:</Label>
              <Input
                type="number"
                step="0.1"
                value={annualInterestRate}
                onChange={(e) => setAnnualInterestRate(Number(e.target.value))}
                className="w-16 h-8 text-right font-mono text-xs font-bold rounded-[8px]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Catatan Pengajuan</Label>
            <Textarea
              placeholder="e.g. Dokumen slip gaji, rekening koran 3 bulan, dan KTP terlampir di cabang..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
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
              <span>{createMutation.isPending ? 'Mengajukan...' : 'Kirim Aplikasi Leasing'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
