import React from 'react';
import {
  BarChart3,
  CalendarCheck,
  ClipboardCheck,
  FileText,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const WorkshopOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      active_work_orders: Wrench,
      pending_reservations: CalendarCheck,
      pending_estimations: FileText,
      completed_today: ClipboardCheck,
    }}
    fallbackIcon={Wrench}
    primaryTitle="Antrean Bengkel & Pit Aktif"
    quickLinks={[
      { label: 'Antrean Work Order', href: '/dashboard/workshop/orders', icon: ClipboardCheck },
      { label: 'Tiket Intake Baru', href: '/dashboard/workshop/intake/new', icon: Wrench },
      { label: 'Manajemen Mekanik', href: '/dashboard/workshop/mechanics', icon: Users },
      { label: 'Analitik Bengkel', href: '/dashboard/workshop/analytics', icon: BarChart3 },
    ]}
  />
);
