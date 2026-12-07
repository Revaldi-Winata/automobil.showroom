import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Landmark } from 'lucide-react';
import { paymentsApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Button } from '../../../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { WorkshopCashierKpiCards } from '../../../components/finance/WorkshopCashierKpiCards';
import { WorkshopCashierFilterBar } from '../../../components/finance/WorkshopCashierFilterBar';
import { WorkshopCashierTable } from '../../../components/finance/WorkshopCashierTable';
import { WorkshopOtcPanel } from '../../../components/finance/WorkshopOtcPanel';
import { VerifyWorkshopPaymentModal } from '../../../components/finance/VerifyWorkshopPaymentModal';

const PAGE_SIZE = 15;
const OFFICIAL_BANK_TEXT = 'BANK BCA 888-091-2345 a/n PT AutoMobil';

export const WorkshopCashierPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'service' | 'otc'>('service');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedVerifyPayment, setSelectedVerifyPayment] = useState<any>(null);

  const canWrite = user?.role === 'FINANCE_STAFF' || user?.role === 'ADMIN';

  const { data: summaryRes } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const {
    data: paymentsRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['workshop-payments-list'],
    queryFn: () =>
      paymentsApi.getPayments({
        category: 'WORKSHOP',
        status: 'PENDING_VERIFICATION',
      }),
  });

  const items: any[] = paymentsRes?.data?.items || [];
  const workshopSummary = summaryRes?.data?.byCategory?.WORKSHOP || {
    totalReceived: 0,
    pendingCount: 0,
    outstanding: 0,
  };
  const sparePartsSummary = summaryRes?.data?.byCategory?.SPARE_PARTS || {
    totalReceived: 0,
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return items;
    return items.filter((p) => {
      const wo = p.work_order || p.workOrder;
      return (
        (p.payment_number || p.paymentNumber || '').toLowerCase().includes(q) ||
        (wo?.order_number || wo?.orderNumber || '').toLowerCase().includes(q) ||
        (wo?.invoice_number || '').toLowerCase().includes(q) ||
        (wo?.display_license_plate || '').toLowerCase().includes(q) ||
        (wo?.customer?.fullName || wo?.customer?.full_name || '').toLowerCase().includes(q)
      );
    });
  }, [items, search]);

  const totalItems = filtered.length;
  const lastPage = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(currentPage, lastPage);
  const paginatedItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setSearch('');
    setCurrentPage(1);
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(OFFICIAL_BANK_TEXT);
      toast.success('Nomor rekening resmi berhasil disalin.');
    } catch {
      toast.error('Gagal menyalin nomor rekening.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Kasir Workshop
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Loket pembayaran terpusat untuk pelunasan tagihan servis SPK bengkel dan pencatatan nota suku cadang OTC dari Kasir-Front.
        </p>
      </div>

      {/* Banner Rekening Resmi */}
      <div className="rounded-xl border border-flush-orange-200 bg-flush-orange-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-flush-orange-100 text-flush-orange-700 border border-flush-orange-200 flex items-center justify-center shrink-0">
            <Landmark className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-xs font-medium text-flush-orange-800">
              Rekening Giro Resmi Showroom (Transfer Bank)
            </p>
            <p className="text-sm font-mono font-semibold text-foreground select-text">
              {OFFICIAL_BANK_TEXT}
            </p>
          </div>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleCopyAccount}>
          <Copy className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
          Salin Rekening
        </Button>
      </div>

      {/* 4 Kartu KPI */}
      <WorkshopCashierKpiCards
        workshopReceived={Number(workshopSummary.totalReceived) || 0}
        sparePartsReceived={Number(sparePartsSummary.totalReceived) || 0}
        pendingCount={Number(workshopSummary.pendingCount) || 0}
        pendingAmount={Number(workshopSummary.outstanding) || 0}
        totalQueueCount={items.length}
      />

      {/* Tabs Tagihan Servis & Nota Sparepart OTC */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'service' | 'otc')}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="service">Tagihan Servis (SPK)</TabsTrigger>
          {canWrite && <TabsTrigger value="otc">Nota Sparepart (OTC)</TabsTrigger>}
        </TabsList>

        <TabsContent value="service" className="space-y-4 mt-0">
          <WorkshopCashierFilterBar
            search={search}
            onSearchChange={handleSearchChange}
            hasActiveFilter={Boolean(search.trim())}
            onResetFilter={handleResetFilter}
          />

          <WorkshopCashierTable
            items={paginatedItems}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
            hasActiveFilter={Boolean(search.trim())}
            onResetFilter={handleResetFilter}
            canWrite={canWrite}
            currentPage={safePage}
            lastPage={lastPage}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onVerifyPayment={setSelectedVerifyPayment}
          />
        </TabsContent>

        {canWrite && (
          <TabsContent value="otc" className="mt-0">
            <WorkshopOtcPanel />
          </TabsContent>
        )}
      </Tabs>

      {canWrite && (
        <VerifyWorkshopPaymentModal
          isOpen={Boolean(selectedVerifyPayment)}
          onClose={() => setSelectedVerifyPayment(null)}
          payment={selectedVerifyPayment}
          onSuccess={(verifiedPayment) => {
            if (verifiedPayment?.id) {
              window.open(`/dashboard/finance/payments/${verifiedPayment.id}/receipt`, '_blank');
            }
          }}
        />
      )}
    </div>
  );
};

export default WorkshopCashierPage;
