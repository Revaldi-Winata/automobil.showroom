import React from 'react';
import { useAuth } from '../../../context/AuthContext';
import { AdvancedExportDialog } from '../../../components/common/AdvancedExportDialog';
import { useQuery } from '@tanstack/react-query';
import { sparePartsApi } from '@/services/api';
import { AnalyticsMetricCards } from '@/components/spareparts/AnalyticsMetricCards';
import { CategoryValuationChart } from '@/components/spareparts/CategoryValuationChart';
import { FastMovingPartsTable } from '@/components/spareparts/FastMovingPartsTable';

export const SparePartsAnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const { data: analyticsRes, isLoading } = useQuery({
    queryKey: ['spare-parts-analytics'],
    queryFn: () => sparePartsApi.getAnalytics(),
  });

  const payload = analyticsRes?.data || {};
  const metrics = payload.metrics || {
    totalValuation: payload.totalValuation || 0,
    totalSkus: payload.totalSkus || 0,
    totalUnits: payload.totalUnits || 0,
    lowStockCount: payload.lowStockCount || 0,
  };

  const totalValuation = Number(metrics.totalValuation || payload.totalValuation || 0);
  const totalSkus = Number(metrics.totalSkus || payload.totalSkus || 0);
  const totalUnits = Number(metrics.totalUnits || payload.totalUnits || 0);
  const lowStockCount = Number(metrics.lowStockCount || payload.lowStockCount || 0);

  const todayRevenue = Number(payload.todayOtcRevenue || 0);
  const todayOtcCount = Number(payload.todayOtcCount || 0);
  const todayRestockCount = Number(payload.todayRestockCount || 0);

  const categoryValuations = Array.isArray(payload.categoryValuations) ? payload.categoryValuations : [];
  const fastMovingParts = Array.isArray(payload.fastMovingParts) ? payload.fastMovingParts : [];
  const criticalStockParts = Array.isArray(payload.criticalStockParts) ? payload.criticalStockParts : [];

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Analitik Stok
          </h1>
          <p className="text-sm text-muted-foreground">
            Valuasi aset inventaris gudang dealer, pemantauan transaksi kasir harian, distribusi kategori, dan deteksi stok kritis.
          </p>
        </div>
        <AdvancedExportDialog
          title="Export Spare Parts Analytics"
          endpoint="/spare-parts/analytics/export"
          allowedRoles={['ADMIN', 'SPARE_PART_STAFF', 'MANAGEMENT']}
          userRole={user?.role}
          filterFields={[
            {
              key: 'stock_status',
              label: 'Status Stok',
              type: 'select',
              options: [
                { value: 'low_stock', label: 'Stok Kritis / Rendah' },
                { value: 'normal', label: 'Stok Aman' },
              ],
            },
          ]}
          sections={[
            { key: 'metrics', label: 'Inventory KPIs', description: 'Total SKU, unit, valuasi, & OTC harian' },
            { key: 'category_valuations', label: 'Category Valuations', description: 'Valuasi & stok per kategori' },
            { key: 'fast_moving', label: 'Fast-Moving Parts', description: 'Suku cadang dengan konsumsi tertinggi' },
            { key: 'critical_stock', label: 'Critical / Low Stock', description: 'Daftar stok di bawah batas minimum' },
          ]}
        />
      </div>

      <AnalyticsMetricCards
        totalValuation={totalValuation}
        totalSkus={totalSkus}
        totalUnits={totalUnits}
        lowStockCount={lowStockCount}
        todayRevenue={todayRevenue}
        todayOtcCount={todayOtcCount}
        todayRestockCount={todayRestockCount}
      />

      <CategoryValuationChart categories={categoryValuations} />

      <FastMovingPartsTable
        fastMoving={fastMovingParts}
        criticalStock={criticalStockParts}
      />
    </div>
  );
};
