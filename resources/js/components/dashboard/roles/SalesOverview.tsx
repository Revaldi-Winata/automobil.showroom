import React from 'react';
import { CalendarCheck, KeyRound, Receipt, TrendingUp } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const SalesOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      my_leads: TrendingUp,
      today_followups: CalendarCheck,
      today_test_drives: KeyRound,
      my_monthly_spk: Receipt,
    }}
    fallbackIcon={TrendingUp}
    primaryTitle="Follow-Up Prioritas Hari Ini"
    secondaryTitle="Prospek Terbaru Saya"
    quickLinks={[
      { label: 'Aktivitas & Follow-Up', href: '/dashboard/crm/activities', icon: CalendarCheck },
      { label: 'Pipeline CRM', href: '/dashboard/crm/pipeline', icon: TrendingUp },
      { label: 'SPK Saya', href: '/dashboard/sales/orders', icon: Receipt },
      { label: 'Jadwal Test Drive', href: '/dashboard/test-drives', icon: KeyRound },
    ]}
  />
);
