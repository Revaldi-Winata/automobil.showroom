import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { crmApi, userApi } from '../../../services/api';
import { useAuth } from '../../../context/AuthContext';
import { UnauthorizedView } from '../../../layouts/components/UnauthorizedView';
import { CrmAnalyticsToolbar } from '../../../components/crm/CrmAnalyticsToolbar';
import { CrmAnalyticsStateView } from '../../../components/crm/CrmAnalyticsStateView';
import { CrmAnalyticsKpiGrid } from '../../../components/crm/CrmAnalyticsKpiGrid';
import { CrmAnalyticsInsightsSection } from '../../../components/crm/CrmAnalyticsInsightsSection';
import { CrmAnalyticsCharts } from '../../../components/crm/CrmAnalyticsCharts';
import { AdvancedExportDialog } from '../../../components/common/AdvancedExportDialog';
import type {
  CrmAnalyticsPeriod,
  CrmAnalyticsResponseData,
  CrmSalesRepOption,
} from '../../../types/crm';

interface UsersApiResponse {
  data?: {
    items?: Array<{
      id: number;
      fullName?: string;
      full_name?: string;
      name?: string;
      role: string;
    }>;
  };
}

interface AnalyticsApiResponse {
  success: boolean;
  statusCode: number;
  data: CrmAnalyticsResponseData;
}

interface ApiErrorPayload {
  message?: string;
}

export const CrmAnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useAuth();

  const [period, setPeriod] = useState<CrmAnalyticsPeriod>('month');
  const [selectedSalesRep, setSelectedSalesRep] = useState<string>('ALL');

  const canFilterSales =
    role === 'ADMIN' || role === 'SALES_MANAGER' || role === 'MANAGEMENT';
  const isFiltered = period !== 'month' || selectedSalesRep !== 'ALL';

  const handleResetFilters = () => {
    setPeriod('month');
    setSelectedSalesRep('ALL');
  };

  const { data: usersData, isError: isUsersError } = useQuery<UsersApiResponse>({
    queryKey: ['sales-reps-analytics'],
    queryFn: () => userApi.getUsers({ limit: 100 }),
    enabled: canFilterSales,
    retry: false,
  });

  const salesReps: CrmSalesRepOption[] = (usersData?.data?.items ?? [])
    .filter((u) => u.role === 'SALES')
    .map((u) => ({
      id: u.id,
      fullName: u.fullName ?? u.full_name ?? u.name ?? `Sales #${u.id}`,
    }));

  const salesIdParam =
    selectedSalesRep !== 'ALL' && selectedSalesRep !== ''
      ? Number(selectedSalesRep)
      : undefined;

  const {
    data: analyticsData,
    isLoading,
    isFetching,
    isError,
    isSuccess,
    error,
    refetch,
  } = useQuery<AnalyticsApiResponse, AxiosError<ApiErrorPayload>>({
    queryKey: ['crm-analytics-data', period, salesIdParam],
    queryFn: () => crmApi.getAnalytics(period, salesIdParam),
    placeholderData: (prev) => prev,
  });

  const errorStatus = error?.response?.status;

  useEffect(() => {
    if (isError && errorStatus === 401) {
      navigate('/login', { replace: true });
    }
  }, [isError, errorStatus, navigate]);

  if (isError && errorStatus === 403) {
    return <UnauthorizedView />;
  }

  const payload = analyticsData?.data;
  const isEmpty =
    isSuccess &&
    payload !== undefined &&
    payload.metrics.totalLeads === 0 &&
    payload.metrics.totalFollowUps === 0;

  return (
    <div className="space-y-6 pb-12 max-w-7xl mx-auto">
      <div className="border-b border-stone-200 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Rekap &amp; Analisis CRM
          </h1>
          <p className="text-sm text-muted-foreground">
            Rekapitulasi data prospek, visualisasi konversi, dan prioritas tindak
            lanjut showroom
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CrmAnalyticsToolbar
          period={period}
          onPeriodChange={setPeriod}
          selectedSalesRep={selectedSalesRep}
          onSalesRepChange={setSelectedSalesRep}
          salesReps={salesReps}
          canFilterSales={canFilterSales}
          isUsersError={isUsersError}
          isFiltered={isFiltered}
          onResetFilters={handleResetFilters}
        />
        <AdvancedExportDialog
          title="Export CRM Analytics"
          endpoint="/crm/analytics/export"
          allowedRoles={['ADMIN', 'SALES_MANAGER', 'MANAGEMENT']}
          userRole={role ?? undefined}
          filterFields={[
            {
              key: 'salesId',
              label: 'Filter Sales / PIC',
              type: 'select',
              options: salesReps.map((rep) => ({
                value: String(rep.id),
                label: rep.name,
              })),
            },
          ]}
          sections={[
            { key: 'overview', label: 'Overview KPIs', description: 'Ringkasan metrik utama CRM' },
            { key: 'funnel', label: 'Pipeline Funnel', description: 'Distribusi status lead' },
            { key: 'sources', label: 'Lead Sources & Channels', description: 'Performa kanal pemasaran' },
            { key: 'sales_performance', label: 'Sales Performance', description: 'Peringkat dan konversi tim sales' },
            { key: 'predictions', label: 'ML Predictions & Insights', description: 'Prediksi dan rekomendasi AI' },
          ]}
        />
      </div>

      {isLoading ? (
        <CrmAnalyticsStateView mode="loading" />
      ) : isError ? (
        <CrmAnalyticsStateView
          mode="error"
          errorMessage={error?.response?.data?.message}
          onRetry={() => refetch()}
        />
      ) : isEmpty ? (
        <CrmAnalyticsStateView
          mode="empty"
          isFiltered={isFiltered}
          onResetFilters={handleResetFilters}
        />
      ) : payload ? (
        <div
          className={
            isFetching
              ? 'space-y-6 opacity-70 transition-opacity pointer-events-none'
              : 'space-y-6'
          }
        >
          <CrmAnalyticsKpiGrid metrics={payload.metrics} period={period} />
          <CrmAnalyticsInsightsSection
            insights={payload.insights}
            onSelectLead={(leadId) =>
              navigate(`/dashboard/crm/pipeline/${leadId}`)
            }
          />
          <CrmAnalyticsCharts
            funnelData={payload.funnelData}
            channelData={payload.channelData}
            activityTrends={payload.activityTrends}
          />
        </div>
      ) : null}
    </div>
  );
};
