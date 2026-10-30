import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { procurementApi, vehicleApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { ProcurementsTab } from './ProcurementsTab';
import { NewProcurementModal } from './NewProcurementModal';
import { Button } from '../../../components/ui/button';
import {
  FileText,
  Plus,
  Truck,
  CheckCircle2,
  Clock,
} from 'lucide-react';

export const ProcurementPage: React.FC = () => {
  const { role } = useAuth();
  const [newModalOpen, setNewModalOpen] = useState(false);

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

  // Telemetry Counts
  const draftCount = procurements.filter((p: any) => p.stage === 'PRE_ADMIN_DRAFT').length;
  const verifiedCount = procurements.filter((p: any) => p.stage === 'PRE_ADMIN_VERIFIED').length;
  const inPipelineCount = procurements.filter((p: any) => p.stage !== 'APPROVED' && p.stage !== 'REJECTED').length;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            <span>Pengadaan Unit (Inbound Procurement)</span>
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ruang kerja administrasi kantor: pendaftaran DO unit baru pabrikan, intake mobil bekas, dan audit berkas legalitas awal.
          </p>
        </div>

        {(role === 'ADMIN' || role === 'INVENTORY_STAFF') && (
          <Button
            onClick={() => setNewModalOpen(true)}
            size="sm"
            className="rounded-[12px] h-9 text-xs font-semibold gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>+ Daftarkan Manifes Pengadaan</span>
          </Button>
        )}
      </div>

      {/* 3 Focused KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Aktif di Alur Pengadaan</span>
            <div className="h-8 w-8 rounded-[10px] bg-primary/10 text-primary flex items-center justify-center">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{inPipelineCount}</div>
          <span className="text-[11px] text-muted-foreground">Unit dalam proses intake & verifikasi</span>
        </div>

        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Perlu Audit Dokumen Awal</span>
            <div className="h-8 w-8 rounded-[10px] bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{draftCount}</div>
          <span className="text-[11px] text-amber-600 font-medium">Status PRE_ADMIN_DRAFT</span>
        </div>

        <div className="p-4 rounded-[18px] bg-card border border-border/70 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Dokumen Terverifikasi</span>
            <div className="h-8 w-8 rounded-[10px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground mt-2">{verifiedCount}</div>
          <span className="text-[11px] text-emerald-600 font-medium">Siap untuk uji fisik lapangan</span>
        </div>
      </div>

      {/* Procurement Table Component */}
      <ProcurementsTab
        role={role}
        variants={variants}
        onOpenNewModal={() => setNewModalOpen(true)}
      />

      {/* New Procurement Modal Dialog */}
      <NewProcurementModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        variants={variants}
      />
    </div>
  );
};
export default ProcurementPage;
