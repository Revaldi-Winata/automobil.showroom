import React from 'react';
import { Car, Inbox, ShieldCheck, Users } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const AdminOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      active_users: Users,
      available_vehicles: Car,
      pending_approvals: ShieldCheck,
      active_web_chats: Inbox,
    }}
    fallbackIcon={Users}
    primaryTitle="Ringkasan Pengguna Per Role"
    secondaryTitle="Aktivitas Operasional Terbaru"
    quickLinks={[
      { label: 'Manajemen Staf & Akses', href: '/dashboard/users', icon: Users },
      { label: 'Persetujuan Masuk', href: '/dashboard/inventory/approvals', icon: ShieldCheck },
      { label: 'Stok Mobil', href: '/dashboard/inventory/stock', icon: Car },
      { label: 'Pesan Masuk Web', href: '/dashboard/web-messages', icon: Inbox },
    ]}
  />
);
