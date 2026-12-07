import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, startOfDay } from 'date-fns';
import { AlertTriangle, Download, History, Loader2, RefreshCw, RotateCcw } from 'lucide-react';
import { paymentsApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Button } from '../../../components/ui/button';
import {
  ArchiveStatusFilter,
  CashierCategory,
  CashierLogsFilterBar,
  ShowroomSubTypeFilter,
} from '../../../components/finance/CashierLogsFilterBar';
import { CashierLogsKpiCards, CashierLogsSummary } from '../../../components/finance/CashierLogsKpiCards';
import { CashierLogsTable } from '../../../components/finance/CashierLogsTable';
import { CashierLogDetailModal } from '../../../components/finance/CashierLogDetailModal';

const PAGE_SIZE = 15;
const SCOPE_SLUGS: Record<CashierCategory, string> = {
  ALL: 'semua',
  SALES: 'showroom',
  WORKSHOP: 'bengkel',
  SPARE_PARTS: 'sparepart',
};

export const CashierLogsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const isFinance = user?.role === 'FINANCE_STAFF';
  const isWorkshop = user?.role === 'WORKSHOP_STAFF';
  const isSparePart = user?.role === 'SPARE_PART_STAFF';
  const canSwitchCategory = user?.role === 'ADMIN' || user?.role === 'MANAGEMENT';
  const lockedCategory: CashierCategory = isWorkshop ? 'WORKSHOP' : isSparePart ? 'SPARE_PARTS' : isFinance ? 'SALES' : 'ALL';

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState<CashierCategory>(lockedCategory);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [archiveStatus, setArchiveStatus] = useState<ArchiveStatusFilter>('ACTIVE');
  const [paymentMethod, setPaymentMethod] = useState('ALL');
  const [showroomSubType, setShowroomSubType] = useState<ShowroomSubTypeFilter>('ALL');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const effectiveCategory: CashierCategory = canSwitchCategory ? category : lockedCategory;
  const canFilterShowroomSubType = !isWorkshop && !isSparePart && (effectiveCategory === 'ALL' || effectiveCategory === 'SALES');
  const isDateInvalid = Boolean(startDate && endDate && startOfDay(startDate) > startOfDay(endDate));
  const startDateStr = startDate && !isDateInvalid ? format(startDate, 'yyyy-MM-dd') : undefined;
  const endDateStr = !isDateInvalid && endDate ? format(endDate, 'yyyy-MM-dd') : !isDateInvalid && startDate ? format(startDate, 'yyyy-MM-dd') : undefined;

  const queryParams = useMemo(() => ({
    page: currentPage,
    perPage: PAGE_SIZE,
    archiveStatus,
    status: statusFilter !== 'ALL' ? statusFilter : undefined,
    category: effectiveCategory !== 'ALL' ? effectiveCategory : undefined,
    showroomSubType: canFilterShowroomSubType && showroomSubType !== 'ALL' ? showroomSubType : undefined,
    paymentMethod: paymentMethod !== 'ALL' ? paymentMethod : undefined,
    search: debouncedSearch || undefined,
    startDate: startDateStr,
    endDate: endDateStr,
  }), [currentPage, archiveStatus, statusFilter, effectiveCategory, canFilterShowroomSubType, showroomSubType, paymentMethod, debouncedSearch, startDateStr, endDateStr]);

  const { data: paymentsRes, isLoading, isError, isFetching, error, refetch } = useQuery({
    queryKey: ['cashier-logs-list', queryParams],
    queryFn: () => paymentsApi.getPayments(queryParams),
  });

  useEffect(() => {
    const errAny = error as any;
    if (errAny?.response?.status === 422) {
      const errs = errAny.response?.data?.errors;
      const firstErr = errs ? (Object.values(errs).flat()[0] as string) : errAny.response?.data?.message;
      toast.error(firstErr || 'Parameter filter tidak valid.');
    }
  }, [error, toast]);

  const items: any[] = paymentsRes?.data?.items || [];
  const meta = paymentsRes?.data?.meta || { currentPage: 1, lastPage: 1, perPage: PAGE_SIZE, total: items.length };
  const summary: CashierLogsSummary = paymentsRes?.data?.summary || { totalCount: items.length, verifiedAmount: 0, refundedAmount: 0, netAmount: 0 };
  const hasActiveFilter = Boolean(debouncedSearch || statusFilter !== 'ALL' || archiveStatus !== 'ACTIVE' || paymentMethod !== 'ALL' || showroomSubType !== 'ALL' || startDate || endDate || (canSwitchCategory && category !== 'ALL'));

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      const { page: _p, perPage: _pp, ...exportParams } = queryParams;
      const blob = await paymentsApi.exportPaymentsCsv(exportParams);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `log-transaksi-${SCOPE_SLUGS[effectiveCategory]}-${format(new Date(), 'yyyyMMdd')}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('File CSV log transaksi berhasil diunduh.');
    } catch {
      toast.error('Gagal mengekspor log transaksi ke CSV. Silakan coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const subtitle = isFinance
    ? 'Arsip audit transaksi Kasir Showroom (Payment & Trade-In) dalam mode read-only.'
    : isWorkshop
    ? 'Arsip audit transaksi pelunasan servis bengkel dalam mode read-only.'
    : isSparePart
    ? 'Arsip audit transaksi penjualan suku cadang OTC dalam mode read-only.'
    : 'Arsip terpusat seluruh pos kasir dealer (Showroom, Servis Bengkel, & Sparepart OTC).';

  const lockedLabel = isFinance ? 'Kasir Showroom' : isWorkshop ? 'Servis Bengkel' : isSparePart ? 'Sparepart OTC' : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Log Transaksi Kasir</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={handleExportCsv} disabled={isExporting || meta.total === 0}>
            {isExporting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" strokeWidth={1.75} /> : <Download className="h-4 w-4 mr-1.5" strokeWidth={1.75} />}
            {isExporting ? 'Mengekspor...' : 'Export CSV'}
          </Button>
          <Button type="button" variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            Segarkan
          </Button>
        </div>
      </div>

      <CashierLogsKpiCards summary={summary} />

      <CashierLogsFilterBar
        search={searchInput}
        onSearchChange={setSearchInput}
        statusFilter={statusFilter}
        onStatusChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
        archiveStatus={archiveStatus}
        onArchiveStatusChange={(v) => { setArchiveStatus(v); setCurrentPage(1); }}
        paymentMethod={paymentMethod}
        onPaymentMethodChange={(v) => { setPaymentMethod(v); setCurrentPage(1); }}
        showroomSubType={showroomSubType}
        onShowroomSubTypeChange={(v) => { setShowroomSubType(v); setCurrentPage(1); }}
        category={effectiveCategory}
        onCategoryChange={(v) => { setCategory(v); if (v !== 'ALL' && v !== 'SALES') setShowroomSubType('ALL'); setCurrentPage(1); }}
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={(s, e) => { setStartDate(s); setEndDate(e); setCurrentPage(1); }}
        canSwitchCategory={canSwitchCategory}
        canFilterShowroomSubType={canFilterShowroomSubType}
        lockedDivisionLabel={lockedLabel}
      />

      {isLoading ? (
        <div className="rounded-xl bg-card border border-border p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground pb-1">
            <Loader2 className="h-4 w-4 animate-spin text-flush-orange-600" strokeWidth={1.75} />
            <span>Memuat log transaksi kasir...</span>
          </div>
          {[1, 2, 3, 4, 5].map((row) => <div key={row} className="h-10 w-full rounded-lg bg-stone-100 animate-pulse" />)}
        </div>
      ) : isError ? (
        <div className="rounded-xl bg-card border border-border p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <p className="text-xs text-rose-600">Gagal memuat log transaksi kasir.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            Coba Lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl bg-card border border-border p-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-flush-orange-50 border border-flush-orange-200 text-flush-orange-600 flex items-center justify-center mx-auto">
            <History className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">{hasActiveFilter ? 'Transaksi tidak ditemukan' : 'Belum ada log transaksi'}</p>
            <p className="text-xs text-muted-foreground">
              {hasActiveFilter ? 'Tidak ditemukan log transaksi yang sesuai dengan filter saat ini.' : 'Log transaksi kasir akan muncul secara otomatis setelah ada pembayaran tercatat.'}
            </p>
          </div>
        </div>
      ) : (
        <CashierLogsTable items={items} currentPage={meta.currentPage} lastPage={meta.lastPage} totalItems={meta.total} onPageChange={setCurrentPage} onSelectDetail={setSelectedPayment} />
      )}

      <CashierLogDetailModal payment={selectedPayment} onClose={() => setSelectedPayment(null)} />
    </div>
  );
};

export default CashierLogsPage;
