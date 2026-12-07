import React from 'react';
import { AlertTriangle, Banknote, BarChart3, Boxes, RefreshCw } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const SparePartOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      active_sku: Boxes,
      low_stock_alerts: AlertTriangle,
      today_inbound_movements: RefreshCw,
      today_otc_sales: Banknote,
    }}
    fallbackIcon={Boxes}
    primaryTitle="Daftar Suku Cadang Stok Menipis"
    quickLinks={[
      { label: 'Stok Suku Cadang', href: '/dashboard/spare-parts/inventory', icon: Boxes },
      { label: 'Mutasi Stok', href: '/dashboard/spare-parts/stock-movements', icon: RefreshCw },
      { label: 'Analitik Stok', href: '/dashboard/spare-parts/analytics', icon: BarChart3 },
    ]}
  />
);
