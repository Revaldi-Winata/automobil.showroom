import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/card';
import type {
  CrmFunnelStageItem,
  CrmChannelBreakdownItem,
  CrmActivityTrendItem,
} from '../../types/crm';

interface CrmAnalyticsChartsProps {
  funnelData: CrmFunnelStageItem[];
  channelData: CrmChannelBreakdownItem[];
  activityTrends: CrmActivityTrendItem[];
}

const CHANNEL_COLORS = [
  '#FF8000',
  '#78716C',
  '#1C1917',
  '#A8A29E',
  '#D97706',
  '#57534E',
  '#F59E0B',
  '#44403C',
  '#E7E5E4',
];

const FUNNEL_COLORS = [
  '#A8A29E',
  '#78716C',
  '#57534E',
  '#F59E0B',
  '#FFB032',
  '#FF8000',
  '#10B981',
  '#EF4444',
];

const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  borderColor: '#E7E5E4',
  borderRadius: '12px',
  color: '#1C1917',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(28, 25, 23, 0.08)',
};

export const CrmAnalyticsCharts: React.FC<CrmAnalyticsChartsProps> = ({
  funnelData,
  channelData,
  activityTrends,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader className="pb-3 border-b border-stone-200">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center justify-between gap-2">
            <span>Funnel Konversi Tahapan Penjualan</span>
            <span className="text-xs font-normal text-muted-foreground">
              Volume Prospek
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={funnelData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 40, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E7E5E4"
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#78716C' }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#1C1917' }}
                  width={100}
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  formatter={(value) => [`${String(value ?? 0)} Prospek`, 'Volume']}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell
                      key={`funnel-cell-${entry.stage}`}
                      fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 border-b border-stone-200">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center justify-between gap-2">
            <span>Efektivitas Sumber Saluran</span>
            <span className="text-xs font-normal text-muted-foreground">
              Pangsa Prospek
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {channelData.length === 0 ? (
            <p className="text-xs text-muted-foreground py-10 text-center">
              Belum ada data saluran pada periode ini.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {channelData.map((entry, index) => (
                      <Cell
                        key={`channel-cell-${entry.channelKey}`}
                        fill={CHANNEL_COLORS[index % CHANNEL_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    formatter={(value, name, item) => {
                      const payload = item?.payload as
                        | CrmChannelBreakdownItem
                        | undefined;
                      const pct = payload?.percentage ?? 0;
                      const conv = payload?.conversionRate ?? 0;
                      return [
                        `${String(value ?? 0)} prospek (${pct}%) - Konversi: ${conv}%`,
                        String(name ?? ''),
                      ];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="pb-3 border-b border-stone-200">
          <CardTitle className="text-base font-semibold tracking-tight flex items-center justify-between gap-2">
            <span>Tren Rencana vs Realisasi Follow-Up (7 Hari Terakhir)</span>
            <span className="text-xs font-normal text-muted-foreground">
              Disiplin Sales Rep
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={activityTrends}
                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716C' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#78716C' }}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="planned"
                  name="Direncanakan"
                  stroke="#78716C"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Terealisasi (Selesai)"
                  stroke="#FF8000"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
