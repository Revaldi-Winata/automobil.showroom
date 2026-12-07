import React from 'react';
import {
  BrainCircuit,
  FileText,
  KeyRound,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const SalesManagerOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      active_leads: TrendingUp,
      pending_quotations: FileText,
      scheduled_test_drives: KeyRound,
      monthly_spk: Receipt,
    }}
    fallbackIcon={TrendingUp}
    primaryTitle="Prospek Terbaru Belum Ditugaskan"
    quickLinks={[
      { label: 'Pipeline CRM', href: '/dashboard/crm/pipeline', icon: TrendingUp },
      { label: 'Rekap & Analisis CRM', href: '/dashboard/crm/analytics', icon: BrainCircuit },
      { label: 'Penawaran', href: '/dashboard/sales/quotations', icon: FileText },
      { label: 'Jadwal Test Drive', href: '/dashboard/test-drives', icon: KeyRound },
    ]}
  />
);
