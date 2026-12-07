import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Settings2 } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financingApi } from '../../../services/api';
import { Button } from '../../../components/ui/button';
import { CreateFinancingModal } from '../../../components/finance/CreateFinancingModal';
import { FinancingDetailModal } from '../../../components/finance/FinancingDetailModal';
import { FinancingFilterBar } from '../../../components/finance/FinancingFilterBar';
import { FinancingKpiCards } from '../../../components/finance/FinancingKpiCards';
import { FinancingTable } from '../../../components/finance/FinancingTable';
import { ManageLeasingProvidersModal } from '../../../components/finance/ManageLeasingProvidersModal';
import { UpdateFinancingStatusModal } from '../../../components/finance/UpdateFinancingStatusModal';

export const FinancingPage: React.FC = () => {
  const { user } = useAuth();

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isManageProvidersOpen, setIsManageProvidersOpen] = useState(false);
  const [selectedDetailApp, setSelectedDetailApp] = useState<any>(null);
  const [selectedUpdateApp, setSelectedUpdateApp] = useState<any>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const handleStatusChange = (val: string) => {
    setStatusFilter(val);
    setCurrentPage(1);
  };

  const handleResetFilter = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const {
    data: financingData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['financing-applications', statusFilter, debouncedSearch, currentPage],
    queryFn: () =>
      financingApi.getApplications({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        search: debouncedSearch || undefined,
        page: currentPage,
        perPage: 15,
      }),
  });

  const items = financingData?.data?.items || [];
  const meta = financingData?.data?.meta || {
    currentPage: 1,
    lastPage: 1,
    perPage: 15,
    total: items.length,
  };
  const summary = financingData?.data?.summary || {
    total: 0,
    inProgress: 0,
    approved: 0,
    disbursed: 0,
  };

  const canManageFinance =
    user?.role === 'FINANCE_STAFF' ||
    user?.role === 'ADMIN' ||
    user?.role === 'MANAGEMENT';

  const hasActiveFilter = debouncedSearch.length > 0 || statusFilter !== 'ALL';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Aplikasi Leasing
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Kelola pengajuan kredit kendaraan ke mitra leasing, penerbitan PO, hingga pencairan dana pokok ke rekening dealer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManageFinance && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsManageProvidersOpen(true)}
            >
              <Settings2 className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
              <span>Kelola Mitra Leasing</span>
            </Button>
          )}
          <Button type="button" onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-1.5" strokeWidth={1.75} />
            <span>Ajukan Leasing</span>
          </Button>
        </div>
      </div>

      <FinancingKpiCards
        total={summary.total}
        inProgress={summary.inProgress}
        approved={summary.approved}
        disbursed={summary.disbursed}
      />

      <FinancingFilterBar
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        statusFilter={statusFilter}
        onStatusChange={handleStatusChange}
        hasActiveFilter={hasActiveFilter}
        onResetFilter={handleResetFilter}
      />

      <FinancingTable
        items={items}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        hasActiveFilter={hasActiveFilter}
        onResetFilter={handleResetFilter}
        canUpdateStatus={canManageFinance}
        currentPage={meta.currentPage}
        lastPage={meta.lastPage}
        totalItems={meta.total}
        onPageChange={setCurrentPage}
        onViewDetail={setSelectedDetailApp}
        onUpdateStatus={setSelectedUpdateApp}
      />

      <CreateFinancingModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
      />

      <ManageLeasingProvidersModal
        isOpen={isManageProvidersOpen}
        onClose={() => setIsManageProvidersOpen(false)}
      />

      {selectedDetailApp && (
        <FinancingDetailModal
          isOpen={!!selectedDetailApp}
          onClose={() => setSelectedDetailApp(null)}
          application={selectedDetailApp}
        />
      )}

      {selectedUpdateApp && (
        <UpdateFinancingStatusModal
          isOpen={!!selectedUpdateApp}
          onClose={() => setSelectedUpdateApp(null)}
          application={selectedUpdateApp}
        />
      )}
    </div>
  );
};

export default FinancingPage;
