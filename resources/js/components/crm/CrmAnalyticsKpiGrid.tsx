import React from 'react';
import {
  Users,
  Target,
  DollarSign,
  TrendingUp,
  CalendarCheck,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type { CrmAnalyticsMetrics, CrmAnalyticsPeriod } from '../../types/crm';

interface CrmAnalyticsKpiGridProps {
  metrics: CrmAnalyticsMetrics;
  period: CrmAnalyticsPeriod;
}

const formatPipelineCurrency = (val: number): string => {
  if (!val || val <= 0) return 'Rp 0';
  if (val >= 1_000_000_000) {
    return `Rp ${(val / 1e9).toFixed(2).replace('.', ',')} M`;
  }
  if (val >= 1_000_000) {
    return `Rp ${Math.round(val / 1e6)} Jt`;
  }
  return `Rp ${val.toLocaleString('id-ID')}`;
};

const getPeriodLabel = (period: CrmAnalyticsPeriod): string => {
  switch (period) {
    case 'today':
      return 'Masuk hari ini';
    case 'week':
      return '7 hari terakhir';
    case 'month':
      return '30 hari terakhir';
    default:
      return 'Sepanjang waktu';
  }
};

export const CrmAnalyticsKpiGrid: React.FC<CrmAnalyticsKpiGridProps> = ({
  metrics,
  period,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Total Prospek
          </CardTitle>
          <Users className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
            {metrics.totalLeads}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {getPeriodLabel(period)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Pipeline Aktif
          </CardTitle>
          <Target className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
            {metrics.activeLeads}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Sedang dalam negosiasi / booking
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Potensi Nilai OTR
          </CardTitle>
          <DollarSign className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground truncate">
            {formatPipelineCurrency(metrics.pipelineValue)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Estimasi unit diminati
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Rasio Konversi
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
            {metrics.conversionRate}%
          </div>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            {metrics.soldCount} Terjual vs {metrics.lostCount} Gagal
          </p>
        </CardContent>
      </Card>

      <Card className="sm:col-span-2 lg:col-span-1">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-medium text-muted-foreground">
            Penyelesaian Kontak
          </CardTitle>
          <CalendarCheck className="h-4 w-4 text-flush-orange-600" strokeWidth={1.75} />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-semibold font-mono tabular-nums text-foreground">
            {metrics.completionRate}%
          </div>
          <p className="text-xs text-muted-foreground mt-1 tabular-nums">
            {metrics.completedFollowUps} dari {metrics.totalFollowUps} follow-up
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
