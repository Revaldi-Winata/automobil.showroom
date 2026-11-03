import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { paymentsApi, financingApi, tradeInApi } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import {
  Banknote,
  Receipt,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Building2,
  RefreshCw,
  Plus,
  ExternalLink,
} from 'lucide-react';
import { RecordPaymentModal } from '../../components/finance/RecordPaymentModal';
import { VerifyPaymentModal } from '../../components/finance/VerifyPaymentModal';
import { RefundModal } from '../../components/finance/RefundModal';
import { CreateFinancingModal } from '../../components/finance/CreateFinancingModal';
import { CreateTradeInModal } from '../../components/finance/CreateTradeInModal';
import { ApproveTradeInModal } from '../../components/finance/ApproveTradeInModal';

export const FinanceManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as 'payments' | 'financing' | 'tradeIn' | null;
  const [activeTab, setActiveTab] = useState<'payments' | 'financing' | 'tradeIn'>(
    tabParam && ['payments', 'financing', 'tradeIn'].includes(tabParam) ? tabParam : 'payments'
  );

  useEffect(() => {
    if (tabParam && ['payments', 'financing', 'tradeIn'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (val: string) => {
    setActiveTab(val as any);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', val);
      return next;
    });
  };
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('ALL');

  // Modal State
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [isCreateFinancingOpen, setIsCreateFinancingOpen] = useState(false);
  const [isCreateTradeInOpen, setIsCreateTradeInOpen] = useState(false);

  const [selectedVerifyPayment, setSelectedVerifyPayment] = useState<any>(null);
  const [selectedRefundPayment, setSelectedRefundPayment] = useState<any>(null);
  const [selectedApproveTradeIn, setSelectedApproveTradeIn] = useState<any>(null);

  // Queries
  const { data: summaryData } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const { data: paymentsData, isLoading: isPaymentsLoading } = useQuery({
    queryKey: ['payments-list', paymentStatusFilter],
    queryFn: () =>
      paymentsApi.getPayments({
        status: paymentStatusFilter === 'ALL' ? undefined : paymentStatusFilter,
        limit: 50,
      }),
  });

  const { data: financingData, isLoading: isFinancingLoading } = useQuery({
    queryKey: ['financing-applications'],
    queryFn: () => financingApi.getApplications({ limit: 50 }),
  });

  const { data: tradeInData, isLoading: isTradeInLoading } = useQuery({
    queryKey: ['trade-in-list'],
    queryFn: () => tradeInApi.getAppraisals({ limit: 50 }),
  });

  const summary = summaryData?.data || {
    totalSalesVolume: 0,
    totalReceived: 0,
    totalOutstanding: 0,
    pendingVerificationsCount: 0,
  };

  const payments = paymentsData?.data?.items || [];
  const financingApps = financingData?.data?.items || [];
  const tradeIns = tradeInData?.data?.items || [];

  const isFinanceOrAdmin =
    user?.role === 'FINANCE_STAFF' || user?.role === 'ADMIN' || user?.role === 'SALES_MANAGER';
  const isManagerOrAdmin = user?.role === 'SALES_MANAGER' || user?.role === 'ADMIN';

  const formatRupiah = (val: number) => `Rp ${val.toLocaleString('id-ID')}`;

  return (
    <div className="space-y-8">
      {/* Page Header Cockpit */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-mono font-bold tracking-widest text-muted-foreground uppercase">
              DEALERSHIP OS &bull; FINANCE & SETTLEMENT
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t('payments.title')}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">{t('payments.subtitle')}</p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'payments' && (
            <Button
              onClick={() => setIsRecordPaymentOpen(true)}
              className="rounded-[12px] h-10 text-xs font-bold gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{t('payments.recordPaymentBtn')}</span>
            </Button>
          )}

          {activeTab === 'financing' && (
            <Button
              onClick={() => setIsCreateFinancingOpen(true)}
              className="rounded-[12px] h-10 text-xs font-bold gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Ajukan Leasing</span>
            </Button>
          )}

          {activeTab === 'tradeIn' && (
            <Button
              onClick={() => setIsCreateTradeInOpen(true)}
              className="rounded-[12px] h-10 text-xs font-bold gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Input Appraisal</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Financial Overview Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Omset */}
        <div className="p-5 rounded-[20px] bg-card border border-border shadow-sm space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-xs font-medium">{t('payments.totalVolume')}</span>
            <Banknote className="h-4 w-4 text-primary" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-foreground">
            {formatRupiah(summary.totalSalesVolume)}
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">Total akumulasi Sales Order aktif</p>
        </div>

        {/* Total Kas Masuk */}
        <div className="p-5 rounded-[20px] bg-card border border-border shadow-sm space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-xs font-medium">{t('payments.totalReceived')}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-emerald-500">
            {formatRupiah(summary.totalReceived)}
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">Dana pembayaran terverifikasi</p>
        </div>

        {/* Total Piutang Outstanding */}
        <div className="p-5 rounded-[20px] bg-card border border-border shadow-sm space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-xs font-medium">{t('payments.totalOutstanding')}</span>
            <Receipt className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-amber-500">
            {formatRupiah(summary.totalOutstanding)}
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">Sisa tagihan pelunasan pelanggan</p>
        </div>

        {/* Pending Verification */}
        <div className="p-5 rounded-[20px] bg-card border border-border shadow-sm space-y-2">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-xs font-medium">{t('payments.pendingCount')}</span>
            <Clock className="h-4 w-4 text-rose-500" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold font-mono tracking-tight text-rose-500">
            {summary.pendingVerificationsCount} Transaksi
          </div>
          <p className="text-[10px] text-muted-foreground font-mono">Menunggu persetujuan kasir</p>
        </div>
      </div>

      {/* Main Tabs Workspace */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="bg-muted/40 p-1 rounded-[14px] border border-border/80">
          <TabsTrigger value="payments" className="rounded-[10px] text-xs font-bold gap-2 py-2">
            <Receipt className="h-3.5 w-3.5" />
            <span>{t('payments.tabPayments')}</span>
          </TabsTrigger>
          <TabsTrigger value="financing" className="rounded-[10px] text-xs font-bold gap-2 py-2">
            <Building2 className="h-3.5 w-3.5" />
            <span>{t('payments.tabFinancing')}</span>
          </TabsTrigger>
          <TabsTrigger value="tradeIn" className="rounded-[10px] text-xs font-bold gap-2 py-2">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t('payments.tabTradeIn')}</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: VERIFIKASI PEMBAYARAN */}
        <TabsContent value="payments" className="space-y-4 pt-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 p-3 rounded-[14px] bg-card border border-border">
            <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
              <span className="text-xs font-semibold text-muted-foreground mr-1">Filter Status:</span>
              {['ALL', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'REFUNDED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setPaymentStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-[8px] text-[11px] font-mono font-bold transition-all border ${
                    paymentStatusFilter === st
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted/70'
                  }`}
                >
                  {st === 'ALL' ? 'Semua' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Table Payments */}
          <div className="rounded-[20px] border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border/80 text-[11px] font-mono text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">{t('payments.paymentNumber')}</th>
                    <th className="px-5 py-3.5">Sales Order / Customer</th>
                    <th className="px-5 py-3.5">{t('payments.type')}</th>
                    <th className="px-5 py-3.5">{t('payments.method')}</th>
                    <th className="px-5 py-3.5">{t('payments.amount')}</th>
                    <th className="px-5 py-3.5">{t('common.status')}</th>
                    <th className="px-5 py-3.5">{t('payments.proof')}</th>
                    <th className="px-5 py-3.5 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {isPaymentsLoading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground font-mono">
                        Memuat daftar transaksi pembayaran...
                      </td>
                    </tr>
                  ) : payments.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Belum ada data pembayaran yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p: any) => {
                      const so = p.salesOrder;
                      return (
                        <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-foreground">
                            {p.paymentNumber}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold block text-foreground">
                              {so?.orderNumber || '-'}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">
                              {so?.customer?.fullName || '-'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2 py-0.5 rounded-[6px] bg-muted font-mono font-bold text-[10px]">
                              {p.paymentType}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono text-muted-foreground">
                            {p.paymentMethod}
                          </td>
                          <td className="px-5 py-4 font-mono font-extrabold text-foreground">
                            {formatRupiah(Number(p.amount))}
                          </td>
                          <td className="px-5 py-4">
                            <Badge
                              className={`rounded-[6px] text-[10px] font-mono ${
                                p.status === 'VERIFIED'
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : p.status === 'PENDING_VERIFICATION'
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                  : p.status === 'REFUNDED'
                                  ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                                  : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              }`}
                            >
                              {p.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-4">
                            {p.referenceProof ? (
                              p.referenceProof.startsWith('http') ? (
                                <a
                                  href={p.referenceProof}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary hover:underline flex items-center gap-1 font-mono text-[11px]"
                                >
                                  <span>Lihat Bukti</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="font-mono text-[11px] text-muted-foreground truncate max-w-[120px] block">
                                  {p.referenceProof}
                                </span>
                              )
                            ) : (
                              <span className="text-muted-foreground italic text-[11px]">-</span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex justify-end gap-1.5">
                              {p.status === 'PENDING_VERIFICATION' && isFinanceOrAdmin && (
                                <Button
                                  size="sm"
                                  onClick={() => setSelectedVerifyPayment(p)}
                                  className="h-8 rounded-[8px] text-xs font-bold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Verifikasi</span>
                                </Button>
                              )}

                              {p.status === 'VERIFIED' &&
                                p.paymentType === 'BOOKING_FEE' &&
                                !p.refund &&
                                isFinanceOrAdmin && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setSelectedRefundPayment(p)}
                                    className="h-8 rounded-[8px] text-xs font-bold gap-1 text-amber-500 border-amber-500/30 hover:bg-amber-500/10"
                                  >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Refund</span>
                                  </Button>
                                )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: APLIKASI PEMBIAYAAN / LEASING */}
        <TabsContent value="financing" className="space-y-4 pt-4">
          <div className="rounded-[20px] border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border/80 text-[11px] font-mono text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">No. Sales Order</th>
                    <th className="px-5 py-3.5">Customer & Kendaraan</th>
                    <th className="px-5 py-3.5">Lembaga Leasing</th>
                    <th className="px-5 py-3.5">Pokok Dibiayai</th>
                    <th className="px-5 py-3.5">Tenor</th>
                    <th className="px-5 py-3.5">Cicilan / Bulan</th>
                    <th className="px-5 py-3.5">Status Persetujuan</th>
                    <th className="px-5 py-3.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {isFinancingLoading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground font-mono">
                        Memuat data aplikasi pembiayaan...
                      </td>
                    </tr>
                  ) : financingApps.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Belum ada aplikasi pembiayaan leasing yang diajukan.
                      </td>
                    </tr>
                  ) : (
                    financingApps.map((f: any) => {
                      const so = f.salesOrder;
                      return (
                        <tr key={f.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-foreground">
                            {so?.orderNumber || `#SO-${f.salesOrderId}`}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold block text-foreground">
                              {so?.customer?.fullName || '-'}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">
                              {so?.vehicle?.variant?.model?.name} {so?.vehicle?.variant?.name}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-bold text-foreground">
                            {f.leasingProviderName}
                          </td>
                          <td className="px-5 py-4 font-mono font-bold">
                            {formatRupiah(Number(f.financedAmount))}
                          </td>
                          <td className="px-5 py-4 font-mono font-semibold">
                            {f.tenorMonths} Bulan
                          </td>
                          <td className="px-5 py-4 font-mono font-extrabold text-emerald-500">
                            {formatRupiah(Number(f.estimatedMonthlyCost))}
                          </td>
                          <td className="px-5 py-4">
                            <Badge
                              className={`rounded-[6px] text-[10px] font-mono ${
                                f.status === 'APPROVED'
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : f.status === 'SUBMITTED'
                                  ? 'bg-primary/10 text-primary border border-primary/20'
                                  : f.status === 'UNDER_REVIEW'
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                  : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                              }`}
                            >
                              {f.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-[11px] text-muted-foreground max-w-xs truncate">
                            {f.approvalNotes || '-'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: APPRAISAL TRADE-IN */}
        <TabsContent value="tradeIn" className="space-y-4 pt-4">
          <div className="rounded-[20px] border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border/80 text-[11px] font-mono text-muted-foreground uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Target Sales Order</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Unit Mobil Lama</th>
                    <th className="px-5 py-3.5">Tahun / Odometer</th>
                    <th className="px-5 py-3.5">No. Plat</th>
                    <th className="px-5 py-3.5">Nilai Taksiran</th>
                    <th className="px-5 py-3.5">Status Appraisal</th>
                    <th className="px-5 py-3.5 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {isTradeInLoading ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground font-mono">
                        Memuat data appraisal trade-in...
                      </td>
                    </tr>
                  ) : tradeIns.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-muted-foreground">
                        Belum ada catatan tukar tambah (Trade-In).
                      </td>
                    </tr>
                  ) : (
                    tradeIns.map((tr: any) => {
                      const so = tr.salesOrder;
                      return (
                        <tr key={tr.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-foreground">
                            {so?.orderNumber || `-`}
                          </td>
                          <td className="px-5 py-4 font-bold text-foreground">
                            {so?.customer?.fullName || '-'}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-bold text-foreground block">
                              {tr.vehicleBrand} {tr.vehicleModel}
                            </span>
                            <span className="text-[10px] text-muted-foreground block">
                              Kondisi: {tr.overallCondition}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono">
                            {tr.manufactureYear} &bull; {Number(tr.odometerReading).toLocaleString('id-ID')} KM
                          </td>
                          <td className="px-5 py-4 font-mono font-bold">
                            {tr.licensePlate}
                          </td>
                          <td className="px-5 py-4 font-mono font-extrabold text-emerald-500">
                            {formatRupiah(Number(tr.appraisedValue))}
                          </td>
                          <td className="px-5 py-4">
                            <Badge
                              className={`rounded-[6px] text-[10px] font-mono ${
                                tr.status === 'ACCEPTED'
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                  : tr.status === 'APPRAISED'
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                  : tr.status === 'REJECTED'
                                  ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {tr.status}
                            </Badge>
                          </td>
                          <td className="px-5 py-4 text-right">
                            {tr.status === 'APPRAISED' && isManagerOrAdmin && (
                              <Button
                                size="sm"
                                onClick={() => setSelectedApproveTradeIn(tr)}
                                className="h-8 rounded-[8px] text-xs font-bold gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Persetujuan Manager</span>
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modals Dialogs */}
      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => setIsRecordPaymentOpen(false)}
      />

      <CreateFinancingModal
        isOpen={isCreateFinancingOpen}
        onClose={() => setIsCreateFinancingOpen(false)}
      />

      <CreateTradeInModal
        isOpen={isCreateTradeInOpen}
        onClose={() => setIsCreateTradeInOpen(false)}
      />

      {selectedVerifyPayment && (
        <VerifyPaymentModal
          isOpen={!!selectedVerifyPayment}
          onClose={() => setSelectedVerifyPayment(null)}
          payment={selectedVerifyPayment}
        />
      )}

      {selectedRefundPayment && (
        <RefundModal
          isOpen={!!selectedRefundPayment}
          onClose={() => setSelectedRefundPayment(null)}
          payment={selectedRefundPayment}
        />
      )}

      {selectedApproveTradeIn && (
        <ApproveTradeInModal
          isOpen={!!selectedApproveTradeIn}
          onClose={() => setSelectedApproveTradeIn(null)}
          tradeIn={selectedApproveTradeIn}
        />
      )}
    </div>
  );
};
