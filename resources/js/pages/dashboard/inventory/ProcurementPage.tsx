import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { procurementApi, vehicleApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { ProcurementsTab } from './ProcurementsTab';
import { Button } from '../../../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../../components/ui/dropdown-menu';
import {
  Plus,
  Truck,
  CheckCircle2,
  Clock,
  ChevronDown,
  Car,
  RefreshCw,
  Handshake,
  Factory,
} from 'lucide-react';

export const ProcurementPage: React.FC = () => {
  const { role } = useAuth();
  const navigate = useNavigate();

  // Fetch Procurements
  const { data: procurementsData } = useQuery({
    queryKey: ['procurements-list'],
    queryFn: () => procurementApi.getProcurements({ limit: 100 }),
  });

  // Fetch Variants for Modal
  const { data: variantsData } = useQuery({
    queryKey: ['variants-list'],
    queryFn: () => vehicleApi.getVariants(),
  });

  const procurements = procurementsData?.data || [];
  const variants = variantsData?.data || [];

  // Telemetry Counts (berbasis status menu independen, bukan stage tunggal)
  const draftCount = procurements.filter((p: any) => (p.adminStatus ?? 'DRAFT') === 'DRAFT').length;
  const completeAdminCount = procurements.filter((p: any) => p.adminStatus === 'COMPLETE').length;
  const inPipelineCount = procurements.filter((p: any) => (p.approvalStatus ?? p.stage) !== 'APPROVED' && (p.approvalStatus ?? p.stage) !== 'REJECTED').length;

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Pengadaan Unit
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pendaftaran pengadaan unit baru, bekas, trade-in, dan titip jual beserta kelengkapan administrasi kendaraan.
          </p>
        </div>

        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                className="rounded-lg h-9 text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Pengadaan Unit</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-80" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-lg p-1 bg-white border-border/80 shadow-md">
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=BRAND_NEW_FACTORY')}
                className="px-2.5 py-1.5 min-h-[28px] text-xs rounded-md cursor-pointer gap-2"
              >
                <Factory className="h-3.5 w-3.5 text-zinc-700" />
                <span>Unit Baru (Pabrik / ATPM)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=USED_DIRECT_BUY')}
                className="px-2.5 py-1.5 min-h-[28px] text-xs rounded-md cursor-pointer gap-2"
              >
                <Car className="h-3.5 w-3.5 text-emerald-700" />
                <span>Unit Bekas (Beli Putus)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=USED_TRADE_IN')}
                className="px-2.5 py-1.5 min-h-[28px] text-xs rounded-md cursor-pointer gap-2"
              >
                <RefreshCw className="h-3.5 w-3.5 text-amber-700" />
                <span>Trade-In (Tukar Tambah)</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate('/dashboard/inventory/procurement/new?type=CONSIGNMENT')}
                className="px-2.5 py-1.5 min-h-[28px] text-xs rounded-md cursor-pointer gap-2"
              >
                <Handshake className="h-3.5 w-3.5 text-blue-700" />
                <span>Titip Jual (Konsinyasi)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* 3 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-[14px] bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Aktif di Proses Pengadaan</span>
            <div className="h-8 w-8 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground mt-2">{inPipelineCount}</div>
          <span className="text-[11px] text-muted-foreground">Unit belum masuk stok showroom</span>
        </div>

        <div className="p-4 rounded-[14px] bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Administrasi Draft</span>
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground mt-2">{draftCount}</div>
          <span className="text-[11px] text-amber-700 font-medium">Perlu dilengkapi berkasnya</span>
        </div>

        <div className="p-4 rounded-[14px] bg-card border border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Administrasi Lengkap</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono text-foreground mt-2">{completeAdminCount}</div>
          <span className="text-[11px] text-emerald-700 font-medium">Data & berkas kendaraan terverifikasi</span>
        </div>
      </div>

      {/* Procurement Table Component */}
      <ProcurementsTab
        role={role}
        variants={variants}
      />
    </div>
  );
};
export default ProcurementPage;
