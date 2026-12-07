import React from 'react';
import { Banknote, Building2, Receipt, TrendingUp, Wrench } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const FinanceOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      pending_payments: Receipt,
      today_verified_cash: Banknote,
      active_leasing: Building2,
      unpaid_spk: TrendingUp,
    }}
    fallbackIcon={Banknote}
    primaryTitle="Pembayaran Menunggu Verifikasi"
    quickLinks={[
      { label: 'Kasir & Pembayaran', href: '/dashboard/finance/payments', icon: Receipt },
      { label: 'Kasir Bengkel', href: '/dashboard/finance/workshop-cashier', icon: Wrench },
      { label: 'Aplikasi Leasing', href: '/dashboard/finance/financing', icon: Building2 },
      { label: 'Analitik Kasir', href: '/dashboard/finance/analytics', icon: TrendingUp },
    ]}
  />
);
