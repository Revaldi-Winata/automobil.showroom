import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { FleetTab } from './FleetTab';
import {
  Car,
  CheckCircle2,
  Clock,
  DollarSign,
  Boxes,
} from 'lucide-react';

export const StockPage: React.FC = () => {
  const { role } = useAuth();

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<string>('ALL');
  const [platePolicyFilter, setPlatePolicyFilter] = useState<string>('ALL');

  // Fetch Vehicles
  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ['admin-vehicles', search, statusFilter, conditionFilter, platePolicyFilter],
    queryFn: () =>
      vehicleApi.getVehicles({
        search: search.trim() || undefined,
        status: statusFilter === 'ALL' ? undefined : (statusFilter as any),
        conditionType: conditionFilter === 'ALL' ? undefined : (conditionFilter as any),
        platePolicy: platePolicyFilter === 'ALL' ? undefined : platePolicyFilter,
        limit: 100,
      }),
  });

  const vehicles = vehiclesData?.data?.items || [];

  // Telemetry Counts
  const availableCount = vehicles.filter((v: any) => v.status === 'AVAILABLE').length;
  const reservedCount = vehicles.filter((v: any) => v.status === 'RESERVED').length;
  const soldCount = vehicles.filter((v: any) => v.status === 'SOLD').length;
  const totalCount = vehicles.length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Boxes className="h-6 w-6 text-primary" />
            <span>Stok Mobil Showroom</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitoring seluruh unit kendaraan fisik: siap jual (Available), ter-booking (Reserved), dan terjual (Sold).
          </p>
        </div>
      </div>

      {/* 4 Focused KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Siap Jual (Available)</span>
            <div className="h-8 w-8 rounded-[10px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{availableCount}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Unit aktif di lantai showroom</span>
        </div>

        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Ter-Booking (SPK)</span>
            <div className="h-8 w-8 rounded-[10px] bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{reservedCount}</div>
          <span className="text-[11px] text-amber-600 font-medium">Terkunci tanda jadi konsumen</span>
        </div>

        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Unit Terjual (Sold)</span>
            <div className="h-8 w-8 rounded-[10px] bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{soldCount}</div>
          <span className="text-[11px] text-muted-foreground">Menunggu proses serah terima</span>
        </div>

        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Keseluruhan</span>
            <div className="h-8 w-8 rounded-[10px] bg-primary/10 text-primary flex items-center justify-center">
              <Car className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{totalCount}</div>
          <span className="text-[11px] text-muted-foreground">Total unit terdata di sistem</span>
        </div>
      </div>

      {/* Filter and Fleet Table Component */}
      <FleetTab
        vehicles={vehicles}
        isLoading={isLoading}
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
