import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Package } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';

interface CategoryValuationItem {
  id?: number;
  categoryId?: number;
  name?: string;
  categoryName?: string;
  totalValuation?: number;
  totalValue?: number;
  totalUnits?: number;
}

interface CategoryValuationChartProps {
  categories: CategoryValuationItem[];
}

export const CategoryValuationChart: React.FC<CategoryValuationChartProps> = ({ categories }) => {
  const chartTokens = [
    'hsl(var(--primary))',
    'hsl(var(--chart-2, 220 70% 50%))',
    'hsl(var(--chart-3, 150 60% 40%))',
    'hsl(var(--chart-4, 280 65% 60%))',
    'hsl(var(--chart-5, 30 80% 55%))',
  ];

  const data = (categories || []).map((cat, idx) => ({
    name: cat.categoryName || cat.name || `Kategori #${idx + 1}`,
    value: Number(cat.totalValue ?? cat.totalValuation ?? 0),
    units: Number(cat.totalUnits ?? 0),
    colorToken: chartTokens[idx % chartTokens.length],
  }));

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <Card className="shadow-xs">
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle className="text-sm font-bold">Valuasi per Kategori</CardTitle>
          <CardDescription className="text-xs">
            Distribusi total nilai persediaan suku cadang
          </CardDescription>
        </div>
        <Package className="w-4 h-4 text-muted-foreground" />
      </CardHeader>
      <CardContent className="pt-2">
        <div className="h-64">
          {data.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
              Belum ada data persediaan kategori.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={10}
                  tickFormatter={(v) => `${(v / 1000000).toFixed(0)} Jt`}
                />
                <Tooltip
                  formatter={(val: any) => [formatRupiah(Number(val)), 'Valuasi']}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'hsl(var(--foreground))',
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.colorToken} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
