import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { sparePartsApi } from '../../../services/api';
import { Badge } from '../../../components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table';
import {
  Boxes,
  Package,
  AlertTriangle,
  Coins,
  Receipt,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export const SparePartsAnalyticsPage: React.FC = () => {
  const { data: analyticsRes } = useQuery({
    queryKey: ['spare-parts-analytics'],
    queryFn: () => sparePartsApi.getAnalytics(),
  });

  const { data: lowStockRes } = useQuery({
    queryKey: ['spare-parts-low-stock-analytics'],
    queryFn: () => sparePartsApi.getLowStockAlerts(),
  });

  const analytics = analyticsRes?.data || {
    totalValuation: 0,
    totalSkus: 0,
    totalUnits: 0,
    lowStockCount: 0,
    todayOtcCount: 0,
    todayOtcRevenue: 0,
    todayRestockCount: 0,
    categoryValuations: [],
    fastMovingParts: [],
  };

  const lowStockList = Array.isArray(lowStockRes?.data) ? lowStockRes.data : [];

  const categoryChartData = (analytics.categoryValuations || []).map((cat: any, idx: number) => {
    const palette = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];
    return {
      name: cat.name,
      value: Number(cat.totalValuation) || 0,
      units: cat.totalUnits,
      color: palette[idx % palette.length],
    };
  });

  const fastMovingData = (analytics.fastMovingParts || []).map((item: any) => ({
    name: item.sparePart?.name || item.spare_part?.name || `Part #${item.spare_part_id}`,
    Terpakai: Number(item.total_consumed) || 0,
  }));

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="space-y-5 font-sans">
      {/* Header Bar */}
      <div>
        <h1 className="text-lg md:text-xl font-bold tracking-tight text-foreground">
          Dashboard Analitik
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5 max-w-2xl leading-relaxed">
          Ringkasan nilai persediaan, penjualan harian (Kasir Sparepart), pergerakan stok, dan peringatan stok menipis.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Nilai Aset Stok</span>
              <div className="h-7 w-7 rounded-[8px] bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Coins className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl font-bold font-mono text-foreground mt-2">
              {formatRupiah(Number(analytics.totalValuation || 0))}
            </div>
            <span className="text-[11px] text-muted-foreground block mt-0.5">
              Total nilai stok tersedia
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Total Item & Unit</span>
              <div className="h-7 w-7 rounded-[8px] bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Boxes className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl font-bold font-mono text-foreground mt-2">
              {analytics.totalSkus || 0} Jenis
            </div>
            <span className="text-[11px] text-blue-600 font-medium block mt-0.5">
              {analytics.totalUnits || 0} unit fisik di gudang
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Nota Hari Ini</span>
              <div className="h-7 w-7 rounded-[8px] bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <Receipt className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl font-bold font-mono text-foreground mt-2">
              {formatRupiah(Number(analytics.todayOtcRevenue || 0))}
            </div>
            <span className="text-[11px] text-muted-foreground block mt-0.5">
              {analytics.todayOtcCount || 0} nota tercatat • {analytics.todayRestockCount || 0} masuk
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Stok Menipis</span>
              <div className="h-7 w-7 rounded-[8px] bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl font-bold font-mono text-rose-600 mt-2">
              {analytics.lowStockCount || lowStockList.length || 0} Item
            </div>
            <span className="text-[11px] text-rose-600 font-medium block mt-0.5">
              Di bawah batas minimum
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="rounded-[14px] border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm font-bold">Valuasi per Kategori</CardTitle>
              <CardDescription className="text-xs">Nilai stok tiap kategori</CardDescription>
            </div>
            <Package className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56 flex items-center justify-center">
              {categoryChartData.length === 0 ? (
                <div className="text-center text-xs text-muted-foreground">
                  Belum ada data persediaan.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {categoryChartData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: any) => formatRupiah(Number(val))}
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: 'hsl(var(--foreground))',
                      }}
                    />
                    <Legend verticalAlign="bottom" height={32} wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 rounded-[14px] border-border/80 shadow-xs">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm font-bold">Barang Paling Sering Keluar</CardTitle>
              <CardDescription className="text-xs">Pemakaian SPK bengkel & penjualan nota counter</CardDescription>
            </div>
            <Zap className="w-4 h-4 text-amber-500" />
          </CardHeader>
          <CardContent className="p-4 pt-2">
            <div className="h-56">
              {fastMovingData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  Belum ada data barang keluar.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fastMovingData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} interval={0} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: 'hsl(var(--foreground))',
                      }}
                    />
                    <Bar dataKey="Terpakai" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Table */}
      <Card className="rounded-[14px] border-border/80 shadow-xs overflow-hidden">
        <CardHeader className="p-4 pb-3 border-b border-border/60 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <div>
              <CardTitle className="text-sm font-bold">Daftar Barang Perlu Restock</CardTitle>
              <CardDescription className="text-xs">Stok fisik saat ini berada di bawah batas minimum</CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="text-xs font-mono text-rose-600 border-rose-300 bg-rose-50">
            {lowStockList.length} Item
          </Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Kode Part</TableHead>
                <TableHead>Nama Suku Cadang</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="w-32 text-center">Sisa Stok</TableHead>
                <TableHead className="w-28 text-center">Batas Min</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lowStockList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-emerald-600 font-medium">
                    Semua persediaan suku cadang berada di atas batas aman.
                  </TableCell>
                </TableRow>
              ) : (
                lowStockList.map((part: any) => (
                  <TableRow key={part.id}>
                    <TableCell className="font-mono font-semibold text-foreground">
                      {part.part_number || part.partNumber}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">{part.name}</TableCell>
                    <TableCell className="text-muted-foreground">{part.category?.name || '-'}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200 font-mono font-bold">
                        {part.stock_quantity ?? part.stockQuantity} {part.unit_of_measure || part.unitOfMeasure}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center font-mono text-muted-foreground">
                      {part.min_stock_threshold ?? part.minStockThreshold}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default SparePartsAnalyticsPage;
