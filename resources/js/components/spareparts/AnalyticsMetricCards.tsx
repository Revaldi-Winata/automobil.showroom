import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Coins, Boxes, Receipt, AlertTriangle } from 'lucide-react';

interface AnalyticsMetricCardsProps {
  totalValuation: number;
  totalSkus: number;
  totalUnits: number;
  lowStockCount: number;
  todayRevenue: number;
  todayOtcCount: number;
  todayRestockCount: number;
}

export const AnalyticsMetricCards: React.FC<AnalyticsMetricCardsProps> = ({
  totalValuation,
  totalSkus,
  totalUnits,
  lowStockCount,
  todayRevenue,
  todayOtcCount,
  todayRestockCount,
}) => {
  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <Card className="shadow-xs">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Nilai Aset Stok</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <Coins className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-foreground mt-2">
            {formatRupiah(totalValuation)}
          </div>
          <span className="text-xs text-muted-foreground block mt-0.5">
            Total nilai valuasi inventaris
          </span>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total SKU & Unit</span>
            <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
              <Boxes className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-foreground mt-2">
            {totalSkus} Jenis
          </div>
          <span className="text-xs text-muted-foreground font-medium tabular-nums block mt-0.5">
            {totalUnits} unit fisik di gudang
          </span>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Nota Kasir Hari Ini</span>
            <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center">
              <Receipt className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-foreground mt-2">
            {formatRupiah(todayRevenue)}
          </div>
          <span className="text-xs text-muted-foreground tabular-nums block mt-0.5">
            {todayOtcCount} nota • {todayRestockCount} restock masuk
          </span>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Stok Menipis & Kritis</span>
            <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.75} />
            </div>
          </div>
          <div className="text-xl font-semibold font-mono tabular-nums text-rose-600 mt-2">
            {lowStockCount} Item
          </div>
          <span className="text-xs text-rose-600 font-medium block mt-0.5">
            Di bawah batas minimum aman
          </span>
        </CardContent>
      </Card>
    </div>
  );
};
