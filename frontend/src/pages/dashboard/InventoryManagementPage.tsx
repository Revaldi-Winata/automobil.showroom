import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { vehicleApi, procurementApi } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { FleetTab } from './inventory/FleetTab';
import { ProcurementsTab } from './inventory/ProcurementsTab';
import { MasterDataTab } from './inventory/MasterDataTab';
import { NewProcurementModal } from './inventory/NewProcurementModal';
import {
  Boxes,
  Truck,
  Wrench,
  ShieldCheck,
  Plus,
  Car,
  Layers,
} from 'lucide-react';

export const InventoryManagementPage: React.FC = () => {
  const { t } = useLanguage();
  const { role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab State
  const activeTab = searchParams.get('tab') || 'fleet';
  const handleTabChange = (val: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', val);
      return next;
    });
  };

  // Fleet Filter States
  const [fleetSearch, setFleetSearch] = useState('');
  const [fleetStatusFilter, setFleetStatusFilter] = useState<string>('ALL');
  const [fleetConditionFilter, setFleetConditionFilter] = useState<string>('ALL');
  const [fleetPlatePolicyFilter, setFleetPlatePolicyFilter] = useState<string>('ALL');

  // Modal State
  const [newProcurementOpen, setNewProcurementOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      setNewProcurementOpen(true);
    }
  }, [searchParams]);

  // Fetch Fleet Vehicles
  const { data: vehiclesData, isLoading: isVehiclesLoading } = useQuery({
    queryKey: ['admin-vehicles', fleetSearch, fleetStatusFilter, fleetConditionFilter, fleetPlatePolicyFilter],
    queryFn: () =>
      vehicleApi.getVehicles({
        search: fleetSearch || undefined,
        status: fleetStatusFilter === 'ALL' ? undefined : (fleetStatusFilter as any),
        conditionType: fleetConditionFilter === 'ALL' ? undefined : (fleetConditionFilter as any),
        platePolicy: fleetPlatePolicyFilter === 'ALL' ? undefined : fleetPlatePolicyFilter,
        limit: 100,
      }),
  });

  // Fetch Procurements for Telemetry Counts
  const { data: procurementsData } = useQuery({
    queryKey: ['procurements-list'],
    queryFn: () => procurementApi.getProcurements({ limit: 100 }),
  });

  // Fetch Master Variants & Brands
  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  const { data: brandsData } = useQuery({
    queryKey: ['brands-list'],
    queryFn: () => vehicleApi.getBrands(),
  });

  const vehicles = vehiclesData?.data?.items || [];
  const procurements = procurementsData?.data || [];
  const variants = variantsData?.data || [];
  const brands = brandsData?.data || [];

  // Metrics
  const readyUnitsCount = vehicles.filter((v) => v.status === 'AVAILABLE').length;
  const inStagingCount = procurements.filter(
    (p: any) => p.stage !== 'APPROVED' && p.stage !== 'REJECTED' && p.stage !== 'CANCELLED'
  ).length;
  const waitingInspectionCount = procurements.filter(
    (p: any) => p.stage === 'PRE_ADMIN_VERIFIED' || p.stage === 'ARRIVED_IN_BAY' || p.stage === 'IN_INSPECTION'
  ).length;
  const pendingApprovalCount = procurements.filter((p: any) => p.stage === 'PENDING_APPROVAL').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="font-mono text-[10px] uppercase border-zinc-300 dark:border-zinc-700">
              Modul 01 – Vehicle Inventory & Inbound Staging
            </Badge>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <Boxes className="h-6 w-6 text-zinc-700 dark:text-zinc-300" />
            {t('inventory.title')}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t('inventory.subtitle')}
          </p>
        </div>

        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
          <Button
            onClick={() => setNewProcurementOpen(true)}
            size="sm"
            className="rounded-[12px] h-9 text-xs font-semibold gap-1.5 self-start sm:self-auto bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 shadow-xs"
          >
            <Plus className="h-4 w-4" />
            Daftarkan Manifes Pengadaan
          </Button>
        )}
      </div>

      {/* KPI Telemetry Bento Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Ready Units */}
        <div className="bg-white dark:bg-[#18181B] p-4 rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>Stok Ready Showroom</span>
            <Car className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-mono">
            {readyUnitsCount}
          </div>
          <p className="text-[11px] text-zinc-400">Unit berstatus AVAILABLE siap jual</p>
        </div>

        {/* Card 2: In Staging */}
        <div className="bg-white dark:bg-[#18181B] p-4 rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>Dalam Pengadaan</span>
            <Truck className="h-4 w-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-mono">
            {inStagingCount}
          </div>
          <p className="text-[11px] text-zinc-400">Tiket aktif di alur staging</p>
        </div>

        {/* Card 3: Waiting Inspection */}
        <div className="bg-white dark:bg-[#18181B] p-4 rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>Perlu Uji Fisik 150-Titik</span>
            <Wrench className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-mono">
            {waitingInspectionCount}
          </div>
          <p className="text-[11px] text-zinc-400">Menunggu teknisi lapangan</p>
        </div>

        {/* Card 4: Pending Manager Gate */}
        <div className="bg-white dark:bg-[#18181B] p-4 rounded-[20px] border border-zinc-200/80 dark:border-zinc-800 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-zinc-500 text-xs">
            <span>Menunggu Approval Manajer</span>
            <ShieldCheck className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black tracking-tight text-zinc-900 dark:text-zinc-50 font-mono">
            {pendingApprovalCount}
          </div>
          <p className="text-[11px] text-zinc-400">Two-Man Rule final gatekeeper</p>
        </div>
      </div>

      {/* Main Tab Controller */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <TabsList className="bg-zinc-200/60 dark:bg-zinc-800/60 p-1 rounded-[14px] h-auto flex flex-wrap gap-1">
          <TabsTrigger
            value="fleet"
            className="rounded-[10px] text-xs font-semibold px-4 py-2 gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-900 data-[state=active]:shadow-xs"
          >
            <Car className="h-3.5 w-3.5" />
            {t('inventory.tabFleet')}
            <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono">
              {vehicles.length}
            </Badge>
          </TabsTrigger>

          <TabsTrigger
            value="procurements"
            className="rounded-[10px] text-xs font-semibold px-4 py-2 gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-900 data-[state=active]:shadow-xs"
          >
            <Truck className="h-3.5 w-3.5" />
            {t('inventory.tabProcurements')}
            {inStagingCount > 0 && (
              <Badge className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono bg-sky-600 text-white">
                {inStagingCount}
              </Badge>
            )}
          </TabsTrigger>

          <TabsTrigger
            value="master"
            className="rounded-[10px] text-xs font-semibold px-4 py-2 gap-1.5 data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-900 data-[state=active]:shadow-xs"
          >
            <Layers className="h-3.5 w-3.5" />
            {t('inventory.tabMaster')}
            <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono">
              {variants.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Showroom Fleet */}
        {activeTab === 'fleet' && (
          <FleetTab
            vehicles={vehicles}
            isLoading={isVehiclesLoading}
            role={role}
            search={fleetSearch}
            setSearch={setFleetSearch}
            statusFilter={fleetStatusFilter}
            setStatusFilter={setFleetStatusFilter}
            conditionFilter={fleetConditionFilter}
            setConditionFilter={setFleetConditionFilter}
            platePolicyFilter={fleetPlatePolicyFilter}
            setPlatePolicyFilter={setFleetPlatePolicyFilter}
          />
        )}

        {/* Tab 2: Inbound Procurements (Two-Man Rule) */}
        {activeTab === 'procurements' && (
          <ProcurementsTab
            role={role}
            onOpenNewModal={() => setNewProcurementOpen(true)}
            variants={variants}
          />
        )}

        {/* Tab 3: Master Models & Variants */}
        {activeTab === 'master' && (
          <MasterDataTab
            variants={variants}
            brands={brands}
          />
        )}
      </Tabs>

      {/* New Procurement Modal Dialog */}
      <NewProcurementModal
        open={newProcurementOpen}
        onOpenChange={setNewProcurementOpen}
        variants={variants}
      />
    </div>
  );
};
