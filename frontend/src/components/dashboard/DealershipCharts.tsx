import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Skeleton } from '../ui/skeleton';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { fetchChartData, KpiReportData, FALLBACK_CHART_DATA } from '../../lib/api';

interface ChartRevenueItem {
  month: string;
  revenue: number;
  target: number;
  units: number;
  formattedRevenue?: string;
  formattedTarget?: string;
}

const DEFAULT_REVENUE_DATA: ChartRevenueItem[] = [
  { month: 'May', revenue: 2.8, target: 2.5, units: 190, formattedRevenue: '€2.80M' },
  { month: 'Jun', revenue: 3.2, target: 2.8, units: 230, formattedRevenue: '€3.20M' },
  { month: 'Jul', revenue: 3.6, target: 3.0, units: 270, formattedRevenue: '€3.60M' },
  { month: 'Aug', revenue: 4.1, target: 3.4, units: 310, formattedRevenue: '€4.10M' },
  { month: 'Sep', revenue: 4.5, target: 3.8, units: 325, formattedRevenue: '€4.50M' },
  { month: 'Oct', revenue: 4.82, target: 4.0, units: 342, formattedRevenue: '€4.82M' },
];

const DEFAULT_BRANCH_DATA = [
  { branch: 'BSD', delivered: 78, quota: 90, ev: 48 },
  { branch: 'SCBD', delivered: 64, quota: 70, ev: 42 },
  { branch: 'PIK 2', delivered: 52, quota: 60, ev: 34 },
  { branch: 'Surabaya', delivered: 44, quota: 55, ev: 26 },
  { branch: 'Bandung', delivered: 36, quota: 45, ev: 20 },
];

// Theme-adaptive custom tooltip component matching DESIGN.md tokens
const CustomChartTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface dark:bg-surface-dark p-3 rounded-[14px] border border-zinc-200 dark:border-zinc-800 shadow-tinted-xl text-xs space-y-1.5 min-w-[140px] animate-in fade-in-50 zoom-in-95">
        <p className="font-bold text-zinc-900 dark:text-zinc-100">{label}</p>
        <div className="space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || entry.fill }}
                />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                {entry.value} {typeof entry.value === 'number' && entry.value > 10 ? 'Units' : '€M'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

interface DealershipChartsProps {
  data?: KpiReportData;
  isLoading?: boolean;
}

export const DealershipCharts: React.FC<DealershipChartsProps> = ({
  data: propData,
  isLoading: propLoading,
}) => {
  const { isDark } = useTheme();
  const { t } = useLanguage();

  const { data: queriedData, isLoading: queryLoading } = useQuery<KpiReportData>({
    queryKey: ['kpiChart'],
    queryFn: fetchChartData,
    staleTime: 60 * 1000,
    placeholderData: FALLBACK_CHART_DATA,
  });

  const chartData = propData || queriedData || FALLBACK_CHART_DATA;
  const isLoading = propLoading ?? queryLoading;

  const gridStroke = isDark ? '#27272a' : '#e4e4e7';
  const tickFill = isDark ? '#a1a1aa' : '#71717a';

  // Format AreaChart revenue data from live backend
  const revenueTrendData =
    chartData.revenueTrend && chartData.revenueTrend.length > 0
      ? chartData.revenueTrend.map((item) => {
          // Normalize value if in IDR billions (> 100,000) or millions
          const rev =
            item.revenue > 100000
              ? +(item.revenue / 1000000000).toFixed(2)
              : +item.revenue.toFixed(2);
          const tgt =
            item.target > 100000
              ? +(item.target / 1000000000).toFixed(2)
              : +item.target.toFixed(2);
          return {
            month: item.month.split(' ')[0],
            revenue: rev,
            target: tgt,
            units: item.orderCount || 10,
            formattedRevenue: item.formattedRevenue,
            formattedTarget: item.formattedTarget,
          };
        })
      : DEFAULT_REVENUE_DATA;

  // Format BarChart fleet / branch data from live backend
  const branchFleetData =
    chartData.branchFleet && chartData.branchFleet.length > 0
      ? chartData.branchFleet.map((item) => {
          const shortName = item.branch.split(' ')[0];
          return {
            branch: shortName,
            delivered: item.activeFleet ?? item.available ?? 40,
            quota: item.totalFleet ?? item.capacity ?? 50,
            ev: item.available ?? 20,
            utilizationRate: item.utilizationRate,
          };
        })
      : DEFAULT_BRANCH_DATA;

  const latestTrend = revenueTrendData[revenueTrendData.length - 1];
  const headlineRevenue = latestTrend?.formattedRevenue || `€${latestTrend?.revenue || '4.82'}M`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Monthly Revenue & SPK Trend Diagram (AreaChart) */}
      <Card className="p-6 rounded-[24px] space-y-4 shadow-tinted-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Telemetry 01
              </span>
              <Badge variant="positive" className="text-[10px] font-mono">
                +38% vs Target
              </Badge>
            </div>
            <h3 className="text-base font-bold tracking-tight mt-1">
              {t('dashboard.monthlyRevenue', 'Monthly Gross Revenue')} & Pacing (€M)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Trailing 6-month closing velocity vs target ceiling
            </p>
          </div>
          <div className="text-right">
            {isLoading ? (
              <Skeleton className="h-8 w-24 ml-auto" />
            ) : (
              <span className="text-2xl font-bold font-mono tracking-tight block">
                {headlineRevenue}
              </span>
            )}
            <span className="text-[10px] font-mono text-emerald-500 flex items-center gap-1 justify-end">
              <TrendingUp className="w-3 h-3" /> All-Time High
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {isLoading ? (
            <div className="h-full w-full flex flex-col justify-end gap-3 pb-4">
              <Skeleton className="h-44 w-full rounded-[14px]" />
              <div className="flex justify-between">
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="targetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? '#52525b' : '#a1a1aa'} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={isDark ? '#52525b' : '#a1a1aa'} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} opacity={0.6} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <RechartsTooltip content={<CustomChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revenueGrad)"
                  name={t('dashboard.monthlyRevenue', 'Gross Revenue')}
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  stroke={isDark ? '#71717a' : '#a1a1aa'}
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fillOpacity={1}
                  fill="url(#targetGrad)"
                  name="Target Quota"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* 2. Redesigned Monochrome & Accent Bar Chart (Telemetry 02) */}
      <Card className="p-6 rounded-[24px] space-y-4 shadow-tinted-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Telemetry 02
              </span>
              <Badge variant="secondary" className="rounded-[8px] text-[10px] font-mono">
                Multi-Branch Stock
              </Badge>
            </div>
            <h3 className="text-base font-bold tracking-tight mt-1">
              Showroom Sales & Branch Quota (Units)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Delivered SPK units vs monthly branch allocation
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Delivered SPK
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-700" /> Branch Quota
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {isLoading ? (
            <div className="h-full w-full flex flex-col justify-end gap-3 pb-4">
              <Skeleton className="h-44 w-full rounded-[14px]" />
              <div className="flex justify-between">
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-4 w-12" />
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={branchFleetData}
                barGap={6}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} opacity={0.6} vertical={false} />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: tickFill }} axisLine={false} tickLine={false} />
                <RechartsTooltip content={<CustomChartTooltip />} />
                <Bar
                  dataKey="delivered"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  barSize={16}
                  name="Delivered SPK"
                />
                <Bar
                  dataKey="quota"
                  fill={isDark ? '#3f3f46' : '#d4d4d8'}
                  radius={[6, 6, 0, 0]}
                  barSize={16}
                  name="Branch Quota"
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
};
