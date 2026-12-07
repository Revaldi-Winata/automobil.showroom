import React from 'react';
import { Car, ClipboardCheck, Lock, ShieldCheck, Truck } from 'lucide-react';
import { DashboardOverviewData } from '../../../services/api';
import { RoleOverviewShell } from './RoleOverviewShell';

export const InventoryOverview: React.FC<{ data: DashboardOverviewData }> = ({ data }) => (
  <RoleOverviewShell
    data={data}
    kpiIcons={{
      available_vehicles: Car,
      reserved_vehicles: Lock,
      ongoing_procurements: Truck,
      pending_inspections: ClipboardCheck,
    }}
    fallbackIcon={Car}
    primaryTitle="Antrean Inspeksi & Pengadaan"
    quickLinks={[
      { label: 'Stok Mobil', href: '/dashboard/inventory/stock', icon: Car },
      { label: 'Inspeksi Kendaraan', href: '/dashboard/inventory/inspections', icon: ClipboardCheck },
      { label: 'Pengadaan Unit', href: '/dashboard/inventory/procurement', icon: Truck },
      { label: 'Persetujuan Masuk', href: '/dashboard/inventory/approvals', icon: ShieldCheck },
    ]}
  />
);
