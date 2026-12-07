import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { tradeInApi } from '../../services/api';
import { Button } from '../ui/button';
import { TradeInKpiCards } from './TradeInKpiCards';
import { TradeInFilterBar } from './TradeInFilterBar';
import { TradeInTable } from './TradeInTable';
import { CreateTradeInModal } from './CreateTradeInModal';
import { ApproveTradeInModal } from './ApproveTradeInModal';
import { ViewTradeInDetailModal } from './ViewTradeInDetailModal';

export const TradeInTabPanel: React.FC = () => {
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [isCreateTradeInOpen, setIsCreateTradeInOpen] = useState(false);
  const [selectedInspectTradeIn, setSelectedInspectTradeIn] = useState<any>(null);
  const [selectedApproveTradeIn, setSelectedApproveTradeIn] = useState<any>(null);
  const [selectedViewTradeIn, setSelectedViewTradeIn] = useState<any>(null);

  const canWrite = user?.role === 'FINANCE_STAFF' || user?.role === 'ADMIN';
  const canApprove = user?.role === 'MANAGEMENT' || user?.role === 'ADMIN';

  const {
    data: tradeInData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['trade-in-list', currentPage, searchQuery, statusFilter],
    queryFn: () =>
      tradeInApi.getAppraisals({
        page: currentPage,
        limit: 10,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: searchQuery.trim() || undefined,
      }),
  });

  const payload = tradeInData?.data;
  const items: any[] = Array.isArray(payload) ? payload : payload?.items || [];
  const meta = payload?.meta || {
    currentPage,
    perPage: 10,
    total: payload?.total ?? items.length,
    lastPage: 1,
  };
  const summary = payload?.summary || {
    total: Number(meta.total || items.length),
    pendingInspection: items.filter((tr: any) => tr.status === 'PENDING_INSPECTION').length,
    appraised: items.filter((tr: any) => tr.status === 'APPRAISED').length,
    accepted: items.filter((tr: any) => tr.status === 'ACCEPTED').length,
  };

  const hasActiveFilter = searchQuery.trim() !== '' || statusFilter !== 'ALL';

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-card border border-border p-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Inspeksi &amp; Valuasi Tukar Tambah (Trade-In)
          </h2>
          <p className="text-xs text-muted-foreground">
            Kelola permohonan taksiran mobil lama konsumen sebagai pengurang tagihan SPK dan pengadaan unit bekas Modul 01.
          </p>
        </div>

        {canWrite && (
          <Button
            type="button"
            onClick={() => {
              setSelectedInspectTradeIn(null);
              setIsCreateTradeInOpen(true);
            }}
            className="rounded-lg shrink-0"
          >
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Input Appraisal Baru</span>
          </Button>
        )}
      </div>

      <TradeInKpiCards
        total={Number(summary.total ?? 0)}
        pendingInspection={Number(summary.pendingInspection ?? 0)}
        appraised={Number(summary.appraised ?? 0)}
        accepted={Number(summary.accepted ?? 0)}
      />

      <TradeInFilterBar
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
        hasActiveFilter={hasActiveFilter}
        onResetFilter={handleResetFilters}
      />

      <TradeInTable
        items={items}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        hasActiveFilter={hasActiveFilter}
        onResetFilter={handleResetFilters}
        canWrite={canWrite}
        canApprove={canApprove}
        currentPage={Number(meta.currentPage || currentPage)}
        lastPage={Number(meta.lastPage || 1)}
        totalItems={Number(meta.total ?? items.length)}
        onPageChange={(page) => setCurrentPage(page)}
        onViewDetail={(tr) => setSelectedViewTradeIn(tr)}
        onInspect={(tr) => {
          setSelectedInspectTradeIn(tr);
          setIsCreateTradeInOpen(true);
        }}
        onApprove={(tr) => setSelectedApproveTradeIn(tr)}
      />

      <CreateTradeInModal
        isOpen={isCreateTradeInOpen}
        onClose={() => {
          setIsCreateTradeInOpen(false);
          setSelectedInspectTradeIn(null);
        }}
        initialTradeIn={selectedInspectTradeIn}
      />

      {selectedApproveTradeIn && (
        <ApproveTradeInModal
          isOpen={Boolean(selectedApproveTradeIn)}
          onClose={() => setSelectedApproveTradeIn(null)}
          tradeIn={selectedApproveTradeIn}
        />
      )}

      {selectedViewTradeIn && (
        <ViewTradeInDetailModal
          isOpen={Boolean(selectedViewTradeIn)}
          onClose={() => setSelectedViewTradeIn(null)}
          tradeIn={selectedViewTradeIn}
          onOpenApprove={(tr) => setSelectedApproveTradeIn(tr)}
        />
      )}
    </div>
  );
};
