import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useAuth } from '../../context/AuthContext';
import { reportsApi, DashboardOverviewData } from '../../services/api';
import { UnauthorizedView } from '../../layouts/components/UnauthorizedView';
import { CustomerOverviewPage } from './customer/CustomerOverviewPage';
import { DashboardHeader } from '../../components/dashboard/DashboardHeader';
import { DashboardErrorState, DashboardLoadingSkeleton } from '../../components/dashboard/DashboardStateViews';
import { ManagementOverview } from '../../components/dashboard/roles/ManagementOverview';
import { AdminOverview } from '../../components/dashboard/roles/AdminOverview';
import { SalesManagerOverview } from '../../components/dashboard/roles/SalesManagerOverview';
import { SalesOverview } from '../../components/dashboard/roles/SalesOverview';
import { InventoryOverview } from '../../components/dashboard/roles/InventoryOverview';
import { FinanceOverview } from '../../components/dashboard/roles/FinanceOverview';
import { WorkshopOverview } from '../../components/dashboard/roles/WorkshopOverview';
import { SparePartOverview } from '../../components/dashboard/roles/SparePartOverview';

const ROLE_VIEWS: Record<string, React.FC<{ data: DashboardOverviewData }>> = {
  MANAGEMENT: ManagementOverview,
  ADMIN: AdminOverview,
  SALES_MANAGER: SalesManagerOverview,
  SALES: SalesOverview,
  INVENTORY_STAFF: InventoryOverview,
  FINANCE_STAFF: FinanceOverview,
  WORKSHOP_STAFF: WorkshopOverview,
  SPARE_PART_STAFF: SparePartOverview,
};

export const DashboardOverviewPage: React.FC = () => {
  const { user, role } = useAuth();

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['dashboard-overview', role],
    queryFn: reportsApi.getDashboard,
    enabled: Boolean(role && role !== 'CUSTOMER'),
  });

  if (role === 'CUSTOMER') {
    return <CustomerOverviewPage />;
  }

  const httpStatus = (error as AxiosError | null)?.response?.status;
  if (isError && httpStatus === 403) {
    return <UnauthorizedView />;
  }

  const payload = data?.data;
  const RoleView = payload?.role ? ROLE_VIEWS[payload.role] : undefined;

  return (
    <div className="space-y-6">
      <DashboardHeader
        userName={user?.fullName}
        role={role ?? undefined}
        isFetching={isFetching}
        onRefresh={() => refetch()}
      />
      {isLoading ? (
        <DashboardLoadingSkeleton />
      ) : isError ? (
        <DashboardErrorState statusCode={httpStatus} onRetry={() => refetch()} />
      ) : payload && RoleView ? (
        <RoleView data={payload} />
      ) : null}
    </div>
  );
};

export default DashboardOverviewPage;
