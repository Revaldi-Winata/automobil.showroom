import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../ui/button';
import { UserRole } from '../../types/auth';

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator Sistem',
  MANAGEMENT: 'Direksi & Manajemen',
  SALES_MANAGER: 'Sales Manager',
  SALES: 'Sales Executive',
  INVENTORY_STAFF: 'Staf Inventaris & Showroom',
  FINANCE_STAFF: 'Staf Keuangan & Kasir',
  WORKSHOP_STAFF: 'Service Advisor & Bengkel',
  SPARE_PART_STAFF: 'Staf Gudang Suku Cadang',
  CUSTOMER: 'Pelanggan',
};

interface DashboardHeaderProps {
  userName?: string;
  role?: UserRole;
  isFetching: boolean;
  onRefresh: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  userName,
  role,
  isFetching,
  onRefresh,
}) => {
  const roleLabel = role ? ROLE_LABELS[role] ?? role : 'Staf Operasional';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          {userName || 'Pengguna'} &middot; {roleLabel}
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={isFetching}
        onClick={onRefresh}
        className="w-fit"
      >
        <RefreshCw
          className={`h-4 w-4 mr-1.5 ${isFetching ? 'animate-spin' : ''}`}
          strokeWidth={1.75}
        />
        <span>Muat Ulang</span>
      </Button>
    </div>
  );
};
