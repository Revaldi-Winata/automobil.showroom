import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Copy, Landmark, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { paymentsApi, salesApi } from '../../../services/api';
import { Button } from '../../../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui/tabs';
import { ShowroomCashierKpiCards } from '../../../components/finance/ShowroomCashierKpiCards';
import { ShowroomCashierFilterBar } from '../../../components/finance/ShowroomCashierFilterBar';
import { ShowroomCashierTable } from '../../../components/finance/ShowroomCashierTable';
import { RecordShowroomPaymentModal } from '../../../components/finance/RecordShowroomPaymentModal';
import { VerifyShowroomPaymentModal } from '../../../components/finance/VerifyShowroomPaymentModal';
import { RefundModal } from '../../../components/finance/RefundModal';
import { ViewCommissionDetailModal } from '../../../components/finance/ViewCommissionDetailModal';
import { TradeInTabPanel } from '../../../components/finance/TradeInTabPanel';
import { ViewTradeInDetailModal } from '../../../components/finance/ViewTradeInDetailModal';

export const PaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') === 'trade-in' ? 'trade-in' : 'payments';

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedRecordSalesOrderId, setSelectedRecordSalesOrderId] = useState<number | undefined>();
  const [selectedVerifyPayment, setSelectedVerifyPayment] = useState<any>(null);
  const [selectedRefundPayment, setSelectedRefundPayment] = useState<any>(null);
  const [selectedCommissionOrder, setSelectedCommissionOrder] = useState<any>(null);
  const [selectedTradeInDetail, setSelectedTradeInDetail] = useState<any>(null);

  const canWrite = user?.role === 'FINANCE_STAFF' || user?.role === 'ADMIN';

  const { data: summaryData } = useQuery({
    queryKey: ['financial-summary'],
    queryFn: () => paymentsApi.getFinancialSummary(),
  });

  const {
    data: salesOrdersData,
    isLoading: isSalesOrdersLoading,
    isError: isSalesOrdersError,
    refetch: refetchSalesOrders,
  } = useQuery({
    queryKey: ['sales-orders-cashier-master', currentPage, searchQuery, statusFilter],
    queryFn: () =>
      salesApi.getSalesOrders({
        page: currentPage,
        limit: 10,
        search: searchQuery.trim() || undefined,
        cashierStatus: statusFilter,
      }),
  });

  const salesOrders: any[] = salesOrdersData?.data || [];
  const meta = salesOrdersData?.meta || { currentPage: 1, perPage: 10, total: salesOrders.length, lastPage: 1 };

  const salesSummary = summaryData?.data?.byCategory?.SALES;
  const kpi = {
    salesReceived: Number(salesSummary?.totalReceived ?? summaryData?.data?.totalReceived ?? 0),
    salesOutstanding: Number(salesSummary?.outstanding ?? summaryData?.data?.totalOutstanding ?? 0),
    salesPendingCount: Number(salesSummary?.pendingCount ?? summaryData?.data?.pendingVerificationsCount ?? 0),
    totalCommissionAccrued: Number(summaryData?.data?.commissions?.totalAccrued ?? 0),
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const copyDealerAccount = () => {
    navigator.clipboard.writeText('8880912345');
    toast.success('Nomor rekening 888-091-2345 a/n PT AutoMobil disalin ke papan klip.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Kasir Showroom</h1>
          <p className="text-sm text-muted-foreground">
            Penerimaan transfer SPK unit mobil, verifikasi mutasi rekening giro, dan sinkronisasi status unit.
          </p>
        </div>

        {canWrite && activeTab === 'payments' && (
          <Button
            type="button"
            onClick={() => {
              setSelectedRecordSalesOrderId(undefined);
              setIsRecordPaymentOpen(true);
            }}
            className="rounded-lg"
          >
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Catat Transfer Masuk</span>
          </Button>
        )}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) => setSearchParams({ tab: val })}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="payments">Transaksi Kasir SPK</TabsTrigger>
          <TabsTrigger value="trade-in">Tukar Tambah (Trade-In)</TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="space-y-6 mt-0">
          <div className="rounded-xl border border-flush-orange-200 bg-flush-orange-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-flush-orange-100 text-flush-orange-700 flex items-center justify-center shrink-0">
                <Landmark className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-flush-orange-800">
                  Rekening Giro Resmi Showroom (Transfer Bank Tunggal)
                </p>
                <p className="font-mono text-sm font-semibold text-foreground select-text">
                  BANK BCA 888-091-2345 a/n PT AutoMobil
                </p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={copyDealerAccount} className="rounded-lg shrink-0">
              <Copy className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              <span>Salin Rekening</span>
            </Button>
          </div>

          <ShowroomCashierKpiCards
            salesReceived={kpi.salesReceived}
            salesOutstanding={kpi.salesOutstanding}
            salesPendingCount={kpi.salesPendingCount}
            totalCommissionAccrued={kpi.totalCommissionAccrued}
          />

          <ShowroomCashierFilterBar
            searchQuery={searchQuery}
            onSearchChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            statusFilter={statusFilter}
            onStatusChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
          />

          <ShowroomCashierTable
            items={salesOrders}
            isLoading={isSalesOrdersLoading}
            isError={isSalesOrdersError}
            onRetry={() => refetchSalesOrders()}
            hasActiveFilter={searchQuery !== '' || statusFilter !== 'ALL'}
            onResetFilter={handleResetFilters}
            canWrite={canWrite}
            currentPage={Number(meta.currentPage || currentPage)}
            lastPage={Number(meta.lastPage || 1)}
            totalItems={Number(meta.total || 0)}
            onPageChange={(page) => setCurrentPage(page)}
            onRecordPayment={(soId) => {
              setSelectedRecordSalesOrderId(soId);
              setIsRecordPaymentOpen(true);
            }}
            onVerifyPayment={(payment) => setSelectedVerifyPayment(payment)}
            onRefundPayment={(payment) => setSelectedRefundPayment(payment)}
            onViewCommission={(order) => setSelectedCommissionOrder(order)}
            onViewTradeIn={(tradeIn) => setSelectedTradeInDetail(tradeIn)}
          />
        </TabsContent>

        <TabsContent value="trade-in" className="mt-0">
          <TradeInTabPanel />
        </TabsContent>
      </Tabs>

      <RecordShowroomPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => {
          setIsRecordPaymentOpen(false);
          setSelectedRecordSalesOrderId(undefined);
        }}
        defaultSalesOrderId={selectedRecordSalesOrderId}
      />

      {selectedVerifyPayment && (
        <VerifyShowroomPaymentModal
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

      {selectedRefundPayment && (
        <RefundModal
          isOpen={Boolean(selectedRefundPayment)}
          onClose={() => setSelectedRefundPayment(null)}
          payment={selectedRefundPayment}
        />
      )}

      {selectedCommissionOrder && (
        <ViewCommissionDetailModal
          isOpen={Boolean(selectedCommissionOrder)}
          onClose={() => setSelectedCommissionOrder(null)}
          order={selectedCommissionOrder}
        />
      )}

      {selectedTradeInDetail && (
        <ViewTradeInDetailModal
          isOpen={Boolean(selectedTradeInDetail)}
          onClose={() => setSelectedTradeInDetail(null)}
          tradeIn={selectedTradeInDetail}
        />
      )}
    </div>
  );
};

export default PaymentsPage;
