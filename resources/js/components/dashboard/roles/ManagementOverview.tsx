import React from 'react';
import {
  Banknote,
  BarChart3,
  BrainCircuit,
  Car,
  ShieldCheck,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const ManagementOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      verified_revenue: Banknote,
      available_vehicles: Car,
      pending_approvals: ShieldCheck,
      active_work_orders: Wrench,
    }}
    fallbackIcon={Banknote}
    primaryTitle="Transaksi Penjualan Terbaru"
    secondaryTitle="Antrean Persetujuan Masuk"
    quickLinks={[
      { label: 'Rekap & Analisis CRM', href: '/dashboard/crm/analytics', icon: BrainCircuit },
      { label: 'Analitik Kasir', href: '/dashboard/finance/analytics', icon: TrendingUp },
      { label: 'Analitik Bengkel', href: '/dashboard/workshop/analytics', icon: Wrench },
      { label: 'Analitik Stok', href: '/dashboard/spare-parts/analytics', icon: BarChart3 },
    ]}
  />
);
