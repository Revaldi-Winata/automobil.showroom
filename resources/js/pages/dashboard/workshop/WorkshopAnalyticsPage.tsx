import React, { useState, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { AdvancedExportDialog } from '../../../components/common/AdvancedExportDialog';
import { useQuery } from '@tanstack/react-query';
import { workshopApi } from '../../../services/api';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../../components/ui/card';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import {
  Coins,
  CheckCircle2,
  TrendingUp,
  Car,
  ClipboardCheck,
  Clock,
  Ticket,
  XCircle,
  ShieldCheck,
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

export const WorkshopAnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [showAllMechanics, setShowAllMechanics] = useState(false);

  const { data: summaryRes } = useQuery({
    queryKey: ['workshop-summary-analytics'],
    queryFn: () => workshopApi.getSummary(),
  });

  const { data: analyticsRes } = useQuery({
    queryKey: ['workshop-analytics-deep'],
    queryFn: () => workshopApi.getAnalytics(),
  });

  const summary = summaryRes?.data || {
    inQueueCount: 0,
    diagnosingCount: 0,
    inProgressCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    totalActive: 0,
    totalMechanics: 0,
    availableMechanics: 0,
    onDutyMechanics: 0,
    totalKpiPoints: 0,
    warrantyClaimsCount: 0,
    totalLaborRevenue: 0,
    totalPartsRevenue: 0,
    totalRevenue: 0,
  };

  const analytics = analyticsRes?.data || {
    statusBreakdown: {},
    serviceTypeBreakdown: {},
    mechanicsPerformance: [],
    monthlyRevenue: [],
  };

  const serviceTypeData = [
    {
      name: 'Servis Berkala / Rutin',
      value: analytics.serviceTypeBreakdown?.GENERAL_SERVICE_EXTERNAL || 0,
      color: 'rgb(16, 185, 129)',
    },
    {
      name: 'Klaim Garansi Showroom',
      value: analytics.serviceTypeBreakdown?.AFTERSALES_SHOWROOM || 0,
      color: 'rgb(59, 130, 246)',
    },
    {
      name: 'Rekondisi Unit Internal',
      value: analytics.serviceTypeBreakdown?.INTERNAL_RECONDITION || 0,
      color: 'rgb(245, 158, 11)',
    },
  ];

  const mechanicPerfData = useMemo(() => {
    const mapped = (analytics.mechanicsPerformance || []).map((m: any) => ({
      name: m.name,
      Selesai: Number(m.completed_count || 0),
      Aktif: Number(m.active_count || 0),
      total: Number(m.completed_count || 0) + Number(m.active_count || 0),
    }));
    return mapped.sort((a: any, b: any) => b.total - a.total);
  }, [analytics.mechanicsPerformance]);

  const displayedPerfData = useMemo(
    () => (showAllMechanics ? mechanicPerfData : mechanicPerfData.slice(0, 8)),
    [mechanicPerfData, showAllMechanics]
  );

  const chartDynamicHeight = Math.max(220, displayedPerfData.length * 40);

  const formatRupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(value || 0);

  return (
    <div className="space-y-5 font-sans">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Analitik Bengkel
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
            Ringkasan alur antrean servis, kategori layanan bengkel, serta pendapatan jasa dan suku cadang.
          </p>
        </div>
        <AdvancedExportDialog
          title="Export Workshop Analytics"
          endpoint="/workshop/analytics/export"
          allowedRoles={['ADMIN', 'WORKSHOP_STAFF', 'MANAGEMENT']}
          userRole={user?.role}
          filterFields={[
            {
              key: 'service_type',
              label: 'Kategori Layanan',
              type: 'select',
              options: [
                { value: 'AFTERSALES_SHOWROOM', label: 'Aftersales Showroom' },
                { value: 'GENERAL_SERVICE_EXTERNAL', label: 'Servis Umum Eksternal' },
                { value: 'INTERNAL_RECONDITION', label: 'Rekondisi Internal' },
              ],
            },
          ]}
          sections={[
            { key: 'status_breakdown', label: 'Work Order Status', description: 'Distribusi status antrean bengkel' },
            { key: 'service_types', label: 'Service Types', description: 'Breakdown kategori layanan servis' },
            { key: 'mechanics_performance', label: 'Mechanics Performance', description: 'KPI dan produktivitas mekanik' },
            { key: 'monthly_revenue', label: 'Monthly Revenue', description: 'Pendapatan jasa & suku cadang bulanan' },
          ]}
        />
      </div>

      {/* 1. Ringkasan Metrik Utama */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Servis Selesai</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">
              {summary.completedCount ?? 0} Unit
            </div>
            <span className="text-xs text-emerald-600 font-medium tabular-nums block mt-0.5">
              {summary.totalActive ?? 0} unit sedang diproses aktif
            </span>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Klaim Garansi Showroom</span>
              <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">
              {summary.warrantyClaimsCount ?? 0} Unit
            </div>
            <span className="text-xs text-muted-foreground tabular-nums block mt-0.5">
              {summary.pendingReservationsCount ?? 0} reservasi online menunggu
            </span>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Pendapatan Jasa</span>
              <div className="h-8 w-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center">
                <Coins className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">
              {formatRupiah(summary.totalLaborRevenue)}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums block mt-0.5">
              {summary.warrantyClaimsCount ?? 0} klaim garansi showroom
            </span>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Total Omset Bengkel</span>
              <div className="h-8 w-8 rounded-lg bg-flush-orange-50 text-flush-orange-600 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" strokeWidth={1.75} />
              </div>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-foreground mt-2">
              {formatRupiah(summary.totalRevenue)}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums block mt-0.5">
              Part: {formatRupiah(summary.totalPartsRevenue)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* 2. Ringkasan Alur Kerja Bengkel (Status Pipeline) */}
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">Ringkasan Tahapan Servis Saat Ini</CardTitle>
          <CardDescription className="text-xs">
            Distribusi status kendaraan dari pengambilan antrean hingga penyelesaian pembayaran di kasir
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-2">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
            <div className="p-3 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ticket className="w-4 h-4 text-stone-600 shrink-0" strokeWidth={1.75} />
                <span className="text-xs font-medium text-stone-700">Dalam Antrean</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-stone-900">
                {analytics.statusBreakdown?.IN_QUEUE || 0}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-amber-600 shrink-0" strokeWidth={1.75} />
                <span className="text-xs font-medium text-amber-800">Cek & Konfirmasi</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-amber-900">
                {analytics.statusBreakdown?.DIAGNOSING_AND_CONFIRM || 0}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={1.75} />
                <span className="text-xs font-medium text-blue-800">Sedang Dikerjakan</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-blue-900">
                {analytics.statusBreakdown?.IN_PROGRESS || 0}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
                <span className="text-xs font-medium text-emerald-800">Selesai (Kasir)</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-emerald-900">
                {analytics.statusBreakdown?.COMPLETED || 0}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" strokeWidth={1.75} />
                <span className="text-xs font-medium text-rose-800">Dibatalkan</span>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-rose-900">
                {analytics.statusBreakdown?.CANCELLED || 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Visualisasi Grafik (Segmentasi Kategori & Beban Kerja Mekanik) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Chart 1: Segmentasi Kategori Servis */}
        <Card className="shadow-xs">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm font-bold">Segmentasi Kategori</CardTitle>
              <CardDescription className="text-xs">Jenis antrean masuk bengkel</CardDescription>
            </div>
            <Car className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-56 flex items-center justify-center">
              {serviceTypeData.every((d) => d.value === 0) ? (
                <div className="text-center text-xs text-muted-foreground">
                  Belum ada data servis tercatat.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={serviceTypeData}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {serviceTypeData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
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

        {/* Chart 2: Produktivitas Mekanik (Horizontal Scrollable agar aman untuk banyak teknisi) */}
        <Card className="lg:col-span-2 shadow-xs">
          <CardHeader className="pb-2 flex flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-sm font-bold">Output Servis per Teknisi</CardTitle>
              <CardDescription className="text-xs">
                Urutan output tertinggi (horizontal scrollable agar tetap terbaca bila teknisi banyak)
              </CardDescription>
            </div>
            {mechanicPerfData.length > 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAllMechanics((prev) => !prev)}
                className="shrink-0"
              >
                {showAllMechanics ? 'Top 8' : `Lihat Semua (${mechanicPerfData.length})`}
              </Button>
            )}
          </CardHeader>
          <CardContent className="pt-2">
            {displayedPerfData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
                Belum ada data pengerjaan teknisi.
              </div>
            ) : (
              <div className="max-h-[320px] overflow-y-auto pr-1">
                <div style={{ height: `${chartDynamicHeight}px`, width: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={displayedPerfData}
                      margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis
                        type="number"
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={11}
                        allowDecimals={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={11}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: 'hsl(var(--foreground))',
                        }}
                      />
                      <Legend verticalAlign="top" wrapperStyle={{ fontSize: '11px', paddingBottom: '6px' }} />
                      <Bar dataKey="Selesai" fill="rgb(16, 185, 129)" radius={[0, 4, 4, 0]} barSize={14} />
                      <Bar dataKey="Aktif" fill="rgb(245, 158, 11)" radius={[0, 4, 4, 0]} barSize={14} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WorkshopAnalyticsPage;
