import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { DashboardKpiItem, KpiFormat } from '../../services/api';

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function formatKpiValue(value: number, format: KpiFormat): string {
  if (format === 'currency') {
    return currencyFormatter.format(value);
  }
  if (format === 'unit') {
    return `${value.toLocaleString('id-ID')} Unit`;
  }
  return value.toLocaleString('id-ID');
}

interface DashboardKpiGridProps {
  kpis: DashboardKpiItem[];
  icons: Record<string, LucideIcon>;
  fallbackIcon: LucideIcon;
}

export const DashboardKpiGrid: React.FC<DashboardKpiGridProps> = ({
  kpis,
  icons,
  fallbackIcon: FallbackIcon,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((item) => {
        const Icon = icons[item.key] || FallbackIcon;
        const formattedValue = formatKpiValue(item.value, item.format);

        return (
          <Card key={item.key} className="rounded-xl border border-border bg-card">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </span>
                <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </div>
              </div>
              <div className="space-y-1">
                <p
                  className="text-2xl font-semibold font-mono tabular-nums text-foreground truncate"
                  title={formattedValue}
                >
                  {formattedValue}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.subtext}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
