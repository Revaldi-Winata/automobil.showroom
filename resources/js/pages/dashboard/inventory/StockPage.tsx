import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { FleetTab } from './FleetTab';
import {
  Car,
  CheckCircle2,
  Clock,
  DollarSign,
} from 'lucide-react';

export const StockPage: React.FC = () => {
  const { role } = useAuth();

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [platePolicyFilter, setPlatePolicyFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, conditionFilter, platePolicyFilter]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setConditionFilter('ALL');
    setPlatePolicyFilter('ALL');
    setPage(1);
  };

  // Fetch Vehicles (server-side pagination + KPI summary)
  const { data: vehiclesData, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-vehicles', page, debouncedSearch, statusFilter, conditionFilter, platePolicyFilter],
    queryFn: () =>
      vehicleApi.getVehicles({
        page,
        limit: 15,
        search: debouncedSearch.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : (statusFilter as any),
        conditionType: conditionFilter === 'ALL' ? undefined : (conditionFilter as any),
        platePolicy: platePolicyFilter === 'ALL' ? undefined : platePolicyFilter,
      }),
  });

  const vehicles = vehiclesData?.data?.items || [];
  const meta = vehiclesData?.data?.meta || { total: 0, page: 1, limit: 15, totalPages: 1 };
  const summary = vehiclesData?.data?.summary || { total: 0, available: 0, reserved: 0, sold: 0 };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Stok Mobil
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Monitoring seluruh unit kendaraan fisik: siap jual (Available), ter-booking (Reserved), dan terjual (Sold).
          </p>
        </div>
      </div>

      {/* 4 Focused KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Siap Jual (Available)</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.available}</div>
          )}
          <span className="text-xs text-emerald-600 font-medium">Unit aktif di lantai showroom</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Ter-Booking (SPK)</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.reserved}</div>
          )}
          <span className="text-xs text-amber-600 font-medium">Terkunci tanda jadi konsumen</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Unit Terjual (Sold)</span>
            <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <DollarSign className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.sold}</div>
          )}
          <span className="text-xs text-muted-foreground">Menunggu proses serah terima</span>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Keseluruhan</span>
            <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center">
              <Car className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          {isLoading ? (
            <div className="h-7 w-14 bg-stone-100 animate-pulse rounded mt-2" />
          ) : (
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">{summary.total}</div>
          )}
          <span className="text-xs text-muted-foreground">Total unit terdata di sistem</span>
        </div>
      </div>

      {/* Filter and Fleet Table Component */}
      <FleetTab
        vehicles={vehicles}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => refetch()}
        onResetFilters={handleResetFilters}
        meta={meta}
        onPageChange={setPage}
        role={role}
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        conditionFilter={conditionFilter}
        setConditionFilter={setConditionFilter}
        platePolicyFilter={platePolicyFilter}
        setPlatePolicyFilter={setPlatePolicyFilter}
      />
    </div>
  );
};
export default StockPage;
